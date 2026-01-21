'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type {
  ContentSection,
  PlanApprovalStatus,
  QuestionAnalysis,
  ResearchPlan,
  ResearchStatus,
} from '@/app/agent/deepresearch/types';
import { getCanvasParser } from '@/app/canvas/CanvasArtifactParser';
import { canvasStore } from '@/app/hooks/useCanvasArtifacts';
import type { CanvasArtifact } from '@/app/canvas/canvas-types';
import { streamPost, get } from '@/app/utils/api';
import { saveArtifactToDb } from '@/app/utils/artifacts';
import type { DeepResearchStateSnapshot } from '@/app/services/types';

interface UseDeepResearchParams {
  sessionId: string;
  setSessionId: (id: string, isNew?: boolean) => void;
  fetchSessions: () => void;
}

interface ToolCall {
  id: string;
  name: string;
  args: Record<string, unknown>;
}

interface ToolResult {
  name: string;
  toolCallId?: string;
  output?: unknown;
  error?: string;
}

async function persistArtifactToDb(artifact: CanvasArtifact) {
  try {
    await saveArtifactToDb(artifact);
  } catch (error) {
    console.error('保存 artifact 到数据库时出错:', error);
  }
}

export function useDeepResearch({
  sessionId,
  setSessionId,
  fetchSessions,
}: UseDeepResearchParams) {
  const [status, setStatus] = useState<ResearchStatus | 'idle'>('idle');
  const [progress, setProgress] = useState(0);
  const [analysis, setAnalysis] = useState<QuestionAnalysis | null>(null);
  const [plan, setPlan] = useState<ResearchPlan | null>(null);
  const [approvalStatus, setApprovalStatus] = useState<PlanApprovalStatus | null>(null);
  const [generatedContent, setGeneratedContent] = useState<ContentSection[]>([]);
  const [output, setOutput] = useState('');
  const [messageId, setMessageId] = useState<string | null>(null);
  const [toolCalls, setToolCalls] = useState<ToolCall[]>([]);
  const [toolResults, setToolResults] = useState<ToolResult[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const sessionIdRef = useRef(sessionId);
  const messageIdRef = useRef<string | null>(null);
  const hasArtifactRef = useRef(false);

  const loadResearchState = useCallback(async (threadId: string) => {
    if (!threadId) return;
    
    try {
      setIsLoading(true);
      const data = await get<{ state: DeepResearchStateSnapshot | null }>(
        `/api/deepresearch?thread_id=${threadId}`
      );
      
      if (data.state) {
        setStatus(data.state.status as ResearchStatus || 'idle');
        setProgress(data.state.progress ?? 0);
        setAnalysis(data.state.analysis ?? null);
        setPlan(data.state.plan ?? null);
        setGeneratedContent(data.state.generatedContent ?? []);
        setApprovalStatus(data.state.approvalStatus as PlanApprovalStatus ?? null);
        setError(data.state.error ?? null);
        setOutput(data.state.finalArtifact ?? '');
      }
    } catch (err) {
      console.error('加载研究状态失败:', err);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    sessionIdRef.current = sessionId;
    if (sessionId) {
      loadResearchState(sessionId);
    } else {
      setStatus('idle');
      setProgress(0);
      setAnalysis(null);
      setPlan(null);
      setGeneratedContent([]);
      setApprovalStatus(null);
      setError(null);
      setOutput('');
      setToolCalls([]);
      setToolResults([]);
    }
  }, [sessionId, loadResearchState]);

  const canvasParser = useMemo(() => {
    const parser = getCanvasParser();

    parser.setCallbacks({
      onArtifactStart: (metadata) => {
        hasArtifactRef.current = true;
        canvasStore.setArtifact(metadata.messageId, {
          id: metadata.id,
          type: metadata.type,
          title: metadata.title,
          code: { language: 'jsx', content: '' },
          status: 'creating',
          isStreaming: true,
          messageId: metadata.messageId,
          sessionId: sessionIdRef.current,
          currentVersion: 1,
          createdAt: new Date(),
          updatedAt: new Date(),
        });

        canvasStore.setActiveArtifactId(metadata.id);
        canvasStore.setIsCanvasVisible(true, 'editor');
      },
      onCodeUpdate: (data) => {
        const artifact = canvasStore.getArtifact(data.messageId, data.artifactId);
        if (artifact) {
          canvasStore.setArtifact(data.messageId, {
            ...artifact,
            code: {
              language: data.language,
              content: data.content,
            },
            updatedAt: new Date(),
          });
        }
      },
      onArtifactComplete: (artifact) => {
        const existing = canvasStore.getArtifact(artifact.messageId, artifact.id);
        const currentVersion = existing ? existing.currentVersion + 1 : 1;
        const updatedArtifact = {
          id: artifact.id,
          type: artifact.type,
          title: artifact.title,
          code: artifact.code,
          config: artifact.config,
          status: 'ready' as const,
          isStreaming: false,
          messageId: artifact.messageId,
          sessionId: sessionIdRef.current,
          currentVersion,
          createdAt: existing?.createdAt || new Date(),
          updatedAt: new Date(),
        };
        canvasStore.setArtifact(artifact.messageId, updatedArtifact);
        persistArtifactToDb(updatedArtifact);
      },
      onError: (parseError) => {
        console.error('[CanvasCallback] 解析错误:', parseError);
      },
    });

    return parser;
  }, []);

  const runStream = useCallback(
    async (
      payload: Record<string, unknown>,
      options: {
        resetState: boolean;
        nextStatus?: ResearchStatus;
        clearOutput?: boolean;
        clearTools?: boolean;
      }
    ) => {
      setIsLoading(true);
      if (options.resetState) {
        setStatus('analyzing');
        setProgress(0);
        setAnalysis(null);
        setPlan(null);
        setApprovalStatus(null);
        setGeneratedContent([]);
        setOutput('');
        setToolCalls([]);
        setToolResults([]);
        setError(null);
      } else {
        if (options.nextStatus) {
          setStatus(options.nextStatus);
        }
        if (options.clearOutput) {
          setOutput('');
        }
        if (options.clearTools) {
          setToolCalls([]);
          setToolResults([]);
        }
        setError(null);
      }
      hasArtifactRef.current = false;

      const messageId = globalThis.crypto?.randomUUID?.() || `${Date.now()}`;
      messageIdRef.current = messageId;
      setMessageId(messageId);

      try {
        const response = await streamPost('/api/deepresearch', payload);

        const reader = response.body?.getReader();
        if (!reader) {
          throw new Error('无法读取响应流');
        }

        const decoder = new TextDecoder();
        let buffer = '';
        let newSessionId: string | null = null;

        const parseSseEvents = (raw: string) => {
          const chunks = raw.split('\n\n');
          const remainder = chunks.pop() || '';
          const events: Array<{ name: string; data: any }> = [];

          for (const chunk of chunks) {
            const lines = chunk.split('\n').map((line) => line.trim());
            if (lines.length === 0) {
              continue;
            }
            let eventName = 'message';
            const dataLines: string[] = [];
            for (const line of lines) {
              if (line.startsWith('event:')) {
                eventName = line.slice(6).trim();
              } else if (line.startsWith('data:')) {
                dataLines.push(line.slice(5).trim());
              }
            }
            if (dataLines.length === 0) {
              continue;
            }
            const dataStr = dataLines.join('\n');
            try {
              const data = JSON.parse(dataStr);
              events.push({ name: eventName, data });
            } catch (parseError) {
              console.error('解析流数据错误:', parseError);
            }
          }
          return { events, remainder };
        };

        while (true) {
          const { done, value } = await reader.read();
          if (done) break;

          buffer += decoder.decode(value, { stream: true });
          const parsed = parseSseEvents(buffer);
          buffer = parsed.remainder;

          for (const event of parsed.events) {
            const data = event.data;
            const payloadType = data.type ?? event.name;

            if (payloadType === 'session' && data.thread_id) {
              const threadId = data.thread_id as string;
              newSessionId = threadId;
              sessionIdRef.current = threadId;
              setSessionId(threadId, true);
              fetchSessions();
            } else if (
              (payloadType === 'chunk' || event.name === 'message.delta') &&
              data.content
            ) {
              setOutput((prev) => prev + data.content);
              if (messageIdRef.current) {
                canvasParser.parse(messageIdRef.current, data.content);
              }
            } else if (
              (payloadType === 'tool_calls' || event.name === 'tool.calls') &&
              data.tool_calls
            ) {
              const incomingCalls = data.tool_calls as ToolCall[];
              setToolCalls((prev) => {
                if (!incomingCalls?.length) {
                  return prev;
                }
                const next = [...prev];
                const indexById = new Map(prev.map((call, index) => [call.id, index]));
                for (const call of incomingCalls) {
                  if (!call?.id) {
                    continue;
                  }
                  const existingIndex = indexById.get(call.id);
                  if (existingIndex !== undefined) {
                    next[existingIndex] = { ...next[existingIndex], ...call };
                  } else {
                    next.push(call);
                  }
                }
                return next;
              });
            } else if (
              (payloadType === 'tool_result' || event.name === 'tool.result') &&
              data.name
            ) {
              const toolCallId = data.tool_call_id ?? data.data?.tool_call_id;
              const outputData = data.data?.output ?? data.output;
              setToolResults((prev) => {
                const matchIndex = prev.findIndex(
                  (result) =>
                    (toolCallId && result.toolCallId === toolCallId) ||
                    (!toolCallId && result.name === data.name)
                );
                const nextResult: ToolResult = {
                  name: data.name,
                  toolCallId,
                  output: outputData,
                };
                if (matchIndex >= 0) {
                  const next = [...prev];
                  next[matchIndex] = { ...next[matchIndex], ...nextResult };
                  return next;
                }
                return [...prev, nextResult];
              });
            } else if (
              (payloadType === 'tool_error' || event.name === 'tool.error') &&
              data.name
            ) {
              const toolCallId = data.tool_call_id ?? data.data?.tool_call_id;
              const errorMessage = data.data?.error?.message || data.data?.error || data.error;
              setToolResults((prev) => {
                const matchIndex = prev.findIndex(
                  (result) =>
                    (toolCallId && result.toolCallId === toolCallId) ||
                    (!toolCallId && result.name === data.name)
                );
                const nextResult: ToolResult = {
                  name: data.name,
                  toolCallId,
                  error: errorMessage,
                };
                if (matchIndex >= 0) {
                  const next = [...prev];
                  next[matchIndex] = { ...next[matchIndex], ...nextResult };
                  return next;
                }
                return [...prev, nextResult];
              });
            } else if (payloadType === 'end' || event.name === 'end') {
              const state = data.state as {
                status?: ResearchStatus;
                progress?: number;
                analysis?: QuestionAnalysis;
                plan?: ResearchPlan;
                generatedContent?: ContentSection[];
                finalArtifact?: string;
                error?: string;
                approvalStatus?: PlanApprovalStatus;
              } | null;

              if (state?.status) {
                setStatus(state.status);
              } else {
                setStatus('completed');
              }
              if (typeof state?.progress === 'number') {
                setProgress(state.progress);
              }
              if (state?.analysis) {
                setAnalysis(state.analysis);
              }
              if (state?.plan) {
                setPlan(state.plan);
              }
              if (state?.generatedContent) {
                setGeneratedContent(state.generatedContent);
              }
              if (state && 'approvalStatus' in state) {
                setApprovalStatus(state.approvalStatus ?? null);
              }
              if (state?.error) {
                setError(state.error);
              }
              if (
                state?.finalArtifact &&
                messageIdRef.current &&
                !hasArtifactRef.current
              ) {
                const artifactContent = state.finalArtifact;
                setOutput((prev) => {
                  if (!artifactContent) {
                    return prev;
                  }
                  if (prev.includes(artifactContent)) {
                    return prev;
                  }
                  if (!prev) {
                    return artifactContent;
                  }
                  return `${prev}\n${artifactContent}`;
                });
                canvasParser.parse(messageIdRef.current, artifactContent);
                hasArtifactRef.current = true;
              }
            } else if (payloadType === 'error' || event.name === 'error') {
              throw new Error(data.message || '服务器错误');
            }
          }
        }

        if (newSessionId) {
          setSessionId(newSessionId, false);
        }
      } catch (err) {
        const message = err instanceof Error ? err.message : String(err);
        setError(message);
        setStatus('error');
      } finally {
        setIsLoading(false);
      }
    },
    [canvasParser, fetchSessions, setSessionId]
  );

  const startResearch = useCallback(
    async (question: string, model?: string) => {
      await runStream(
        {
          question,
          thread_id: sessionIdRef.current,
          model,
          action: 'start',
        },
        {
          resetState: true,
          clearOutput: true,
          clearTools: true,
        }
      );
    },
    [runStream]
  );

  const approvePlan = useCallback(
    async (model?: string) => {
      await runStream(
        {
          action: 'approve',
          model,
          thread_id: sessionIdRef.current,
        },
        {
          resetState: false,
          nextStatus: 'executing',
          clearOutput: true,
          clearTools: true,
        }
      );
    },
    [runStream]
  );

  const submitFeedback = useCallback(
    async (feedback: string, model?: string) => {
      await runStream(
        {
          action: 'feedback',
          feedback,
          model,
          thread_id: sessionIdRef.current,
        },
        {
          resetState: false,
          nextStatus: 'planning',
          clearOutput: true,
          clearTools: true,
        }
      );
    },
    [runStream]
  );

  return {
    status,
    progress,
    analysis,
    plan,
    approvalStatus,
    generatedContent,
    output,
    messageId,
    toolCalls,
    toolResults,
    error,
    isLoading,
    startResearch,
    approvePlan,
    submitFeedback,
  };
}
