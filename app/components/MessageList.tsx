'use client'

import { useRef, useEffect } from 'react'
import { MessageBubble, type Message } from './MessageBubble'
import { LoadingIndicator } from './LoadingIndicator'

/**
 * 消息列表组件的 Props
 */
interface MessageListProps {
  messages: Message[]    // 要显示的消息数组
  isLoading: boolean     // 是否正在加载中
}

/**
 * 消息列表组件
 *
 * 功能:
 * - 显示所有聊天消息
 * - 自动滚动到最新消息
 * - 显示加载动画(AI 回复中)
 * - 自定义滚动条样式
 *
 * 特性:
 * - 当新消息到达时自动平滑滚动到底部
 * - 毛玻璃效果背景
 * - 消息间距优化
 */
export function MessageList({ messages, isLoading }: MessageListProps) {
  const messagesEndRef = useRef<HTMLDivElement>(null)  // 用于标记列表底部的引用

  /**
   * 滚动到消息列表底部
   * 使用平滑滚动动画
   */
  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }

  // 当消息列表变化时,自动滚动到底部
  useEffect(() => {
    scrollToBottom()
  }, [messages])

  return (
    <div className="flex-1 backdrop-blur-md bg-white/5 rounded-3xl border border-white/20 shadow-2xl overflow-hidden mb-4 min-h-0">
      <div className="h-full overflow-y-auto p-6 space-y-4 custom-scrollbar">
        {messages.map((message, index) => (
          <MessageBubble key={message.id} message={message} index={index} />
        ))}

        {isLoading && <LoadingIndicator />}

        <div ref={messagesEndRef} />
      </div>
    </div>
  )
}
