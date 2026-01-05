# 分层架构规范

## 依赖关系

```
┌─────────────────────────────────────┐
│         API Routes Layer            │  app/api/**/route.ts
│   接收请求 → 解析参数 → 调用 Service  │
├─────────────────────────────────────┤
│         Services Layer              │  app/services/*.service.ts
│   业务逻辑 → 数据验证 → 调用数据层    │
├─────────────────────────────────────┤
│      Data Access Layer              │  app/database/*.ts
│   数据库 CRUD → 外部 API 调用        │
└─────────────────────────────────────┘
```

**核心原则**：上层依赖下层，下层不依赖上层。

---

## 硬性规则

### 规则 1：禁止跨层访问

```typescript
// ❌ 错误：Route 直接调用 Database
import { createSession } from '@/app/database/sessions';

export const POST = async (request: NextRequest) => {
  await createSession(data);  // 违规
  return NextResponse.json({});
};

// ✅ 正确：Route → Service → Database
import { sessionService } from '@/app/services';

export const POST = withAuth(async (request: NextRequest, auth) => {
  const result = await sessionService.createSession(input, auth.user.id, auth.client);
  return NextResponse.json(result);
});
```

### 规则 2：Service 必须包含业务逻辑

```typescript
// ❌ 错误：简单转发
async createSession(input: any) {
  return await dbCreateSession(input);  // 缺少验证和转换
}

// ✅ 正确：包含验证和转换
async createSession(input: CreateSessionInput, userId: string, client?: SupabaseClient) {
  if (!input.name?.trim()) {
    throw new Error('会话名称不能为空');
  }
  const id = randomUUID();
  const name = input.name || `新会话-${id.slice(0, 8)}`;
  await dbCreateSession(id, name, userId, client);
  return { id };
}
```

### 规则 3：Database 只做数据操作

```typescript
// ❌ 错误：包含业务验证
export async function createSession(data: any) {
  if (!data.name?.trim()) {  // 验证应在 Service 层
    throw new Error('名称不能为空');
  }
  await db.insert(data);
}

// ✅ 正确：纯数据库操作
export async function createSession(
  id: string,
  name: string,
  userId: string,
  client?: SupabaseClient
): Promise<void> {
  const db = client || supabase;
  const { error } = await db.from('sessions').insert({ id, name, user_id: userId });
  if (error) throw new Error(`创建失败: ${error.message}`);
}
```

### 规则 4：认证客户端通过 Service 传递

```typescript
// Route 层
export const POST = withAuth(async (request: NextRequest, auth) => {
  const result = await chatService.getOrCreateThreadId(
    { message: '...', userId: auth.user.id },
    auth.client  // 传递认证客户端
  );
  return NextResponse.json(result);
});
```

### 规则 5：Service 使用单例导出

```typescript
export class ChatService {
  // ...
}

export const chatService = new ChatService();  // 单例
```

---

## 各层模板

### Route 层 (app/api/**/route.ts)

```typescript
import { NextRequest, NextResponse } from 'next/server';
import { withAuth } from '@/app/middleware/auth';
import { sessionService } from '@/app/services';

export const POST = withAuth(async (request: NextRequest, auth) => {
  try {
    const body = await request.json();
    const result = await sessionService.createSession(
      body,
      auth.user.id,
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

**职责**：接收请求 → 解析参数 → 调用 Service → 返回响应
**禁止**：直接调用数据库、包含业务逻辑、直接调用第三方 API

---

### Service 层 (app/services/*.service.ts)

```typescript
import type { CreateSessionInput, CreateSessionResult } from './types';

export class SessionService {
  /**
   * 创建新会话
   */
  async createSession(
    input: CreateSessionInput,
    userId: string,
    client?: SupabaseClient
  ): Promise<CreateSessionResult> {
    // 1. 参数验证
    if (!input.name?.trim()) {
      throw new Error('会话名称不能为空');
    }

    // 2. 业务逻辑
    const id = randomUUID();
    const name = input.name || `新会话-${id.slice(0, 8)}`;

    // 3. 调用数据层
    await dbCreateSession(id, name, userId, client);

    return { id };
  }
}

export const sessionService = new SessionService();
```

**职责**：业务逻辑、数据验证、数据转换、调用第三方服务
**禁止**：直接操作数据库、依赖 HTTP 上下文

---

### Database 层 (app/database/*.ts)

```typescript
import { supabase } from './supabase';

export type SessionRow = {
  id: string;
  name: string;
  user_id: string;
  created_at: string;
};

export async function createSession(
  id: string,
  name: string,
  userId: string,
  client?: SupabaseClient
): Promise<void> {
  const db = client || supabase;
  const { error } = await db
    .from('sessions')
    .insert({ id, name, user_id: userId });

  if (error) {
    throw new Error(`创建会话失败: ${error.message}`);
  }
}
```

**职责**：数据库 CRUD、外部 API 调用
**禁止**：业务验证、数据转换、调用 Service 层

---

## 类型定义规范

```typescript
// app/services/types/index.ts

// 输入类型
export interface CreateSessionInput {
  name?: string;
}

// 输出类型
export interface CreateSessionResult {
  id: string;
}

// 查询类型
export interface SessionQuery {
  userId?: string;
}

// 响应类型
export interface Session {
  id: string;
  name: string;
  createdAt: number;
  updatedAt: number;
}
```

---

## 检查清单

提交代码前确认：

- [ ] Route 只调用 Service，不直接调用 Database
- [ ] Service 包含数据验证和业务逻辑
- [ ] Database 只负责数据操作
- [ ] 认证客户端通过 Service 传递
- [ ] Service 使用单例导出
- [ ] 所有层级都有清晰的类型定义
