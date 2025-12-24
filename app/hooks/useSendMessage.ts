import { useCallback, useRef } from 'react'
import type { Message, ToolCall } from '../components/MessageBubble'
import { getCanvasParser, type CanvasArtifactParser } from '../canvas/CanvasArtifactParser'
import { canvasStore } from './useCanvasArtifacts'

/**
 * 消息发送 Hook 的参数接口
 */
interface UseSendMessageParams {
  sessionId: string                                    // 当前会话 ID
  setSessionId: (id: string) => void                   // 设置会话 ID（用于接收后端创建的新会话）
  setIsLoading: (loading: boolean) => void             // 设置加载状态
  addUserMessage: (content: string | Array<any>) => Message  // 添加用户消息（支持多模态）
  addAssistantMessage: () => Message                   // 添加 AI 消息
  updateMessageContent: (id: string, content: string) => void  // 更新消息内容
  finishStreaming: (id: string) => void                // 完成流式传输
  addErrorMessage: () => void                          // 添加错误消息
  fetchSessions: () => void                            // 重新获取会话列表
  updateToolCalls: (messageId: string, toolCalls: ToolCall[]) => void  // 更新工具调用
  addToolCall: (messageId: string, toolCall: ToolCall) => void  // 添加工具调用
  updateToolResult: (messageId: string, toolName: string, output: any) => void  // 更新工具结果
  updateToolError: (messageId: string, toolName: string, error: string) => void  // 更新工具错误
}

/**
 * 消息发送 Hook
 *
 * 负责处理消息发送的完整流程:
 * 1. 发送用户消息到服务器
 * 2. 接收并处理流式响应
 * 3. 实时更新 AI 回复
 * 4. 错误处理
 *
 * 流式响应格式:
 * - { type: 'session', thread_id: '...' } - 新会话 ID（首次发送消息时）
 * - { type: 'chunk', content: '...' } - 内容片段
 * - { type: 'end' } - 流结束
 * - { type: 'error', message: '...' } - 错误信息
 */
export function useSendMessage({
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
  updateToolError
}: UseSendMessageParams) {
  // Canvas 解析器实例
  const parserRef = useRef<CanvasArtifactParser | undefined>(getCanvasParser())

  // 设置解析器回调（只设置一次）
  if (parserRef.current) {
    parserRef.current.setCallbacks({
      onArtifactStart: (metadata) => {
        console.log('Canvas Artifact 开始:', metadata)
        canvasStore.setArtifact(metadata.messageId, {
          id: metadata.id,
          type: metadata.type,
          title: metadata.title,
          code: { language: 'jsx', content: '' },
          status: 'creating',
          isStreaming: true,
          messageId: metadata.messageId,
          sessionId: sessionId,
          currentVersion: 1,
          createdAt: new Date(),
          updatedAt: new Date(),
        })
      },
      onCodeComplete: (code) => {
        console.log('Canvas 代码完成:', code.language, code.content.slice(0, 50))
        // 更新当前正在构建的 artifact
        const pendingArtifactId = parserRef.current?.getPendingArtifact(sessionId)
        if (pendingArtifactId) {
          const artifact = canvasStore.getArtifact(sessionId, pendingArtifactId.id)
          if (artifact) {
            canvasStore.setArtifact(sessionId, {
              ...artifact,
              code,
              status: 'ready',
              isStreaming: false,
              updatedAt: new Date(),
            })
          }
        }
      },
      onArtifactComplete: (artifact) => {
        console.log('Canvas Artifact 完成:', artifact)
        // 更新 store
        const existing = canvasStore.getArtifact(artifact.messageId, artifact.id)
        const currentVersion = existing ? existing.currentVersion + 1 : 1
        canvasStore.setArtifact(artifact.messageId, {
          id: artifact.id,
          type: artifact.type,
          title: artifact.title,
          code: artifact.code,
          config: artifact.config,
          status: 'ready',
          isStreaming: false,
          messageId: artifact.messageId,
          sessionId: sessionId,
          currentVersion,
          createdAt: existing?.createdAt || new Date(),
          updatedAt: new Date(),
        })
      },
      onError: (error) => {
        console.error('Canvas 解析错误:', error)
      },
    })
    // 清除引用避免重复设置
    parserRef.current = undefined
  }

  /**
   * 发送消息并处理响应
   *
   * 流程:
   * 1. 添加用户消息到列表
   * 2. 发送 POST 请求到 /api/chat
   * 3. 更新会话名称(如果是第一条消息)
   * 4. 创建空的 AI 消息
   * 5. 读取流式响应并逐步更新消息内容
   * 6. 完成后移除打字光标
   *
   * @param input - 用户输入的消息内容
   * @param selectedTools - 用户选择的工具 ID 列表（可选）
   * @param selectedModel - 用户选择的模型 ID（可选）
   * @param images - 上传的图片文件列表（可选）
   */
  const sendMessage = useCallback(async (
    input: string,
    selectedTools?: string[],
    selectedModel?: string,
    images?: File[]
  ) => {
    setIsLoading(true)

    try {
      // 1. 处理图片：转换为 base64
      let messageContent: string | Array<any> = input
      const imageData: Array<{ data: string; mimeType: string }> = []

      if (images && images.length > 0) {
        // 将图片转换为 base64
        for (const image of images) {
          const base64 = await new Promise<string>((resolve, reject) => {
            const reader = new FileReader()
            reader.onload = () => {
              const result = reader.result as string
              // 移除 data:image/...;base64, 前缀
              const base64Data = result.split(',')[1]
              resolve(base64Data)
            }
            reader.onerror = reject
            reader.readAsDataURL(image)
          })

          imageData.push({
            data: base64,
            mimeType: image.type
          })
        }

        // 构建多模态内容数组
        messageContent = [
          { type: 'text', text: input },
          ...imageData.map(img => ({
            type: 'image_url',
            image_url: {
              url: `data:${img.mimeType};base64,${img.data}`
            }
          }))
        ]
      }

      // 2. 添加用户消息（支持多模态）
      addUserMessage(messageContent)

      // 3. 创建 AI 消息占位符
      const assistantMessage = addAssistantMessage()

      // 4. 发送请求到 API
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: messageContent, // 发送文本或多模态内容
          thread_id: sessionId,
          tools: selectedTools,
          model: selectedModel
        })
      })

      if (!response.ok) {
        throw new Error('网络请求失败')
      }



      // 5. 处理流式响应
      const reader = response.body?.getReader()
      if (!reader) {
        throw new Error('无法读取响应流')
      }

      const decoder = new TextDecoder()
      let buffer = ''  // 缓冲区,处理跨块的 JSON
      let newSessionId: string | null = null // 记录新创建的会话 ID
      let canvasFullContent = ''  // Canvas 解析用的完整内容缓冲

      // 获取 Canvas 解析器实例
      const canvasParser = getCanvasParser()

      // 6. 逐块读取响应流
      while (true) {
        const { done, value } = await reader.read()
        if (done) break

        // 解码二进制数据为文本
        buffer += decoder.decode(value, { stream: true })

        // 按行分割(每行是一个 JSON 对象)
        const lines = buffer.split('\n')
        buffer = lines.pop() || ''  // 保留不完整的行到缓冲区

        // 处理每一行
        for (const line of lines) {
          if (line.trim()) {
            try {
              const data = JSON.parse(line)
              console.log("%c Line:165 🍞 data", "color:#33a5ff", data);

              // 处理新会话 ID
              if (data.type === 'session' && data.thread_id) {
                console.log('收到新会话 ID:', data.thread_id)
                newSessionId = data.thread_id
                // 注意：不在这里立即设置 sessionId，避免触发历史加载覆盖当前消息
                // 将在流结束后设置
              }
              // 处理内容片段
              else if (data.type === 'chunk' && data.content) {
                // Canvas 解析：累积内容并解析
                canvasFullContent += data.content
                canvasParser.parse(assistantMessage.id!, data.content)

                // 正常更新消息内容
                updateMessageContent(assistantMessage.id!, data.content)
              }
              // 处理工具调用
              else if (data.type === 'tool_calls' && data.tool_calls) {
                console.log('收到工具调用:', data.tool_calls)
                updateToolCalls(assistantMessage.id!, data.tool_calls)
              }
              // 处理工具执行结果
              else if (data.type === 'tool_result' && data.name) {
                // 兼容新旧格式：优先使用 data.data.output，降级到 data.output
                const output = data.data?.output ?? data.output
                console.log('收到工具结果:', data.name, output)
                updateToolResult(assistantMessage.id!, data.name, output)
              }
              // 处理工具执行错误
              else if (data.type === 'tool_error' && data.name) {
                // 兼容新旧格式：优先使用 data.data.error，降级到 data.error
                const error = data.data?.error?.message || data.data?.error || data.error
                console.error('工具执行错误:', data.name, error)
                updateToolError(assistantMessage.id!, data.name, error || '未知错误')
              }
              // 流结束
              else if (data.type === 'end') {
                // 从最终消息中提取工具调用信息(如果有)
                if (data.message && data.message.tool_calls) {
                  console.log('从最终消息中提取工具调用:', data.message.tool_calls)
                  updateToolCalls(assistantMessage.id!, data.message.tool_calls)
                }
                finishStreaming(assistantMessage.id!)
                break
              }
              // 服务器错误
              else if (data.type === 'error') {
                throw new Error(data.message || '服务器错误')
              }
            } catch (parseError) {
              console.error('解析流数据错误:', parseError)
            }
          }
        }
      }

      // 7. 流结束后，设置 sessionId 并刷新会话列表
      if (newSessionId) {
        // 如果是新会话，先设置 sessionId（触发历史加载）
        setSessionId(newSessionId)
        // 然后刷新会话列表（后端已经创建了带名称的会话）
        fetchSessions()
      }

    } catch (error) {
      // 7. 错误处理
      console.error('发送消息时出错:', error)
      addErrorMessage()
    } finally {
      // 8. 清理加载状态
      setIsLoading(false)
    }
  }, [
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
    updateToolResult,
    updateToolError
  ])

  return { sendMessage }
}

