import '../../utils/loadEnv';
import { NextRequest, NextResponse } from 'next/server';
import { deepResearchService } from '@/app/services';
import { withAuth } from '@/app/middleware/auth';

export const GET = withAuth(async (request: NextRequest, auth) => {
  try {
    const { searchParams } = new URL(request.url);
    const threadId = searchParams.get('thread_id');

    if (!threadId) {
      return NextResponse.json({ error: '缺少 thread_id' }, { status: 400 });
    }

    const user = auth.user;
    if (!user) {
      return NextResponse.json({ error: '未授权' }, { status: 401 });
    }

    const state = await deepResearchService.getResearchState(
      threadId,
      user.id,
      auth.client
    );

    return NextResponse.json({ state });
  } catch (error) {
    console.error('获取研究状态错误:', error);
    return NextResponse.json(
      { error: '获取研究状态失败' },
      { status: 500 }
    );
  }
});

export const POST = withAuth(async (request: NextRequest, auth) => {
  try {
    const body = await request.json();
    const { question, thread_id, model, action, feedback } = body;

    const normalizedAction = (action as string | undefined) ?? 'start';

    const allowedActions = new Set(['start', 'approve', 'feedback']);
    if (!allowedActions.has(normalizedAction)) {
      return NextResponse.json({ error: '无效的操作类型' }, { status: 400 });
    }

    if (normalizedAction === 'start' && !question) {
      return NextResponse.json({ error: '无效的问题格式' }, { status: 400 });
    }

    if (normalizedAction !== 'start' && !thread_id) {
      return NextResponse.json({ error: '缺少会话信息' }, { status: 400 });
    }

    if (normalizedAction === 'feedback' && !feedback) {
      return NextResponse.json({ error: '缺少修改反馈' }, { status: 400 });
    }

    const user = auth.user;
    if (!user) {
      return NextResponse.json({ error: '未授权' }, { status: 401 });
    }

    const { threadId, isNewSession } =
      normalizedAction === 'start'
        ? deepResearchService.getOrCreateThreadId({
          question: question ?? '',
          thread_id,
          model,
          userId: user.id,
          authenticatedClient: auth.client,
        })
        : { threadId: thread_id as string, isNewSession: false };

    if (!threadId) {
      return NextResponse.json({ error: '无效的会话信息' }, { status: 400 });
    }

    const encoder = new TextEncoder();
    const formatSse = (eventName: string, payload: unknown) => {
      return `event: ${eventName}\ndata: ${JSON.stringify(payload)}\n\n`;
    };
    const mapEventName = (type: string) => {
      switch (type) {
        case 'session':
          return 'session';
        case 'chunk':
          return 'message.delta';
        case 'tool_calls':
          return 'tool.calls';
        case 'tool_result':
          return 'tool.result';
        case 'tool_error':
          return 'tool.error';
        case 'end':
          return 'end';
        case 'error':
          return 'error';
        default:
          return 'message';
      }
    };

    console.log("%c Line:84 🍤 threadId", "color:#3f7cff", threadId);
    const stream = new ReadableStream({
      async start(controller) {
        try {
          for await (const data of deepResearchService.streamDeepResearchResponse(
            {
              question,
              action: normalizedAction as 'start' | 'approve' | 'feedback',
              feedback,
              thread_id: threadId,
              model,
              userId: user.id,
              authenticatedClient: auth.client,
            },
            threadId,
            isNewSession
          )) {
            const eventName = mapEventName(data.type ?? 'message');
            controller.enqueue(encoder.encode(formatSse(eventName, data)));
          }

          controller.close();
        } catch (error) {
          console.error('深度研究流式错误:', error);
          const errorData = {
            type: 'error',
            error: '服务器内部错误',
            message: '抱歉，处理你的请求时出现了问题。请稍后重试。',
          };
          controller.enqueue(encoder.encode(formatSse('error', errorData)));
          controller.close();
        }
      },
    });

    return new Response(stream, {
      headers: {
        'Content-Type': 'text/event-stream; charset=utf-8',
        'Cache-Control': 'no-cache',
        Connection: 'keep-alive',
      },
    });
  } catch (error) {
    console.error('深度研究 API 错误:', error);
    return NextResponse.json(
      {
        error: '服务器内部错误',
        response: '抱歉，处理你的请求时出现了问题。请稍后重试。',
      },
      { status: 500 }
    );
  }
});
