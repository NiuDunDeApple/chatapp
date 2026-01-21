'use client';

import { useRef, useMemo, useState, useEffect } from 'react';
import type { CanvasArtifact } from './canvas/canvas-types';

// 导入组件
import { ProtectedRoute } from './components/ProtectedRoute';
import SessionSidebar from './components/SessionSidebar';
import { ChatHeader } from './components/ChatHeader';
import { MessageList } from './components/MessageList';
import { ChatInput, type ChatInputHandle } from './components/ChatInput';
import { Tool } from './components/ToolSelector';
import { Model } from './components/ModelSelector';
import { CanvasPanel } from './components/canvas/CanvasPanel';

// 导入自定义 Hooks
import { useChatMessages } from './hooks/useChatMessages';
import { useSessionManager } from './hooks/useSessionManager';
import { useChatHistory } from './hooks/useChatHistory';
import { useSendMessage } from './hooks/useSendMessage';
import { canvasStore } from './hooks/useCanvasArtifacts';
import { useToolSelection } from './hooks/useToolSelection';

// 导入工具配置
import { getEnabledTools } from './agent/config/unified-tools.config';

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
  const chatInputRef = useRef<ChatInputHandle>(null);

  // Canvas Panel 状态
  const [activeArtifact, setActiveArtifact] = useState<CanvasArtifact | null>(null);
  const [isCanvasVisible, setIsCanvasVisible] = useState(false);

  // 工具选择状态（持久化到 localStorage，跨会话保留）
  const { selectedTools, setSelectedTools } = useToolSelection();

  // 监听 canvas store 变化
  useEffect(() => {
    const unsubscribe = canvasStore.subscribe(() => {
      const artifact = canvasStore.getActiveArtifact();
      setActiveArtifact(artifact ?? null);
      setIsCanvasVisible(canvasStore.getIsCanvasVisible());
    });
    return unsubscribe;
  }, []);

  // 处理关闭 Canvas Panel
  const handleCloseCanvas = () => {
    canvasStore.setIsCanvasVisible(false);
    canvasStore.setActiveArtifactId(null);
  };

  // 处理代码更新
  const handleUpdateCode = (messageId: string, artifactId: string, code: string) => {
    const artifact = canvasStore.getArtifact(messageId, artifactId);
    if (artifact) {
      canvasStore.setArtifact(messageId, {
        ...artifact,
        code: {
          ...artifact.code,
          content: code,
        },
        updatedAt: new Date(),
      });
    }
  };

  // ==================== 模型配置 ====================
  // 从 localStorage 读取保存的模型,如果没有则使用默认值
  const [currentModel, setCurrentModel] = useState(() => {
    if (typeof window !== 'undefined') {
      const savedModel = localStorage.getItem('selectedModel');
      return savedModel || 'google:gemini-3-flash-preview';
    }
    return 'google:gemini-3-flash-preview';
  });

  // 当模型切换时保存到 localStorage
  const handleModelChange = (modelId: string) => {
    setCurrentModel(modelId);
    if (typeof window !== 'undefined') {
      localStorage.setItem('selectedModel', modelId);
    }
  };

  // 可用的模型列表（支持多个提供商）
  // 模型 ID 格式：provider:modelName
  // - Google Gemini: https://ai.google.dev/gemini-api/docs/models?hl=zh-cn
  // - 通义千问: https://help.aliyun.com/zh/dashscope/developer-reference/model-square
  const availableModels = useMemo<Model[]>(
    () => [
      // Google Gemini 模型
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
      // 通义千问模型（OpenAI 兼容模式）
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
      // DeepSeek 模型（OpenAI 兼容模式）
      {
        id: 'openai:deepseek-v3.2',
        name: 'DeepSeek V3.2',
        description: 'DeepSeek 最新模型，强大的推理能力',
      },
    ],
    []
  );

  // ==================== 工具配置 ====================
  // 使用统一工具配置，包含自定义工具和 MCP 工具
  const availableTools = useMemo<Tool[]>(() => {
    return getEnabledTools().map((tool) => ({
      id: tool.id,
      name: tool.name,
      description: tool.description,
      icon: tool.icon || '🛠️',
    }));
  }, []);

  // ==================== 消息管理 ====================
  // 使用 useChatMessages hook 管理所有消息相关的状态和方法
  const {
    messages, // 当前会话的所有消息
    isLoading, // 是否正在加载(发送消息中)
    setIsLoading, // 设置加载状态
    addUserMessage, // 添加用户消息
    addAssistantMessage, // 添加 AI 助手消息
    updateMessageContent, // 更新消息内容(用于流式响应)
    finishStreaming, // 完成流式传输
    addErrorMessage, // 添加错误消息
    loadMessages, // 加载历史消息
    updateToolCalls, // 更新工具调用
    addToolCall, // 添加工具调用
    updateToolResult, // 更新工具执行结果
    updateToolError, // 更新工具执行错误
  } = useChatMessages();

  // ==================== 会话管理 ====================
  // 使用 useSessionManager hook 管理会话(session)相关状态
  const {
    sessionId, // 当前会话 ID
    setSessionId, // 设置会话 ID（接收后端创建的新会话）
    sessions, // 会话列表
    isLoading: sessionsLoading, // 会话列表加载状态
    selectSession, // 切换会话
    deleteSession, // 删除会话
    renameSession, // 重命名会话
    resetCurrentSession, // 重置当前会话（新建对话）
    fetchSessions, // 重新获取会话列表
    setHasUserMessage, // 设置是否有用户消息(用于判断是否需要更新会话名)
    isNewSession, // 是否为新创建的会话
  } = useSessionManager('chat');

  // ==================== 历史记录加载 ====================
  // 使用 useChatHistory hook 自动加载会话历史
  // 当 sessionId 变化时,会自动触发历史记录加载
  // 新会话时不会加载历史记录（通过 isNewSession 标记控制）
  const { isLoadingHistory } = useChatHistory(sessionId, loadMessages, setHasUserMessage, isNewSession);

  // 调试：打印 sessionId 变化
  useEffect(() => {
    console.log('[page.tsx] sessionId 变化', {
      sessionId,
      currentMessageCount: messages.length,
      isLoadingHistory,
    })
  }, [sessionId, messages.length, isLoadingHistory])

  // ==================== 消息发送 ====================
  // 使用 useSendMessage hook 处理消息发送逻辑
  const { sendMessage, stopGeneration } = useSendMessage({
    sessionId,
    setSessionId,
    setIsLoading,
    addUserMessage,
    addAssistantMessage,
    updateMessageContent,
    finishStreaming,
    addErrorMessage,
    fetchSessions,
    updateToolCalls,
    addToolCall,
    updateToolResult,
    updateToolError,
  });

  // 处理建议点击
  const handleSuggestionClick = (text: string) => {
    if (chatInputRef.current) {
      chatInputRef.current.setInput(text);
    }
  };

  // ==================== 渲染 UI ====================
  return (
    <ProtectedRoute>
      <main className='flex-1 flex flex-row relative h-full overflow-hidden'>
        {/* 动态背景 */}
        <div className='absolute inset-0 tech-grid-bg z-0 pointer-events-none'></div>
        <div className='ambient-glow'></div>

        {/* 左侧会话历史侧边栏 - Full Height */}
        <SessionSidebar
          currentSessionId={sessionId}
          sessions={sessions}
          isLoading={sessionsLoading}
          isSwitchingSession={isLoadingHistory}
          onSelect={selectSession}
          onNew={resetCurrentSession}
          onDelete={deleteSession}
          onRename={renameSession}
        />

        {/* 右侧主体内容区域 - 支持左右分栏 */}
        <div className={`flex-1 flex z-10 overflow-hidden relative h-full ${isCanvasVisible ? 'flex-row' : 'flex-col'}`}>
          {/* 聊天区域 - 当 Canvas 可见时占据左侧 */}
          <div className={`flex flex-col relative overflow-hidden h-full ${isCanvasVisible ? 'flex-1' : 'flex-1 w-full'}`}>
            {/* 顶部导航栏 */}
            <ChatHeader />

            <div className='flex-1 flex flex-col relative overflow-hidden'>
              <div
                className='flex-1 overflow-y-auto scrollbar-hide scroll-smooth flex flex-col z-10 pb-32'
                id='chat-container'
              >
                {/* 消息列表 */}
                <MessageList
                  messages={messages}
                  isLoading={isLoading}
                  isLoadingHistory={isLoadingHistory}
                  onSuggestionClick={handleSuggestionClick}
                />
              </div>

              {/* 消息输入框 */}
              <div className='absolute bottom-8 left-0 right-0 px-4 md:px-8 flex justify-center z-30'>
                <ChatInput
                  ref={chatInputRef}
                  onSend={sendMessage}
                  onStop={stopGeneration}
                  disabled={isLoading}
                  availableTools={availableTools}
                  availableModels={availableModels}
                  currentModel={currentModel}
                  onModelChange={handleModelChange}
                  selectedTools={selectedTools}
                  onToolsChange={setSelectedTools}
                />
              </div>
            </div>
          </div>

          {/* Canvas 面板 - 当可见时占据右侧 */}
          {isCanvasVisible && (
            <div className='w-[600px] lg:w-[800px] shrink-0 border-l border-gray-200 dark:border-gray-700'>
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
