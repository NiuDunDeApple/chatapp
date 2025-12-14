import '../../utils/loadEnv';
import { NextRequest, NextResponse } from 'next/server';
import { HumanMessage } from '@langchain/core/messages';
import { getApp } from '@/app/agent/chatbot';

// 引入uuid生成器
import { randomUUID } from 'crypto';

export async function POST(request: NextRequest) {
  try {
    // 检测请求类型：FormData (有图片) 或 JSON (无图片)
    const contentType = request.headers.get('content-type');
    let message: string;
    let thread_id: string | undefined;
    let tools: string[] | undefined;
    let model: string | undefined;
    let images: File[] = [];

    if (contentType?.includes('multipart/form-data')) {
      // 处理 FormData（有图片）
      const formData = await request.formData();
      message = formData.get('message') as string;
      thread_id = formData.get('thread_id') as string;

      const toolsStr = formData.get('tools') as string;
      if (toolsStr) {
        try {
          tools = JSON.parse(toolsStr);
        } catch (e) {
          console.error('解析工具列表失败:', e);
        }
      }

      model = formData.get('model') as string;

      // 提取图片
      let i = 0;
      while (formData.get(`image_${i}`)) {
        images.push(formData.get(`image_${i}`) as File);
        i++;
      }
    } else {
      // 处理 JSON（无图片）
      const body = await request.json();
      message = body.message;
      thread_id = body.thread_id;
      tools = body.tools;
      model = body.model;
    }

    if (!message || typeof message !== 'string') {
      return NextResponse.json({ error: '无效的消息格式' }, { status: 400 });
    }

    console.log('收到请求 - 模型:', model, '工具:', tools, '图片数量:', images.length);

    // 创建消息对象
    const userMessage = new HumanMessage(message);
    // 优先使用前端传入的thread_id，否则自动生成
    const threadId =
      typeof thread_id === 'string' && thread_id ? thread_id : randomUUID();
    const threadConfig = { configurable: { thread_id: threadId } };

    // 创建流式响应
    const stream = new ReadableStream({
      async start(controller) {
        try {
          // 获取应用实例，传入模型和工具配置
          const app = await getApp(model, tools);

          // 参考 demo，使用 streamEvents 获取流式响应
          for await (const event of app.streamEvents(
            { messages: [userMessage] },
            { version: 'v2', ...threadConfig }
          )) {
            if (event.event === 'on_chat_model_stream') {
              const chunk = event.data?.chunk;
              if (chunk?.content) {
                const data =
                  JSON.stringify({
                    type: 'chunk',
                    content: chunk.content,
                  }) + '\n';
                controller.enqueue(new TextEncoder().encode(data));
              }
            }
          }
          // 发送结束标记
          const endData =
            JSON.stringify({
              type: 'end',
              status: 'success',
              thread_id: threadId,
            }) + '\n';
          controller.enqueue(new TextEncoder().encode(endData));
          controller.close();
        } catch (error) {
          console.error('流式聊天错误:', error);
          const errorData =
            JSON.stringify({
              type: 'error',
              error: '服务器内部错误',
              message: '抱歉，处理你的请求时出现了问题。请稍后重试。',
            }) + '\n';
          controller.enqueue(new TextEncoder().encode(errorData));
          controller.close();
        }
      },
    });

    // 返回流式响应
    return new Response(stream, {
      headers: {
        'Content-Type': 'text/plain; charset=utf-8',
        'Transfer-Encoding': 'chunked',
        'Cache-Control': 'no-cache',
        Connection: 'keep-alive',
      },
    });
  } catch (error) {
    console.error('聊天 API 错误:', error);
    return NextResponse.json(
      {
        error: '服务器内部错误',
        response: '抱歉，处理你的请求时出现了问题。请稍后重试。',
      },
      { status: 500 }
    );
  }
}

export async function GET(request: NextRequest) {
  // 判断是否为历史记录请求
  const { searchParams } = new URL(request.url);
  const thread_id = searchParams.get('thread_id');
  if (thread_id) {
    try {
      // 获取应用实例
      const app = await getApp();

      // 通过graph.getState获取历史
      const state = await app.getState({
        configurable: { thread_id },
      });
      return NextResponse.json({
        thread_id,
        history: state?.values?.messages || [],
      });
    } catch (e) {
      return NextResponse.json(
        { error: '获取历史记录失败', detail: String(e) },
        { status: 500 }
      );
    }
  }
  // 默认返回API信息
  return NextResponse.json({
    message: 'LangGraph 聊天 API 正在运行',
    version: '1.0.0',
    endpoints: {
      chat: 'POST /api/chat (流式响应)',
      history: 'GET /api/chat?thread_id=xxx (获取历史记录)',
    },
  });
}
