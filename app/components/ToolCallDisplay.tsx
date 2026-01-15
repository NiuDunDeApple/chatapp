'use client'

import { useEffect, useId, useState } from 'react'
import { ChevronDown, ChevronRight, Wrench, CheckCircle, XCircle, Loader2, Video, Image as ImageIcon } from 'lucide-react'
import type { ToolCall } from './MessageBubble'
import { VideoCard } from './VideoCard'
import { ImageCard } from './ImageCard'

interface ToolCallDisplayProps {
  toolCalls: ToolCall[]
}

const VIDEO_TOOL_NAME = 'google_video_generation'
const IMAGE_TOOL_NAME = 'google_image_generation'

export function ToolCallDisplay({ toolCalls }: ToolCallDisplayProps) {
  const [expandedTools, setExpandedTools] = useState<Set<string>>(new Set())
  const [isGroupExpanded, setIsGroupExpanded] = useState(toolCalls.length <= 1)
  const groupId = useId()

  useEffect(() => {
    setIsGroupExpanded(toolCalls.length <= 1)
  }, [toolCalls.length])

  const toggleTool = (toolId: string) => {
    setExpandedTools(prev => {
      const next = new Set(prev)
      if (next.has(toolId)) {
        next.delete(toolId)
      } else {
        next.add(toolId)
      }
      return next
    })
  }

  if (!toolCalls || toolCalls.length === 0) {
    return null
  }

  const hasError = toolCalls.some((toolCall) => toolCall.error !== undefined)
  const isExecuting = toolCalls.some((toolCall) => toolCall.output === undefined && toolCall.error === undefined)
  const isSuccess = !hasError && !isExecuting
  const shouldGroup = toolCalls.length > 1

  return (
    <div className="mt-3 space-y-2">
      {shouldGroup ? (
        <div className="border border-white/10 rounded-lg overflow-hidden bg-white/5">
          <button
            type="button"
            aria-expanded={isGroupExpanded}
            aria-controls={groupId}
            onClick={() => setIsGroupExpanded((prev) => !prev)}
            className="w-full px-3 py-2 flex items-center gap-2 hover:bg-white/5 transition-colors text-left"
          >
            {isGroupExpanded ? (
              <ChevronDown className="w-4 h-4 text-slate-400 flex-shrink-0" />
            ) : (
              <ChevronRight className="w-4 h-4 text-slate-400 flex-shrink-0" />
            )}
            <Wrench className="w-4 h-4 text-blue-400 flex-shrink-0" />
            <span className="text-sm font-medium text-slate-200 flex-1">
              {toolCalls.length} 个工具调用
            </span>
            {isExecuting && (
              <Loader2 className="w-4 h-4 text-yellow-400 animate-spin flex-shrink-0" />
            )}
            {hasError && (
              <XCircle className="w-4 h-4 text-red-400 flex-shrink-0" />
            )}
            {isSuccess && (
              <CheckCircle className="w-4 h-4 text-green-400 flex-shrink-0" />
            )}
          </button>

          {isGroupExpanded && (
            <div id={groupId} className="px-3 py-2 space-y-2 bg-white/[0.02]">
              {toolCalls.map((toolCall) => {
                const isExpanded = expandedTools.has(toolCall.id)
                const hasOutput = toolCall.output !== undefined
                const hasError = toolCall.error !== undefined
                const isExecuting = !hasOutput && !hasError
                const isVideoTool = toolCall.name === VIDEO_TOOL_NAME
                const isImageTool = toolCall.name === IMAGE_TOOL_NAME

                if (isVideoTool && isExecuting) {
                  return (
                    <VideoCard
                      key={toolCall.id}
                      status="loading"
                      prompt={toolCall.args?.prompt as string}
                    />
                  )
                }

                if (isImageTool && isExecuting) {
                  return (
                    <ImageCard
                      key={toolCall.id}
                      status="loading"
                      prompt={toolCall.args?.prompt as string}
                    />
                  )
                }

                return (
                  <div
                    key={toolCall.id}
                    className="border border-white/10 rounded-md overflow-hidden bg-white/[0.03]"
                  >
                    <button
                      onClick={() => toggleTool(toolCall.id)}
            className="w-full px-3 py-2 flex items-center gap-2 hover:bg-white/5 transition-colors text-left rounded-t-lg border-b border-white/10"

                    >
                      {isExpanded ? (
                        <ChevronDown className="w-4 h-4 text-slate-400 flex-shrink-0" />
                      ) : (
                        <ChevronRight className="w-4 h-4 text-slate-400 flex-shrink-0" />
                      )}

                      {isVideoTool ? (
                        <Video className="w-4 h-4 text-purple-400 flex-shrink-0" />
                      ) : isImageTool ? (
                        <ImageIcon className="w-4 h-4 text-blue-400 flex-shrink-0" />
                      ) : (
                        <Wrench className="w-4 h-4 text-blue-400 flex-shrink-0" />
                      )}

                      <span className="text-sm font-medium text-slate-200 flex-1">
                        {toolCall.name}
                      </span>

                      {isExecuting && (
                        <Loader2 className="w-4 h-4 text-yellow-400 animate-spin flex-shrink-0" />
                      )}
                      {hasOutput && (
                        <CheckCircle className="w-4 h-4 text-green-400 flex-shrink-0" />
                      )}
                      {hasError && (
                        <XCircle className="w-4 h-4 text-red-400 flex-shrink-0" />
                      )}
                    </button>

                    {/* 展开的详细信息 */}
                    {isExpanded && (
                      <div className="px-3 pb-3 space-y-2 text-sm">
                        {/* 输入参数 */}
                        {toolCall.args && Object.keys(toolCall.args).length > 0 && (
                          <div>
                            <div className="text-xs font-semibold text-slate-400 mb-1">
                              输入参数:
                            </div>
                            <pre className="bg-black/30 rounded p-2 overflow-x-auto text-xs text-slate-300">
                              {JSON.stringify(toolCall.args, null, 2)}
                            </pre>
                          </div>
                        )}

                        {/* 输出结果 */}
                        {hasOutput && (
                          <div>
                            <div className="text-xs font-semibold text-green-400 mb-1">
                              输出结果:
                            </div>
                            <pre className="bg-black/30 rounded p-2 overflow-x-auto text-xs text-slate-300">
                              {typeof toolCall.output === 'string'
                                ? toolCall.output
                                : JSON.stringify(toolCall.output, null, 2)}
                            </pre>
                          </div>
                        )}

                        {/* 错误信息 */}
                        {hasError && (
                          <div>
                            <div className="text-xs font-semibold text-red-400 mb-1">
                              错误信息:
                            </div>
                            <pre className="bg-red-900/20 rounded p-2 overflow-x-auto text-xs text-red-300">
                              {toolCall.error}
                            </pre>
                          </div>
                        )}

                        {/* 执行中状态 */}
                        {isExecuting && (
                          <div className="text-xs text-yellow-400 italic">
                            正在执行工具...
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                )
              })}
            </div>
          )}
        </div>
      ) : (
        <div id={groupId} className="space-y-2">
          {toolCalls.map((toolCall) => {
            const isExpanded = expandedTools.has(toolCall.id)
            const hasOutput = toolCall.output !== undefined
            const hasError = toolCall.error !== undefined
            const isExecuting = !hasOutput && !hasError
            const isVideoTool = toolCall.name === VIDEO_TOOL_NAME
            const isImageTool = toolCall.name === IMAGE_TOOL_NAME

            if (isVideoTool && isExecuting) {
              return (
                <VideoCard
                  key={toolCall.id}
                  status="loading"
                  prompt={toolCall.args?.prompt as string}
                />
              )
            }

            if (isImageTool && isExecuting) {
              return (
                <ImageCard
                  key={toolCall.id}
                  status="loading"
                  prompt={toolCall.args?.prompt as string}
                />
              )
            }

            return (
              <div
                key={toolCall.id}
                className="border border-white/10 rounded-md overflow-hidden bg-white/[0.03]"
              >
                <button
                  onClick={() => toggleTool(toolCall.id)}
                  className="w-full px-3 py-2 flex items-center gap-2 hover:bg-white/5 transition-colors text-left"
                >
                  {isExpanded ? (
                    <ChevronDown className="w-4 h-4 text-slate-400 flex-shrink-0" />
                  ) : (
                    <ChevronRight className="w-4 h-4 text-slate-400 flex-shrink-0" />
                  )}

                  {isVideoTool ? (
                    <Video className="w-4 h-4 text-purple-400 flex-shrink-0" />
                  ) : isImageTool ? (
                    <ImageIcon className="w-4 h-4 text-blue-400 flex-shrink-0" />
                  ) : (
                    <Wrench className="w-4 h-4 text-blue-400 flex-shrink-0" />
                  )}

                  <span className="text-sm font-medium text-slate-200 flex-1">
                    {toolCall.name}
                  </span>

                  {isExecuting && (
                    <Loader2 className="w-4 h-4 text-yellow-400 animate-spin flex-shrink-0" />
                  )}
                  {hasOutput && (
                    <CheckCircle className="w-4 h-4 text-green-400 flex-shrink-0" />
                  )}
                  {hasError && (
                    <XCircle className="w-4 h-4 text-red-400 flex-shrink-0" />
                  )}
                </button>

                {/* 展开的详细信息 */}
                {isExpanded && (
                  <div className="px-3 pb-3 space-y-2 text-sm">
                    {/* 输入参数 */}
                    {toolCall.args && Object.keys(toolCall.args).length > 0 && (
                      <div>
                        <div className="text-xs font-semibold text-slate-400 mb-1">
                          输入参数:
                        </div>
                        <pre className="bg-black/30 rounded p-2 overflow-x-auto text-xs text-slate-300">
                          {JSON.stringify(toolCall.args, null, 2)}
                        </pre>
                      </div>
                    )}

                    {/* 输出结果 */}
                    {hasOutput && (
                      <div>
                        <div className="text-xs font-semibold text-green-400 mb-1">
                          输出结果:
                        </div>
                        <pre className="bg-black/30 rounded p-2 overflow-x-auto text-xs text-slate-300">
                          {typeof toolCall.output === 'string'
                            ? toolCall.output
                            : JSON.stringify(toolCall.output, null, 2)}
                        </pre>
                      </div>
                    )}

                    {/* 错误信息 */}
                    {hasError && (
                      <div>
                        <div className="text-xs font-semibold text-red-400 mb-1">
                          错误信息:
                        </div>
                        <pre className="bg-red-900/20 rounded p-2 overflow-x-auto text-xs text-red-300">
                          {toolCall.error}
                        </pre>
                      </div>
                    )}

                    {/* 执行中状态 */}
                    {isExecuting && (
                      <div className="text-xs text-yellow-400 italic">
                        正在执行工具...
                      </div>
                    )}
                  </div>
                )}
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
