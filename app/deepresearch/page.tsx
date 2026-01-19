'use client';

import { useEffect, useMemo, useState } from 'react';
import type { CanvasArtifact } from '@/app/canvas/canvas-types';
import ModelSelector, { type Model } from '@/app/components/ModelSelector';
import { ProtectedRoute } from '@/app/components/ProtectedRoute';
import { MarkdownRenderer } from '@/app/components/MarkdownRenderer';
import SessionSidebar from '@/app/components/SessionSidebar';
import { ToolCallDisplay } from '@/app/components/ToolCallDisplay';
import type { ToolCall as DisplayToolCall } from '@/app/components/MessageBubble';
import { CanvasPanel } from '@/app/components/canvas/CanvasPanel';
import { canvasStore } from '@/app/hooks/useCanvasArtifacts';
import { useSessionManager } from '@/app/hooks/useSessionManager';
import { useDeepResearch } from '@/app/hooks/useDeepResearch';
import type { ResearchStatus } from '@/app/agent/deepresearch/types';

function CheckCircleIcon({ className }: { className?: string }) {
  return (
    <svg
      xmlns='http://www.w3.org/2000/svg'
      viewBox='0 0 24 24'
      fill='none'
      stroke='currentColor'
      strokeWidth='2'
      strokeLinecap='round'
      strokeLinejoin='round'
      className={className}
    >
      <path d='M22 11.08V12a10 10 0 1 1-5.93-9.14' />
      <polyline points='22 4 12 14.01 9 11.01' />
    </svg>
  );
}

function LoaderIcon({ className }: { className?: string }) {
  return (
    <svg
      xmlns='http://www.w3.org/2000/svg'
      viewBox='0 0 24 24'
      fill='none'
      stroke='currentColor'
      strokeWidth='2'
      strokeLinecap='round'
      strokeLinejoin='round'
      className={className}
    >
      <path d='M21 12a9 9 0 1 1-6.219-8.56' />
    </svg>
  );
}

function ArrowRightIcon({ className }: { className?: string }) {
  return (
    <svg
      xmlns='http://www.w3.org/2000/svg'
      viewBox='0 0 24 24'
      fill='none'
      stroke='currentColor'
      strokeWidth='2'
      strokeLinecap='round'
      strokeLinejoin='round'
      className={className}
    >
      <path d='M5 12h14' />
      <path d='m12 5 7 7-7 7' />
    </svg>
  );
}

function AlertCircleIcon({ className }: { className?: string }) {
  return (
    <svg
      xmlns='http://www.w3.org/2000/svg'
      viewBox='0 0 24 24'
      fill='none'
      stroke='currentColor'
      strokeWidth='2'
      strokeLinecap='round'
      strokeLinejoin='round'
      className={className}
    >
      <circle cx='12' cy='12' r='10' />
      <line x1='12' x2='12' y1='8' y2='12' />
      <line x1='12' x2='12.01' y1='16' y2='16' />
    </svg>
  );
}

function StatusBadge({
  status,
  text,
}: {
  status: ResearchStatus | 'idle';
  text: string;
}) {
  let colorClass = 'bg-slate-500/10 text-slate-400 border-slate-500/20';
  if (
    status === 'executing' ||
    status === 'generating' ||
    status === 'analyzing' ||
    status === 'planning'
  ) {
    colorClass =
      'bg-blue-500/10 text-blue-400 border-blue-500/20 animate-pulse';
  } else if (status === 'completed') {
    colorClass = 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20';
  } else if (status === 'error') {
    colorClass = 'bg-red-500/10 text-red-400 border-red-500/20';
  } else if (status === 'waiting_approval') {
    colorClass = 'bg-amber-500/10 text-amber-400 border-amber-500/20';
  }

  return (
    <div
      className={`px-2.5 py-1 rounded-full text-xs font-medium border ${colorClass} flex items-center gap-1.5`}
    >
      <div
        className={`w-1.5 h-1.5 rounded-full ${
          status === 'completed' ? 'bg-emerald-400' : 'bg-current'
        }`}
      />
      {text}
    </div>
  );
}

export default function DeepResearchPage() {
  const [question, setQuestion] = useState('');
  const [activeArtifact, setActiveArtifact] = useState<CanvasArtifact | null>(
    null
  );
  const [isCanvasVisible, setIsCanvasVisible] = useState(false);
  const [feedbackInput, setFeedbackInput] = useState('');
  const [isFeedbackExpanded, setIsFeedbackExpanded] = useState(false);

  const [currentModel, setCurrentModel] = useState(() => {
    if (typeof window !== 'undefined') {
      const savedModel = localStorage.getItem('selectedModel');
      return savedModel || 'google:gemini-3-flash-preview';
    }
    return 'google:gemini-3-flash-preview';
  });

  const handleModelChange = (modelId: string) => {
    setCurrentModel(modelId);
    if (typeof window !== 'undefined') {
      localStorage.setItem('selectedModel', modelId);
    }
  };

  const availableModels = useMemo<Model[]>(
    () => [
      {
        id: 'google:gemini-3-pro-preview',
        name: 'Gemini 3 Pro Preview',
        description: '最强大的 Gemini 3 预览版，顶级性能和推理能力',
      },
      {
        id: 'google:gemini-3-flash-preview',
        name: 'Gemini 3 Flash Preview',
        description: 'Gemini 3 快速预览版，高性能与快速响应的平衡',
      },
      {
        id: 'google:gemini-2.5-pro',
        name: 'Gemini 2.5 Pro',
        description: '强大的多模态模型，平衡性能与速度',
      },
      {
        id: 'google:gemini-2.5-flash',
        name: 'Gemini 2.5 Flash',
        description: '快速响应，适合日常对话',
      },
      {
        id: 'google:gemini-2.5-flash-lite',
        name: 'Gemini 2.5 Flash Lite',
        description: '超快速的轻量级模型',
      },
      {
        id: 'openai:qwen3-max',
        name: '通义千问 3 Max',
        description: '最新 Qwen3 旗舰模型，超强推理能力',
      },
      {
        id: 'openai:qwen-plus',
        name: '通义千问 Plus',
        description: '平衡性能与成本的高性能模型',
      },
      {
        id: 'openai:qwen-flash',
        name: '通义千问 Flash',
        description: '快速响应，高性价比',
      },
      {
        id: 'openai:qwen3-vl-plus',
        name: '通义千问 3 VL Plus',
        description: '多模态视觉语言模型，支持图文理解',
      },
      {
        id: 'openai:deepseek-v3.2',
        name: 'DeepSeek V3.2',
        description: 'DeepSeek 最新模型，强大的推理能力',
      },
    ],
    []
  );

  useEffect(() => {
    const unsubscribe = canvasStore.subscribe(() => {
      const artifact = canvasStore.getActiveArtifact();
      setActiveArtifact(artifact ?? null);
      setIsCanvasVisible(canvasStore.getIsCanvasVisible());
    });
    return unsubscribe;
  }, []);

  const handleCloseCanvas = () => {
    canvasStore.setIsCanvasVisible(false);
    canvasStore.setActiveArtifactId(null);
  };

  const handleUpdateCode = (
    messageId: string,
    artifactId: string,
    code: string
  ) => {
    const artifact = canvasStore.getArtifact(messageId, artifactId);
    if (artifact) {
      canvasStore.setArtifact(messageId, {
        ...artifact,
        code: { ...artifact.code, content: code },
        updatedAt: new Date(),
      });
    }
  };

  const {
    sessionId,
    sessions,
    isLoading: sessionsLoading,
    selectSession,
    deleteSession,
    renameSession,
    resetCurrentSession,
    fetchSessions,
    setSessionId,
  } = useSessionManager();

  const {
    status,
    progress,
    analysis,
    plan,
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
  } = useDeepResearch({
    sessionId,
    setSessionId,
    fetchSessions,
  });

  const mergedToolCalls = useMemo<DisplayToolCall[]>(() => {
    if (toolCalls.length === 0) return [];
    return toolCalls.map((call) => {
      const result = toolResults.find(
        (item) =>
          (item.toolCallId && item.toolCallId === call.id) ||
          (!item.toolCallId && item.name === call.name)
      );
      return { ...call, output: result?.output, error: result?.error };
    });
  }, [toolCalls, toolResults]);

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!question.trim() || isLoading) return;
    await startResearch(question.trim(), currentModel);
  };

  const handleApprove = async () => {
    if (isLoading) return;
    await approvePlan(currentModel);
  };

  const handleSubmitFeedback = async () => {
    if (isLoading || !feedbackInput.trim()) return;
    await submitFeedback(feedbackInput.trim(), currentModel);
    setFeedbackInput('');
    setIsFeedbackExpanded(false);
  };

  const progressLabel = useMemo(() => {
    if (status === 'error') return '研究中断';
    if (status === 'completed') return '研究完成';
    if (status === 'generating') return '汇总生成中';
    if (status === 'executing') return '深入研究中';
    if (status === 'waiting_approval') return '等待确认';
    if (status === 'planning') return '计划生成中';
    if (status === 'analyzing') return '分析问题中';
    return '准备就绪';
  }, [status]);

  const renderInitialView = () => (
    <div className='flex-1 flex flex-col items-center justify-center p-6 text-center max-w-2xl mx-auto w-full'>
      <div className='w-16 h-16 rounded-2xl bg-gradient-to-br from-blue-500 to-violet-600 flex items-center justify-center mb-8 shadow-lg shadow-blue-500/20'>
        <svg
          xmlns='http://www.w3.org/2000/svg'
          viewBox='0 0 24 24'
          fill='none'
          stroke='currentColor'
          strokeWidth='2'
          strokeLinecap='round'
          strokeLinejoin='round'
          className='w-8 h-8 text-white'
        >
          <circle cx='11' cy='11' r='8' />
          <path d='m21 21-4.3-4.3' />
        </svg>
      </div>
      <h1 className='text-3xl font-bold text-white mb-3'>Deep Research</h1>
      <p className='text-slate-400 mb-8 text-lg'>
        输入一个研究主题，AI 将为你生成深度研究报告。
      </p>

      <form onSubmit={handleSubmit} className='w-full relative'>
        <div className='relative group'>
          <div className='absolute -inset-0.5 bg-gradient-to-r from-blue-500 to-violet-600 rounded-xl opacity-30 group-hover:opacity-50 transition duration-500 blur' />
          <textarea
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            placeholder='例如：量子计算在药物发现中的最新应用...'
            rows={3}
            className='relative w-full rounded-xl border border-white/10 bg-[#0B0F17] px-5 py-4 text-base text-white placeholder:text-slate-500 focus:outline-none focus:ring-1 focus:ring-blue-500/50 resize-none'
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                handleSubmit(e);
              }
            }}
          />
          <div className='absolute bottom-3 right-3 flex items-center gap-3'>
            <ModelSelector
              models={availableModels}
              selectedModel={currentModel}
              onModelChange={handleModelChange}
            />
            <button
              type='submit'
              disabled={isLoading || !question.trim()}
              className='p-2 rounded-lg bg-blue-600 text-white hover:bg-blue-500 disabled:opacity-50 disabled:cursor-not-allowed transition-all'
            >
              <ArrowRightIcon className='w-5 h-5' />
            </button>
          </div>
        </div>
      </form>

      <div className='mt-8 flex flex-wrap justify-center gap-3'>
        {[
          '如何学习langgraphjs',
          '超导材料最新研究进展',
          '全球气候变化对农业的影响',
        ].map((suggestion) => (
          <button
            key={suggestion}
            onClick={() => {
              setQuestion(suggestion);
              startResearch(suggestion, currentModel);
            }}
            className='px-4 py-2 rounded-full border border-white/10 bg-white/5 text-sm text-slate-400 hover:bg-white/10 hover:text-slate-200 transition-colors'
          >
            {suggestion}
          </button>
        ))}
      </div>
    </div>
  );

  const renderPlanConfirmationView = () => {
    if (!plan) return null;

    return (
      <div className='flex-1 flex flex-col h-full overflow-hidden max-w-5xl mx-auto w-full p-6 lg:p-10'>
        <header className='mb-8 flex items-center justify-between'>
          <div>
            <h2 className='text-2xl font-bold text-white mb-1'>研究计划确认</h2>
            <p className='text-slate-400'>
              请审查以下研究计划，确认后开始执行。
            </p>
          </div>
          <div className='text-right'>
            <StatusBadge status={status} text={progressLabel} />
            <div className='text-xs text-slate-500 mt-1'>进度: {progress}%</div>
          </div>
        </header>

        <div className='flex-1 overflow-y-auto overflow-x-hidden min-h-0 space-y-6 pr-2 [&::-webkit-scrollbar]:w-1.5 [&::-webkit-scrollbar-track]:bg-transparent [&::-webkit-scrollbar-thumb]:bg-white/10 [&::-webkit-scrollbar-thumb]:rounded-full hover:[&::-webkit-scrollbar-thumb]:bg-white/20'>
          <div className='bg-white/5 border border-white/10 rounded-2xl p-6 shadow-xl backdrop-blur-sm'>
            <div className='flex items-start justify-between mb-6'>
              <div>
                <div className='text-xs font-mono text-blue-400 mb-2'>
                  PLANNING v1.0
                </div>
                <h3 className='text-xl font-semibold text-white'>
                  {plan.title}
                </h3>
                <p className='text-slate-400 mt-1'>{plan.description}</p>
              </div>
              {analysis && (
                <div className='flex flex-col gap-2 text-right'>
                  <div className='text-xs text-slate-500'>预计耗时</div>
                  <div className='text-sm text-slate-300 font-medium'>
                    {analysis.estimatedTime || '未知'}
                  </div>
                  <div className='text-xs text-slate-500 mt-1'>复杂度</div>
                  <div className='text-sm text-slate-300 font-medium'>
                    {analysis.complexity || '中等'}
                  </div>
                </div>
              )}
            </div>

            <div className='space-y-6'>
              <div>
                <h4 className='text-sm font-medium text-slate-300 mb-3 uppercase tracking-wider'>
                  研究目标
                </h4>
                <ul className='grid grid-cols-1 md:grid-cols-2 gap-3'>
                  {plan.objectives?.map((objective, objectiveIndex) => (
                    <li
                      key={`${objective}-${objectiveIndex}`}
                      className='flex gap-2 text-sm text-slate-400 bg-white/5 p-3 rounded-lg border border-white/5'
                    >
                      <span className='text-blue-500'>•</span> {objective}
                    </li>
                  ))}
                </ul>
              </div>

              <div>
                <h4 className='text-sm font-medium text-slate-300 mb-3 uppercase tracking-wider'>
                  执行章节
                </h4>
                <div className='space-y-3'>
                  {plan.sections?.map((section, sectionIndex) => (
                    <div
                      key={`${section.title}-${sectionIndex}`}
                      className='flex gap-4 p-4 rounded-xl border border-white/10 bg-white/5 hover:bg-white/[0.07] transition-colors'
                    >
                      <div className='flex-shrink-0 w-8 h-8 rounded-full bg-slate-800 flex items-center justify-center text-slate-400 font-mono text-sm border border-white/10'>
                        {sectionIndex + 1}
                      </div>
                      <div>
                        <div className='text-sm font-medium text-slate-200'>
                          {section.title}
                        </div>
                        <div className='text-xs text-slate-500 mt-1'>
                          {section.description}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>

        </div>

        <div className='mt-6 pt-6 border-t border-white/10 flex flex-col gap-4'>
          {isFeedbackExpanded ? (
            <div className='bg-white/5 border border-white/10 rounded-xl p-4 animate-in fade-in slide-in-from-bottom-2'>
              <div className='flex justify-between items-center mb-2'>
                <label className='text-sm font-medium text-slate-300'>
                  修改建议
                </label>
                <button
                  onClick={() => setIsFeedbackExpanded(false)}
                  className='text-xs text-slate-500 hover:text-slate-300'
                >
                  取消
                </button>
              </div>
              <textarea
                value={feedbackInput}
                onChange={(e) => setFeedbackInput(e.target.value)}
                placeholder='请输入您希望调整的方向或补充的细节...'
                className='w-full bg-slate-950 border border-white/10 rounded-lg p-3 text-sm text-white focus:outline-none focus:ring-1 focus:ring-blue-500 mb-3'
                rows={3}
              />
              <div className='flex justify-end gap-3'>
                <button
                  onClick={handleSubmitFeedback}
                  disabled={isLoading || !feedbackInput.trim()}
                  className='px-4 py-2 bg-white/10 hover:bg-white/20 text-white text-sm font-medium rounded-lg transition-colors disabled:cursor-not-allowed disabled:opacity-50'
                >
                  {isLoading ? '调整中...' : '提交修改'}
                </button>
              </div>
            </div>
          ) : (
            <div className='flex items-center justify-between'>
              <button
                onClick={() => setIsFeedbackExpanded(true)}
                className='px-6 py-3 text-sm font-medium text-slate-400 hover:text-white transition-colors flex items-center gap-2'
              >
                <span className='border-b border-dashed border-slate-600 hover:border-white'>
                  需要调整计划?
                </span>
              </button>

              <div className='flex items-center gap-4'>
                <ModelSelector
                  models={availableModels}
                  selectedModel={currentModel}
                  onModelChange={handleModelChange}
                />
                <button
                  onClick={handleApprove}
                  disabled={isLoading}
                  className='px-8 py-3 bg-blue-600 hover:bg-blue-500 text-white text-sm font-semibold rounded-xl shadow-lg shadow-blue-500/20 transition-all flex items-center gap-2 disabled:cursor-not-allowed disabled:opacity-60'
                >
                  {isLoading ? '提交中...' : '确认计划并开始研究'}
                  <ArrowRightIcon className='w-4 h-4' />
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    );
  };

  const renderExecutionDashboard = () => {
    return (
      <div className='flex-1 flex flex-col h-full overflow-hidden'>
        <div className='px-6 py-4 border-b border-white/10 flex items-center justify-between bg-[#0B0F17]/50 backdrop-blur-sm'>
          <div className='flex items-center gap-4'>
            <div className='text-lg font-semibold text-white'>
              Deep Research Execution
            </div>
            <StatusBadge status={status} text={progressLabel} />
          </div>
          <div className='flex items-center gap-4 w-1/3'>
            <div className='flex-1 h-2 bg-white/10 rounded-full overflow-hidden'>
              <div
                className='h-full bg-gradient-to-r from-blue-500 to-emerald-400 transition-all duration-500'
                style={{ width: `${Math.min(progress, 100)}%` }}
              />
            </div>
            <div className='text-xs font-mono text-slate-400 w-10 text-right'>
              {Math.round(progress)}%
            </div>
          </div>
        </div>

        <div className='flex-1 grid grid-cols-12 overflow-hidden'>
          <div className='col-span-3 lg:col-span-2 border-r border-white/10 bg-[#0B0F17]/30 flex flex-col overflow-y-auto overflow-x-hidden [&::-webkit-scrollbar]:w-1.5 [&::-webkit-scrollbar-track]:bg-transparent [&::-webkit-scrollbar-thumb]:bg-white/10 [&::-webkit-scrollbar-thumb]:rounded-full hover:[&::-webkit-scrollbar-thumb]:bg-white/20'>
            <div className='p-4 space-y-6'>
              <div className='relative pl-6'>
                <div className='absolute left-2 top-2 bottom-0 w-px bg-emerald-500/30'></div>
                <div className='absolute left-0 top-1.5 w-4 h-4 rounded-full bg-emerald-500/20 border border-emerald-500 flex items-center justify-center'>
                  <CheckCircleIcon className='w-2.5 h-2.5 text-emerald-500' />
                </div>
                <div className='text-sm font-medium text-slate-300'>
                  需求分析
                </div>
                <div className='text-xs text-emerald-500/80 mt-1'>已完成</div>
              </div>

              <div className='relative pl-6'>
                <div className='absolute left-2 top-0 bottom-0 w-px bg-emerald-500/30'></div>
                <div className='absolute left-0 top-1.5 w-4 h-4 rounded-full bg-emerald-500/20 border border-emerald-500 flex items-center justify-center'>
                  <CheckCircleIcon className='w-2.5 h-2.5 text-emerald-500' />
                </div>
                <div className='text-sm font-medium text-slate-300'>
                  计划生成
                </div>
                <div className='text-xs text-emerald-500/80 mt-1'>已确认</div>
              </div>

              <div className='relative pl-6'>
                <div className='absolute left-2 top-0 bottom-0 w-px bg-white/10'></div>
                <div
                  className={`absolute left-0 top-1.5 w-4 h-4 rounded-full flex items-center justify-center border ${
                    status === 'completed'
                      ? 'bg-emerald-500/20 border-emerald-500'
                      : 'bg-blue-500/20 border-blue-500 animate-pulse'
                  }`}
                >
                  {status === 'completed' ? (
                    <CheckCircleIcon className='w-2.5 h-2.5 text-emerald-500' />
                  ) : (
                    <LoaderIcon className='w-2.5 h-2.5 text-blue-400 animate-spin' />
                  )}
                </div>
                <div className='text-sm font-medium text-white'>章节执行</div>

                <div className='mt-4 space-y-3'>
                  {plan?.sections.map((section, sectionIndex) => {
                    const isCompleted = sectionIndex < generatedContent.length;
                    const isRunning =
                      sectionIndex === generatedContent.length &&
                      status !== 'completed';
                    const isPending = sectionIndex > generatedContent.length;

                    return (
                      <div
                        key={`${section.title}-${sectionIndex}`}
                        className={`relative pl-4 transition-all ${
                          isRunning
                            ? 'opacity-100'
                            : isPending
                            ? 'opacity-40'
                            : 'opacity-80'
                        }`}
                      >
                        <div
                          className={`text-xs font-medium mb-0.5 ${
                            isRunning
                              ? 'text-blue-400'
                              : isCompleted
                              ? 'text-emerald-400'
                              : 'text-slate-400'
                          }`}
                        >
                          {isCompleted ? '✓ ' : ''}
                          {section.title}
                        </div>
                        {isRunning && (
                          <div className='h-0.5 w-8 bg-blue-500/50 rounded-full animate-pulse mt-1' />
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className='relative pl-6'>
                <div className='absolute left-2 top-0 h-4 w-px bg-white/10'></div>
                <div
                  className={`absolute left-0 top-1.5 w-4 h-4 rounded-full border flex items-center justify-center ${
                    status === 'completed'
                      ? 'bg-emerald-500/20 border-emerald-500'
                      : 'bg-slate-800 border-slate-700'
                  }`}
                >
                  {status === 'completed' && (
                    <CheckCircleIcon className='w-2.5 h-2.5 text-emerald-500' />
                  )}
                </div>
                <div
                  className={`text-sm font-medium ${
                    status === 'completed' ? 'text-white' : 'text-slate-500'
                  }`}
                >
                  最终汇总
                </div>
              </div>
            </div>
          </div>

          <div className='col-span-9 lg:col-span-7 flex flex-col h-full min-w-0 bg-[#0B0F17]'>
            <div className='flex-1 overflow-y-scroll overflow-x-hidden p-6 lg:p-10 scroll-smooth [&::-webkit-scrollbar]:w-1.5 [&::-webkit-scrollbar-track]:bg-transparent [&::-webkit-scrollbar-thumb]:bg-white/10 [&::-webkit-scrollbar-thumb]:rounded-full hover:[&::-webkit-scrollbar-thumb]:bg-white/20'>
              {generatedContent.length === 0 && !output && (
                <div className='flex flex-col items-center justify-center h-full text-slate-500'>
                  <LoaderIcon className='w-8 h-8 animate-spin mb-3 text-blue-500' />
                  <p>正在初始化研究环境...</p>
                </div>
              )}

              {generatedContent.map((section) => (
                <div
                  key={section.title}
                  className='mb-12 border-b border-white/5 pb-8 last:border-0'
                >
                  <h3 className='text-2xl font-bold text-white mb-6 flex items-center gap-3'>
                    <span className='text-blue-500/50 text-lg'>#</span>
                    {section.title}
                  </h3>
                  <MarkdownRenderer
                    content={section.content}
                    className='prose prose-invert max-w-none prose-headings:text-slate-200 prose-p:text-slate-300 prose-li:text-slate-300 prose-strong:text-white'
                  />
                </div>
              ))}

              {output && (
                <div className='animate-in fade-in pb-12'>
                  {plan?.sections[generatedContent.length] && (
                    <h3 className='text-2xl font-bold text-white mb-6 flex items-center gap-3'>
                      <span className='text-blue-500/50 text-lg'>#</span>
                      {plan.sections[generatedContent.length].title}
                      <span className='ml-3 inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-blue-500/10 text-blue-400 border border-blue-500/20 animate-pulse'>
                        Generating...
                      </span>
                    </h3>
                  )}
                  <MarkdownRenderer
                    content={output}
                    messageId={messageId ?? undefined}
                    className='prose prose-invert max-w-none prose-headings:text-slate-200 prose-p:text-slate-300 prose-li:text-slate-300 prose-strong:text-white'
                  />
                </div>
              )}

              {error && (
                <div className='mt-4 p-4 rounded-xl border border-red-500/30 bg-red-500/10 text-red-200 flex items-center gap-3'>
                  <AlertCircleIcon className='w-5 h-5 shrink-0' />
                  {error}
                </div>
              )}
            </div>

            {mergedToolCalls.length > 0 && (
              <div className='border-t border-white/10 bg-white/[0.02] max-h-48 overflow-y-auto overflow-x-hidden [&::-webkit-scrollbar]:w-1.5 [&::-webkit-scrollbar-track]:bg-transparent [&::-webkit-scrollbar-thumb]:bg-white/10 [&::-webkit-scrollbar-thumb]:rounded-full hover:[&::-webkit-scrollbar-thumb]:bg-white/20'>
                <div className='px-6 py-2 text-xs font-medium text-slate-500 sticky top-0 bg-[#0B0F17]/90 backdrop-blur border-b border-white/5'>
                  Tool Activity
                </div>
                <div className='p-4'>
                  <ToolCallDisplay toolCalls={mergedToolCalls} />
                </div>
              </div>
            )}
          </div>

          <div className='hidden lg:block col-span-3 border-l border-white/10 bg-[#0B0F17]/30 flex flex-col overflow-hidden'>
            <div className='p-4 border-b border-white/10'>
              <h3 className='text-sm font-medium text-white uppercase tracking-wider'>
                Research Context
              </h3>
            </div>
            <div className='flex-1 overflow-y-auto overflow-x-hidden p-4 space-y-6 [&::-webkit-scrollbar]:w-1.5 [&::-webkit-scrollbar-track]:bg-transparent [&::-webkit-scrollbar-thumb]:bg-white/10 [&::-webkit-scrollbar-thumb]:rounded-full hover:[&::-webkit-scrollbar-thumb]:bg-white/20'>
              {analysis?.keywords && (
                <div>
                  <div className='text-xs font-medium text-slate-500 mb-2'>
                    KEYWORDS
                  </div>
                  <div className='flex flex-wrap gap-2'>
                    {analysis.keywords.map((keyword) => (
                      <span
                        key={keyword}
                        className='px-2 py-1 rounded bg-white/5 border border-white/10 text-xs text-slate-300'
                      >
                        {keyword}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {analysis?.researchDirections && (
                <div>
                  <div className='text-xs font-medium text-slate-500 mb-2'>
                    DIRECTIONS
                  </div>
                  <ul className='space-y-2'>
                    {analysis.researchDirections.map(
                      (direction, directionIndex) => (
                        <li
                          key={`${direction}-${directionIndex}`}
                          className='text-xs text-slate-400 leading-relaxed flex gap-2'
                        >
                          <span className='text-blue-500'>•</span> {direction}
                        </li>
                      )
                    )}
                  </ul>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    );
  };

  const renderContent = () => {
    if (status === 'idle' && !plan && !isLoading) {
      return renderInitialView();
    }

    if (status === 'analyzing' || status === 'planning') {
      return (
        <div className='flex-1 flex flex-col items-center justify-center p-8'>
          <div className='w-16 h-16 rounded-full border-4 border-white/10 border-t-blue-500 animate-spin mb-6' />
          <div className='text-xl font-medium text-white mb-2'>
            {status === 'analyzing'
              ? '正在分析研究需求...'
              : '正在生成研究计划...'}
          </div>
          <div className='text-slate-400 text-sm max-w-md text-center'>
            DeepResearch 正在规划最适合的执行路径，请稍候。
          </div>
        </div>
      );
    }

    if (status === 'waiting_approval') {
      return renderPlanConfirmationView();
    }

    return renderExecutionDashboard();
  };

  return (
    <ProtectedRoute>
      <main className='flex-1 flex flex-row relative h-full overflow-hidden bg-[#0B0F17]'>
        <div className='absolute inset-0 tech-grid-bg z-0 pointer-events-none opacity-20' />
        <div className='ambient-glow opacity-30' />

        <SessionSidebar
          currentSessionId={sessionId}
          sessions={sessions}
          isLoading={sessionsLoading}
          isSwitchingSession={sessionsLoading}
          onSelect={selectSession}
          onNew={resetCurrentSession}
          onDelete={deleteSession}
          onRename={renameSession}
        />

        <div
          className={`flex-1 flex z-10 overflow-hidden relative h-full ${
            isCanvasVisible ? 'flex-row' : 'flex-col'
          }`}
        >
          <div
            className={`flex flex-col relative overflow-hidden h-full ${
              isCanvasVisible ? 'flex-1' : 'flex-1 w-full'
            }`}
          >
            {renderContent()}
          </div>

          {isCanvasVisible && (
            <div className='w-[600px] lg:w-[800px] shrink-0 border-l border-white/10 bg-[#0B0F17] shadow-2xl'>
              <CanvasPanel
                artifact={activeArtifact}
                isVisible={isCanvasVisible}
                onClose={handleCloseCanvas}
                onUpdateCode={handleUpdateCode}
              />
            </div>
          )}
        </div>
      </main>
    </ProtectedRoute>
  );
}
