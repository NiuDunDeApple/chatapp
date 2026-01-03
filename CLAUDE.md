# CLAUDE.md

本文件为 Claude Code (claude.ai/code) 提供在此仓库中工作的指导。

## 常用命令

```bash
# 开发
pnpm dev              # 启动开发服务器（端口 3000）

# 构建与部署
pnpm build            # 构建生产版本
pnpm start            # 启动生产服务器
pnpm start:3001       # 在端口 3001 启动

# PM2（生产部署）
pnpm pm2:start        # 使用 PM2 启动
pnpm pm2:status       # 查看 PM2 状态
pnpm pm2:logs         # 查看 PM2 日志
pnpm pm2:stop         # 停止 PM2 进程

# 代码检查
pnpm lint             # 运行 ESLint
```

---

## 架构原则

本项目采用**严格的三层架构设计**，所有代码必须遵循以下原则。

### 分层架构总览

```
┌─────────────────────────────────────┐
│         API Routes Layer            │  路由层 (app/api/**/route.ts)
│   - 接收 HTTP 请求                   │
│   - 参数解析和验证                   │
│   - 调用 Service 层                  │
│   - 返回 HTTP 响应                   │
├─────────────────────────────────────┤
│         Services Layer              │  业务逻辑层 (app/services/*.service.ts)
│   - 业务逻辑处理                     │
│   - 数据验证和转换                   │
│   - 第三方服务调用                   │
│   - 调用数据访问层                   │
├─────────────────────────────────────┤
│      Data Access Layer              │  数据访问层 (app/database/*.ts)
│   - 数据库操作                       │
│   - 外部 API 调用                   │
│   - 数据持久化                       │
└─────────────────────────────────────┘
```

### 硬性规则（必须遵守）

#### 规则 1：禁止跨层访问

**❌ 错误**：路由层直接调用数据访问层
```typescript
// app/api/artifacts/route.ts
import { upsertArtifact } from '@/app/database/artifacts';

export const POST = withAuth(async (request: NextRequest, auth) => {
  const body = await request.json();
  await upsertArtifact(body, auth.client);  // ❌ 违规
  return NextResponse.json({ success: true });
});
```

**✅ 正确**：路由层调用 Service 层
```typescript
// app/api/artifacts/route.ts
import { artifactService } from '@/app/services/artifact.service';

export const POST = withAuth(async (request: NextRequest, auth) => {
  const body = await request.json();
  const result = await artifactService.createArtifact(
    { ...body, userId: auth.user.id },
    auth.client
  );
  return NextResponse.json(result);
});
```

#### 规则 2：Service 层必须包含业务逻辑

Service 层不能只是简单转发，必须包含数据验证、转换等业务逻辑。

```typescript
export class ExampleService {
  async createData(input: any, client?: SupabaseClient) {
    this.validateInput(input);           // ✅ 数据验证
    const data = this.transformToDbFormat(input);  // ✅ 数据转换
    return await dbCreateData(data, client);
  }
}
```

#### 规则 3：数据访问层只负责数据库操作

数据层不应包含业务验证或数据转换，只负责纯粹的数据库操作。

```typescript
export async function createData(data: DbData, client?: SupabaseClient) {
  const db = client || supabase;
  const { error } = await db.from('table').insert(data);
  if (error) throw new Error(`创建失败: ${error.message}`);
}
```

#### 规则 4：认证客户端通过 Service 层传递

需要使用认证后的 Supabase 客户端时，必须通过 Service 层传递，不能在路由层直接调用数据层。

---

## 各层职责

### 路由层 (app/api/**/route.ts)

**职责：**
- 接收 HTTP 请求（GET/POST/PUT/DELETE）
- 解析请求参数（`request.json()`, `searchParams`）
- 调用 Service 层处理业务逻辑
- 返回 HTTP 响应（`NextResponse.json()`, `new Response()`）
- 处理认证中间件（`withAuth`）

**禁止：**
- ❌ 直接调用数据库操作
- ❌ 包含业务逻辑判断
- ❌ 直接调用第三方 API

### Service 层 (app/services/*.service.ts)

**职责：**
- 业务逻辑处理
- 数据验证（`validateXxx()` 方法）
- 数据转换（`transformToDbFormat()`, `rowToResponse()`）
- 调用数据访问层
- 调用第三方服务（OpenAI, LangGraph 等）
- 使用单例模式导出（`export const xxxService = new XxxService()`）

**禁止：**
- ❌ 直接操作数据库连接
- ❌ 依赖 HTTP 上下文（`NextRequest`, `NextResponse`）
- ❌ 直接返回 HTTP 响应

### 数据访问层 (app/database/*.ts)

**职责：**
- 数据库 CRUD 操作
- 支持 `client?: SupabaseClient` 参数以支持认证场景
- 统一的错误处理
- 类型定义（`Row`, `Insert`, `Update`）

**禁止：**
- ❌ 业务逻辑验证
- ❌ 数据格式转换
- ❌ 调用 Service 层

---

## LangGraph Agent

核心 AI 引擎位于 `app/agent/chatbot.ts`：

- **MessagesAnnotation**：标准的 LangGraph 消息状态
- **chatbotNode**：调用 LLM，处理系统提示和可选工具
- **tools 节点**：通过 ToolNode 执行工具
- **SupabaseSaver**：检查点持久化

Workflow 结构：
```
START → chatbot → (条件判断: 有 tool_calls?)
                   ├─ 是 → tools → chatbot
                   └─ 否 → END
```

**Workflow 缓存**：编译后的应用按 `modelId-tools` 组合缓存（FIFO，最多 10 个）。

---

## 工具系统

支持三种工具类型，配置在 `app/agent/config/unified-tools.config.ts`：

1. **custom**：在 `app/agent/tools/` 中处理（calculator、weather、current_time）
2. **langchain**：动态导入（如 Tavily 搜索）
3. **mcp**：通过 `@langchain/mcp-adapters` 的 MCP 服务器（如 sequential-thinking）

---

## 认证流程

- 使用 Supabase Auth 进行用户管理
- `withAuth()` 中间件包裹受保护的路由
- Token 从 cookie 或 Authorization header 中提取
- 认证后的客户端传递给 services 以使用 RLS 策略

---

## 数据存储

- **sessions 表**：用户对话元数据（id、name、user_id、created_at）
- **LangGraph checkpoints**：通过 SupabaseSaver 存储在 Supabase Storage bucket `checkpoints` 中
- **artifacts**：Canvas artifacts 单独存储（见 `app/database/artifacts.ts`）

在 Supabase SQL Editor 中运行 `supabase-migrations.sql` 来设置表。

---

## 流式响应格式

```typescript
// 内容片段
{"type":"chunk","content":"你好"}

// 工具调用
{"type":"tool_calls","tool_calls":[...]}

// 工具结果
{"type":"tool_result","name":"calculator","data":{...}}

// 流结束
{"type":"end","status":"success","thread_id":"uuid"}
```

---

## 重要文件

- `app/page.tsx`：主聊天 UI，hooks 协调
- `app/hooks/useSendMessage.ts`：流式消息处理
- `app/services/chat.service.ts`：聊天业务逻辑，历史记录检索
- `app/agent/utils/models.ts`：模型提供商抽象（Gemini、阿里云/OpenAI 兼容）
- `app/middleware/auth.ts`：API 路由的认证包装器
- `next.config.ts`：`ignoreBuildErrors: true`，`reactStrictMode: false`

---

## 环境变量

`.env.local` 中必需：
```bash
# Supabase
NEXT_PUBLIC_SUPABASE_URL=...
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_DEFAULT_KEY=...
NEXT_PUBLIC_APP_URL=http://localhost:3000

# Google Gemini（主要）
GOOGLE_API_KEY=...

# 可选：阿里云（通义千问/DeepSeek）
OPENAI_API_KEY=sk-...
OPENAI_BASE_URL=https://dashscope.aliyuncs.com/compatible-mode/v1

# 可选：Tavily 搜索
TAVILY_API_KEY=...
```

---

## 代码审查检查清单

提交代码前确认：
- [ ] 路由层只调用 Service 层，不直接调用数据库
- [ ] Service 层包含数据验证和业务逻辑
- [ ] 数据访问层只负责数据库操作
- [ ] 认证客户端通过 Service 层传递
- [ ] Service 层使用单例模式导出
- [ ] 所有层级都有清晰的类型定义
- [ ] 错误处理统一且完整

**记住：分层架构的核心是"依赖单向、职责清晰"。上层依赖下层，下层不依赖上层。**
