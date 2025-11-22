'use client'

// 导入组件
import SessionSidebar from './components/SessionSidebar'
import { ChatHeader } from './components/ChatHeader'
import { MessageList } from './components/MessageList'
import { ChatInput } from './components/ChatInput'
import { BackgroundEffects } from './components/BackgroundEffects'

// 导入自定义 Hooks
import { useChatMessages } from './hooks/useChatMessages'
import { useSessionManager } from './hooks/useSessionManager'
import { useChatHistory } from './hooks/useChatHistory'
import { useSendMessage } from './hooks/useSendMessage'

/**
 * 聊天页面主组件
 *
 * 该组件是聊天应用的主页面,负责:
 * 1. 整合所有子组件(头部、侧边栏、消息列表、输入框)
 * 2. 管理聊天消息状态
 * 3. 管理会话(session)状态
 * 4. 处理消息发送和历史记录加载
 *
 * 架构说明:
 * - 使用自定义 hooks 分离业务逻辑
 * - 组件只负责 UI 渲染和状态组合
 * - 所有复杂逻辑都封装在 hooks 中
 */
export default function ChatPage() {
  // ==================== 消息管理 ====================
  // 使用 useChatMessages hook 管理所有消息相关的状态和方法
  const {
    messages,              // 当前会话的所有消息
    isLoading,             // 是否正在加载(发送消息中)
    setIsLoading,          // 设置加载状态
    addUserMessage,        // 添加用户消息
    addAssistantMessage,   // 添加 AI 助手消息
    updateMessageContent,  // 更新消息内容(用于流式响应)
    finishStreaming,       // 完成流式传输
    addErrorMessage,       // 添加错误消息
    loadMessages           // 加载历史消息
  } = useChatMessages()

  // ==================== 会话管理 ====================
  // 使用 useSessionManager hook 管理会话(session)相关状态
  const {
    sessionId,             // 当前会话 ID
    sidebarRef,            // 侧边栏组件引用
    createNewSession,      // 创建新会话
    selectSession,         // 切换会话
    updateSessionName,     // 更新会话名称
    setHasUserMessage      // 设置是否有用户消息(用于判断是否需要更新会话名)
  } = useSessionManager()

  // ==================== 历史记录加载 ====================
  // 使用 useChatHistory hook 自动加载会话历史
  // 当 sessionId 变化时,会自动触发历史记录加载
  useChatHistory(sessionId, loadMessages, setHasUserMessage)

  // ==================== 消息发送 ====================
  // 使用 useSendMessage hook 处理消息发送逻辑
  const { sendMessage } = useSendMessage({
    sessionId,
    setIsLoading,
    addUserMessage,
    addAssistantMessage,
    updateMessageContent,
    finishStreaming,
    addErrorMessage,
    updateSessionName
  })

  // ==================== 渲染 UI ====================
  return (
    <div className="h-screen flex flex-col bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900 relative overflow-hidden">
      {/* 背景动画效果(点阵和渐变光球) */}
      <BackgroundEffects />

      {/* 顶部导航栏 */}
      <ChatHeader />

      {/* 主体内容区域 */}
      <div className="relative z-10 flex flex-1 h-0">
        {/* 左侧会话历史侧边栏 */}
        <SessionSidebar
          ref={sidebarRef}
          currentSessionId={sessionId}
          onSelect={selectSession}
          onNew={createNewSession}
        />

        {/* 右侧聊天区域 */}
        <div className="flex-1 flex flex-col">
          <div className="flex-1 max-w-4xl mx-auto w-full flex flex-col p-4 min-h-0">
            {/* 消息列表 */}
            <MessageList messages={messages} isLoading={isLoading} />
            {/* 消息输入框 */}
            <ChatInput onSend={sendMessage} disabled={isLoading} />
          </div>
        </div>
      </div>
    </div>
  )
}
