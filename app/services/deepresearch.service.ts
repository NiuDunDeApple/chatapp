import { mapChatMessagesToStoredMessages, type StoredMessage } from '@langchain/core/messages';
import { Command } from '@langchain/langgraph';
import { SupabaseSaver } from '@skroyc/langgraph-supabase-checkpointer';
import { randomUUID } from 'crypto';
import type { SupabaseClient } from '@supabase/supabase-js';
import { createSession, supabase } from '@/app/database';
import {
  createDeepResearchGraph,
  createInitialState,
  validateState,
} from '@/app/agent/deepresearch/graph';
import { getDeepResearchToolIds } from '@/app/agent/deepresearch/config';
import { createLangChainTools } from '@/app/agent/utils/tools';
import type { DeepResearchState } from '@/app/agent/deepresearch/state';
import type {
  DeepResearchRequestInput,
  DeepResearchStateSnapshot,
} from './types';

export class DeepResearchService {
  private checkpointer: SupabaseSaver | null = null;

  private getCheckpointer(client?: SupabaseClient, userId?: string) {
    if (client) {
      return new SupabaseSaver(client, undefined, userId);
    }

    if (!this.checkpointer) {
      this.checkpointer = new SupabaseSaver(supabase);
    }

    return this.checkpointer;
  }

  getOrCreateThreadId(
    input: DeepResearchRequestInput
  ): { threadId: string; isNewSession: boolean } {
    const threadId =
      typeof input.thread_id === 'string' && input.thread_id
        ? input.thread_id
        : randomUUID();
    const isNewSession = !input.thread_id;

    if (isNewSession) {
      const name = input.question?.trim() || '新研究';
      if (input.userId && input.authenticatedClient) {
        createSession(threadId, name, input.userId, 'deepresearch', input.authenticatedClient);
      }
    }

    return { threadId, isNewSession };
  }

  async *streamDeepResearchResponse(
    input: DeepResearchRequestInput,
    threadId: string,
    isNewSession: boolean
  ): AsyncGenerator<any, void, unknown> {
    if (!input.userId) {
      throw new Error('缺少用户信息');
    }

    const action = input.action ?? 'start';

    const checkpointer = this.getCheckpointer(
      input.authenticatedClient,
      input.userId
    );

    if (isNewSession) {
      yield {
        type: 'session',
        thread_id: threadId,
      };
    }

    const toolIds = getDeepResearchToolIds();
    const tools = await createLangChainTools(toolIds);

    const graph = createDeepResearchGraph(checkpointer);
    const isStartAction = action === 'start';

    if (isStartAction && !input.question) {
      throw new Error('缺少研究问题');
    }

    const initialState = isStartAction
      ? createInitialState(input.question ?? '')
      : undefined;

    if (isStartAction && (!initialState || !validateState(initialState))) {
      throw new Error('初始状态验证失败');
    }

    if (!isStartAction && action === 'feedback' && !input.feedback) {
      throw new Error('缺少修改反馈');
    }

    type DeepResearchNodeName =
      | '__start__'
      | 'analyze_question'
      | 'generate_plan'
      | 'human_approval'
      | 'coordinate_research'
      | 'generate_canvas';

    const interruptBefore: DeepResearchNodeName[] | undefined = isStartAction
      ? ['human_approval']
      : undefined;

    const runConfig = {
      configurable: {
        thread_id: threadId,
        tools,
        modelId: input.model,
      },
      interruptBefore,
      recursionLimit: 1000, // 增加递归限制到1000
    };

    let completeMessage: StoredMessage | null = null;

    const streamInput = isStartAction
      ? (initialState ?? null)
      : action === 'approve'
        ? { userFeedback: '' }
        : { userFeedback: input.feedback || '' };
    const stream = graph.streamEvents(streamInput, {
      version: 'v2',
      ...runConfig,
    });

    for await (const event of stream) {
      if (event.event === 'on_chat_model_stream') {
        const chunk = event.data?.chunk;
        if (chunk?.content) {
          yield {
            type: 'chunk',
            content: chunk.content,
          };
        }
        completeMessage = chunk as StoredMessage;
      } else if (event.event === 'on_chat_model_end') {
        const output = event.data?.output;
        if (output?.tool_calls && output.tool_calls.length > 0) {
          yield {
            type: 'tool_calls',
            tool_calls: output.tool_calls,
          };
        }
      } else if (event.event === 'on_tool_end') {
        const eventData = event.data as { tool_call_id?: string; toolCallId?: string } | undefined;
        const toolCallId = eventData?.tool_call_id ?? eventData?.toolCallId;
        yield {
          type: 'tool_result',
          name: event.name,
          tool_call_id: toolCallId,
          data: event.data,
        };
      } else if (event.event === 'on_tool_error') {
        const eventData = event.data as { tool_call_id?: string; toolCallId?: string } | undefined;
        const toolCallId = eventData?.tool_call_id ?? eventData?.toolCallId;
        yield {
          type: 'tool_error',
          name: event.name,
          tool_call_id: toolCallId,
          data: event.data,
        };
      }
    }

    const finalState = await graph.getState({
      configurable: { thread_id: threadId },
    });

    const storedMessages = mapChatMessagesToStoredMessages(
      finalState?.values?.messages || []
    );

    const lastMessage =
      storedMessages.length > 0
        ? storedMessages[storedMessages.length - 1]
        : completeMessage;

    yield {
      type: 'end',
      status: 'success',
      thread_id: threadId,
      message: lastMessage ?? null,
      messages: storedMessages,
      state: this.serializeState(finalState?.values),
    };
  }

  async getResearchState(
    threadId: string,
    userId: string,
    client?: SupabaseClient
  ): Promise<DeepResearchStateSnapshot | null> {
    const checkpointer = this.getCheckpointer(client, userId);
    const graph = createDeepResearchGraph(checkpointer);

    const state = await graph.getState({
      configurable: { thread_id: threadId },
    });

    return this.serializeState(state?.values);
  }

  private serializeState(
    state?: DeepResearchState
  ): DeepResearchStateSnapshot | null {
    if (!state) {
      return null;
    }

    return {
      question: state.question,
      status: state.status,
      progress: state.progress,
      analysis: state.analysis,
      plan: state.plan,
      generatedContent: state.generatedContent,
      finalArtifact: state.finalArtifact,
      error: state.error,
      approvalStatus: state.approvalStatus,
    };
  }
}

export const deepResearchService = new DeepResearchService();
