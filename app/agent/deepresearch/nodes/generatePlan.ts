import { AIMessage, HumanMessage, SystemMessage, type BaseMessage } from '@langchain/core/messages';
import type { RunnableConfig } from '@langchain/core/runnables';
import { z } from 'zod';
import { createModel } from '@/app/agent/utils/models';
import { planSchema, type DeepResearchState } from '../state';


export async function generatePlanNode(
  state: DeepResearchState,
  config?: RunnableConfig
): Promise<Partial<DeepResearchState>> {
  const { question, analysis, userFeedback } = state;
  const messages = Array.isArray(state.messages) ? state.messages : [];
  const isFirstPlan = !state.userFeedback;

  const planPrompt = `
你是严谨的研究策划助手。基于问题分析结果，输出一份可执行的研究计划。

问题：${question}
分析：${JSON.stringify(analysis, null, 2)}

要求：
1) 输出内容必须符合给定结构化 schema。
2) 标题与描述要具体可检索，避免空泛表述。
3) objectives/methodology 使用动词短语，清晰可执行。
4) sections 至少 3 个，按 priority 从高到低排序，且覆盖主要研究方向。
5) 不要输出多余文本或解释。
`;

  const modelId = config?.configurable?.modelId as string | undefined;
  const llm = createModel(modelId);
  const promptMessages: any = isFirstPlan
    ? [...messages, new HumanMessage(planPrompt)]
    : [...messages, userFeedback];
  const structuredLlm = llm.withStructuredOutput(planSchema, {
    name: 'research_plan',
    includeRaw: true,
  });

  try {
    const plan = await structuredLlm.invoke(promptMessages);

    const historyMessages: any = [...promptMessages, plan.raw]


    return {
      plan: plan.parsed,
      status: 'waiting_approval',
      progress: 30,
      approvalStatus: 'pending',
      userFeedback: '',
      messages: historyMessages
    };
  } catch (error: unknown) {
    return {
      status: 'error',
      error: `计划生成失败: ${error instanceof Error ? error.message : String(error)}`,
      userFeedback: '',
      messages: promptMessages,
    };
  }
}
