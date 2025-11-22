'use client'

import { useState, useRef, useEffect } from 'react'
import { Send, MessageCircle } from 'lucide-react'

/**
 * 聊天输入框组件的 Props
 */
interface ChatInputProps {
  onSend: (message: string) => void  // 发送消息的回调函数
  disabled?: boolean                  // 是否禁用输入(发送中时禁用)
}

/**
 * 聊天输入框组件
 *
 * 特性:
 * - 自动调整高度的文本框(最大 120px)
 * - Enter 发送,Shift+Enter 换行
 * - 自定义滚动条样式
 * - 发送按钮悬停效果
 * - 实时连接状态指示器
 *
 * 交互:
 * - 按 Enter 键发送消息
 * - 按 Shift+Enter 换行
 * - 点击发送按钮发送消息
 * - 发送中时禁用所有输入
 */
export function ChatInput({ onSend, disabled = false }: ChatInputProps) {
  const [input, setInput] = useState('')  // 输入框内容
  const textareaRef = useRef<HTMLTextAreaElement>(null)  // 文本框引用

  /**
   * 自动调整文本框高度
   * 根据内容动态调整,最大高度 120px
   */
  const adjustTextareaHeight = () => {
    const textarea = textareaRef.current
    if (textarea) {
      textarea.style.height = 'auto'
      textarea.style.height = Math.min(textarea.scrollHeight, 120) + 'px'
    }
  }

  /**
   * 处理消息发送
   * 清空输入框并重置高度
   */
  const handleSend = () => {
    if (!input.trim() || disabled) return
    onSend(input.trim())
    setInput('')
    // 重置高度
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto'
    }
  }

  /**
   * 处理键盘事件
   * Enter 发送,Shift+Enter 换行
   */
  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      handleSend()
    }
  }

  /**
   * 处理输入变化
   * 更新状态并调整高度
   */
  const handleInputChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setInput(e.target.value)
    adjustTextareaHeight()
  }

  // 监听输入变化,自动调整高度
  useEffect(() => {
    adjustTextareaHeight()
  }, [input])

  return (
    <div className="backdrop-blur-md bg-white/10 rounded-2xl border border-white/20 shadow-2xl p-4 flex-shrink-0">
      <div className="flex items-end gap-4">
        <div className="flex-1 relative input-focus-effect">
          <textarea
            ref={textareaRef}
            value={input}
            onChange={handleInputChange}
            onKeyPress={handleKeyPress}
            placeholder="输入你的消息... (支持 Shift+Enter 换行)"
            className="w-full bg-white/5 border border-white/20 rounded-xl px-4 py-3 text-white placeholder-purple-200 resize-none focus:outline-none focus:ring-2 focus:ring-purple-400 focus:border-transparent backdrop-blur-sm transition-all duration-200 text-sm input-scrollbar"
            rows={1}
            disabled={disabled}
            style={{ maxHeight: '120px' }}
          />
        </div>

        <button
          onClick={handleSend}
          disabled={!input.trim() || disabled}
          className="group p-3 bg-gradient-to-r from-purple-500 to-cyan-500 text-white rounded-xl hover:from-purple-600 hover:to-cyan-600 disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-200 shadow-lg hover:shadow-xl transform hover:scale-105 active:scale-95"
        >
          <Send className="h-5 w-5 transition-transform duration-200 group-hover:translate-x-0.5" />
        </button>
      </div>

      <div className="flex items-center justify-between mt-3 text-xs text-purple-200">
        <div className="flex items-center gap-2">
          <MessageCircle className="h-3 w-3" />
          <span>按 Enter 发送,Shift+Enter 换行</span>
        </div>
        <div className="flex items-center gap-1">
          <div className="w-2 h-2 bg-green-400 rounded-full animate-pulse"></div>
          <span>实时连接</span>
        </div>
      </div>
    </div>
  )
}
