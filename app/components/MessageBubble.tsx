'use client'

import { Bot, User } from 'lucide-react'
import { MarkdownRenderer } from './MarkdownRenderer'

/**
 * 消息数据结构
 */
export interface Message {
  id: string                // 消息唯一标识
  content: string           // 消息内容(支持 Markdown)
  role: 'user' | 'assistant' // 消息角色
  timestamp: Date           // 消息时间戳
  isStreaming?: boolean     // 是否正在流式传输(显示打字光标)
}

/**
 * 消息气泡组件的 Props
 */
interface MessageBubbleProps {
  message: Message  // 要显示的消息
  index: number     // 消息在列表中的索引(用于动画延迟)
}

/**
 * 消息气泡组件
 *
 * 显示单条聊天消息,包括:
 * - 用户头像(用户/AI 机器人)
 * - 消息内容(支持 Markdown 渲染)
 * - 时间戳
 * - 流式打字光标(AI 回复时)
 *
 * 特性:
 * - 根据角色自动调整布局(用户消息靠右,AI 消息靠左)
 * - 渐入动画效果
 * - 不同角色有不同的配色方案
 * - 支持流式响应实时显示
 */
export function MessageBubble({ message, index }: MessageBubbleProps) {
  return (
    <div
      className={`flex gap-4 opacity-0 ${message.role === 'user' ? 'flex-row-reverse' : 'flex-row'}`}
      style={{
        animation: `fadeIn 0.5s ease-out ${index * 0.1}s forwards`
      }}
    >
      {/* 头像 */}
      <div className="flex-shrink-0">
        <div className={`w-10 h-10 rounded-2xl flex items-center justify-center shadow-lg ${
          message.role === 'user'
            ? 'bg-gradient-to-br from-blue-500 to-cyan-500'
            : 'bg-gradient-to-br from-purple-500 to-pink-500'
        }`}>
          {message.role === 'user' ? (
            <User className="h-5 w-5 text-white" />
          ) : (
            <Bot className="h-5 w-5 text-white" />
          )}
        </div>
      </div>

      {/* 消息内容 */}
      <div className={`max-w-[75%] ${message.role === 'user' ? 'text-right' : 'text-left'}`}>
        <div className={`relative inline-block p-4 rounded-2xl shadow-lg backdrop-blur-sm border ${
          message.role === 'user'
            ? 'bg-gradient-to-br from-blue-500/90 to-cyan-500/90 text-white border-white/20 rounded-br-md'
            : 'bg-white/10 text-white border-white/20 rounded-bl-md'
        }`}>
          <div className="text-sm leading-relaxed">
            <MarkdownRenderer content={message.content} />
          </div>

          {/* 流式打字光标 */}
          {message.isStreaming && (
            <span className="inline-block w-2 h-5 bg-white ml-1 typing-cursor"></span>
          )}
        </div>

        <div className={`mt-2 text-xs text-purple-200 ${message.role === 'user' ? 'text-right' : 'text-left'}`}>
          {message.timestamp.toLocaleTimeString('zh-CN', {
            hour: '2-digit',
            minute: '2-digit'
          })}
        </div>
      </div>
    </div>
  )
}
