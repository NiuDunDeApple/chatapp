# 认证开发规范

## 认证流程

```
客户端
  ↓ (请求带 token)
withAuth 中间件
  ↓ (验证 token)
authenticateRequest
  ↓ (返回 AuthResult)
路由处理器
  ↓ (传递 auth.client)
Service 层
  ↓ (使用 auth.client 访问数据库)
Database (RLS 策略生效)
```

---

## withAuth 中间件

### 使用方式

```typescript
import { NextRequest, NextResponse } from 'next/server';
import { withAuth } from '@/app/middleware/auth';
import { sessionService } from '@/app/services';

// 包裹路由处理器
export const POST = withAuth(async (request: NextRequest, auth) => {
  // auth.user - 用户信息
  // auth.token - 认证 token
  // auth.client - 认证后的 Supabase 客户端

  const result = await sessionService.createSession(
    input,
    auth.user.id,  // 传递用户 ID
    auth.client    // 传递认证客户端
  );

  return NextResponse.json(result);
});
```

### AuthResult 接口

```typescript
interface AuthResult {
  user: AuthUser | null;    // 用户信息
  token: string | null;     // 认证 token
  client: any | null;       // 认证后的 Supabase 客户端
  error?: string;           // 错误信息
}

interface AuthUser {
  id: string;
  email: string;
  [key: string]: any;
}
```

---

## Token 获取

### 客户端发送 Token

```typescript
// 方式 1：通过 Cookie（推荐）
// 登录后自动设置，无需手动处理

// 方式 2：通过 Authorization Header
const response = await fetch('/api/chat', {
  method: 'POST',
  headers: {
    'Authorization': `Bearer ${token}`,
    'Content-Type': 'application/json'
  },
  body: JSON.stringify({ message: '你好' })
});
```

### 服务端读取 Token

中间件自动处理，优先级：
1. Cookie (`sb-access-token`)
2. Authorization Header (`Bearer <token>`)

---

## Service 层使用认证

### 传递 auth.client

```typescript
// Service 层方法签名
async createSession(
  input: CreateSessionInput,
  userId: string,       // 从 auth.user.id 获取
  client?: SupabaseClient  // 从 auth.client 获取
): Promise<CreateSessionResult> {
  // 使用 client 调用数据层
  await dbCreateSession(id, name, userId, client);
  return { id };
}
```

### Database 层支持认证

```typescript
// 数据访问层必须支持 client 参数
export async function createSession(
  id: string,
  name: string,
  userId: string,
  client?: SupabaseClient  // 支持认证客户端
): Promise<void> {
  const db = client || supabase;  // 优先使用认证客户端
  const { error } = await db.from('sessions').insert({ id, name, user_id: userId });
  if (error) throw new Error(`创建失败: ${error.message}`);
}
```

---

## RLS 策略

当使用 `auth.client` 访问数据库时，Supabase RLS 策略自动生效：

```sql
-- 示例 RLS 策略
CREATE POLICY "用户只能访问自己的会话"
ON sessions
FOR ALL
USING (auth.uid() = user_id);
```

**关键点**：必须通过 Service 层传递 `auth.client`，RLS 才能正确工作。

---

## 认证相关 API

### 登录

```typescript
// app/api/auth/signin/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { authService } from '@/app/services';

export const POST = async (request: NextRequest) => {
  const { email, password } = await request.json();
  const result = await authService.signIn(email, password);

  if (result.error) {
    return NextResponse.json({ error: result.error }, { status: 401 });
  }

  // 设置 Cookie
  const response = NextResponse.json({ user: result.user, message: '登录成功' });
  response.cookies.set('sb-access-token', result.token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    maxAge: 60 * 60 * 24 * 7  // 7 天
  });

  return response;
};
```

### 注册

```typescript
// app/api/auth/signup/route.ts
export const POST = async (request: NextRequest) => {
  const { email, password, name } = await request.json();
  const result = await authService.signUp(email, password, name);

  if (result.error) {
    return NextResponse.json({ error: result.error }, { status: 400 });
  }

  return NextResponse.json({
    message: '注册成功',
    user: result.user,
    requiresConfirmation: result.requiresConfirmation
  });
};
```

### 登出

```typescript
// app/api/auth/signout/route.ts
export const POST = async (request: NextRequest) => {
  const response = NextResponse.json({ message: '登出成功' });
  response.cookies.delete('sb-access-token');
  return response;
};
```

### 获取当前会话

```typescript
// app/api/auth/session/route.ts
import { withAuth } from '@/app/middleware/auth';

export const GET = withAuth(async (request: NextRequest, auth) => {
  return NextResponse.json({ user: auth.user });
});
```

---

## 检查清单

- [ ] 需要认证的路由使用 `withAuth` 包裹
- [ ] 传递 `auth.user.id` 给 Service 层
- [ ] 传递 `auth.client` 给 Service 层
- [ ] Database 层支持 `client?: SupabaseClient` 参数
- [ ] 使用 `auth.client` 确保 RLS 策略生效
- [ ] 登录成功后设置 HttpOnly Cookie
