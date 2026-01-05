# API 路由开发规范

## 基本结构

```
app/api/
├── chat/
│   ├── route.ts           # POST/GET 聊天接口
│   └── sessions/
│       └── route.ts       # 会话 CRUD
└── auth/
    ├── session/route.ts   # 获取会话
    ├── signin/route.ts    # 登录
    └── signout/route.ts   # 登出
```

---

## 路由模板

### 需要认证的路由

```typescript
import { NextRequest, NextResponse } from 'next/server';
import { withAuth } from '@/app/middleware/auth';
import { chatService } from '@/app/services';

export const POST = withAuth(async (request: NextRequest, auth) => {
  try {
    // 1. 解析请求参数
    const body = await request.json();

    // 2. 调用 Service 层（传递 userId 和 auth.client）
    const result = await chatService.doSomething(
      { ...body, userId: auth.user.id },
      auth.client
    );

    // 3. 返回响应
    return NextResponse.json(result);
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : '请求失败' },
      { status: 500 }
    );
  }
});
```

### 公开路由（无需认证）

```typescript
import { NextRequest, NextResponse } from 'next/server';
import { authService } from '@/app/services';

export const POST = async (request: NextRequest) => {
  try {
    const body = await request.json();
    const result = await authService.publicMethod(body);
    return NextResponse.json(result);
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : '请求失败' },
      { status: 500 }
    );
  }
};
```

### GET 请求（查询参数）

```typescript
export const GET = withAuth(async (request: NextRequest, auth) => {
  try {
    // 解析查询参数
    const { searchParams } = new URL(request.url);
    const threadId = searchParams.get('thread_id');

    if (!threadId) {
      return NextResponse.json(
        { error: '缺少 thread_id 参数' },
        { status: 400 }
      );
    }

    const result = await chatService.getHistory(
      { threadId, userId: auth.user.id },
      auth.client
    );

    return NextResponse.json(result);
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : '请求失败' },
      { status: 500 }
    );
  }
});
```

---

## 常用 HTTP 方法

| 方法 | 用途 | 示例 |
|------|------|------|
| GET | 获取资源 | 获取会话列表 |
| POST | 创建资源 | 创建新会话 |
| PUT | 完整更新 | 更新会话（全部字段） |
| PATCH | 部分更新 | 更新会话名称 |
| DELETE | 删除资源 | 删除会话 |

---

## 响应格式

### 成功响应

```typescript
// 单个对象
NextResponse.json({ id: '123', name: '会话名称' });

// 列表
NextResponse.json({ sessions: [...], total: 10 });

// 操作结果
NextResponse.json({ success: true });
```

### 错误响应

```typescript
// 客户端错误 (4xx)
NextResponse.json(
  { error: '缺少必需参数' },
  { status: 400 }
);

NextResponse.json(
  { error: '资源不存在' },
  { status: 404 }
);

// 服务端错误 (5xx)
NextResponse.json(
  { error: '服务器内部错误' },
  { status: 500 }
);
```

### 流式响应

```typescript
export const POST = withAuth(async (request: NextRequest, auth) => {
  const body = await request.json();

  const encoder = new TextEncoder();
  const stream = new ReadableStream({
    async start(controller) {
      try {
        for await (const data of chatService.streamResponse(body, auth.client)) {
          controller.enqueue(
            encoder.encode(`data: ${JSON.stringify(data)}\n\n`)
          );
        }
      } catch (error) {
        controller.error(error);
      } finally {
        controller.close();
      }
    },
  });

  return new Response(stream, {
    headers: { 'Content-Type': 'text/event-stream' },
  });
});
```

---

## 检查清单

- [ ] 使用 `withAuth` 包裹需要认证的路由
- [ ] 只调用 Service 层，不直接调用数据库
- [ ] 传递 `auth.user.id` 和 `auth.client` 给 Service
- [ ] 统一错误处理格式
- [ ] 使用正确的 HTTP 方法
- [ ] 添加适当的 HTTP 状态码
