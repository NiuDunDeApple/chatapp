'use client'

import { Sparkles, Zap } from 'lucide-react'

/**
 * 聊天页面头部导航栏组件
 *
 * 显示内容:
 * - 左侧: 应用图标、标题和状态指示器
 * - 右侧: 技术标签(模型名称、技术栈、特性)
 *
 * 特性:
 * - 毛玻璃效果背景
 * - 在线状态指示(绿色脉冲点)
 * - 技术标签展示当前使用的 AI 模型和技术
 */
export function ChatHeader() {
  return (
    <header className="relative z-10 backdrop-blur-md bg-white/10 border-b border-white/20 p-4 flex-shrink-0 w-full">
      <div className="max-w-4xl mx-auto">
        <div className="flex items-center justify-between">
          {/* 左侧：图标和标题 */}
          <div className="flex items-center gap-3">
            <div className="relative">
              <div className="w-10 h-10 bg-gradient-to-br from-purple-400 to-cyan-400 rounded-xl flex items-center justify-center shadow-lg">
                <Sparkles className="h-5 w-5 text-white" />
              </div>
              <div className="absolute -top-1 -right-1 w-3 h-3 bg-green-400 rounded-full border-2 border-white"></div>
            </div>
            <div>
              <h1 className="text-xl font-bold text-white flex items-center gap-2">
                LangGraph AI 助手
                <Zap className="h-4 w-4 text-yellow-400" />
              </h1>
              <p className="text-purple-200 text-xs">智能对话 • 实时响应 • 无限可能</p>
            </div>
          </div>
          {/* 右侧：技术标签 */}
          <div className="flex items-center gap-2">
            <div className="px-2 py-1 bg-gradient-to-r from-purple-500/20 to-cyan-500/20 backdrop-blur-sm border border-white/20 rounded-full text-white text-xs flex items-center gap-1">
              <div className="w-1.5 h-1.5 bg-green-400 rounded-full animate-pulse"></div>
              qwen-plus
            </div>
            <div className="px-2 py-1 bg-gradient-to-r from-cyan-500/20 to-purple-500/20 backdrop-blur-sm border border-white/20 rounded-full text-white text-xs">
              🚀 StateGraph
            </div>
            <div className="px-2 py-1 bg-gradient-to-r from-pink-500/20 to-orange-500/20 backdrop-blur-sm border border-white/20 rounded-full text-white text-xs">
              ⚡ 流式
            </div>
          </div>
        </div>
      </div>
    </header>
  )
}
