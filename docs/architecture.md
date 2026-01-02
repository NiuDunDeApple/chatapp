# LangGraph Chat App - 架构与技术文档

[![Hits](https://hits.sh/github.com/loock-ai/langgraphjs-chat-app/doc-architecture.svg?view=today-total&label=%E9%98%85%E8%AF%BB)](https://hits.sh/github.com/loock-ai/langgraphjs-chat-app/doc-architecture)

> 生成时间: 2026-01-02
> 项目名称: langgraphjs-chat-app
> 版本: 3.0.0

---

# 第一部分：架构文档

> 面向架构师、产品经理、研发管理层

---

## 1. 目标与问题域

### 1.1 项目定位

LangGraph Chat App 是一个基于 LangGraph 状态图引擎的全栈 AI 聊天应用，旨在提供：

- **实时对话体验**：流式响应，实时打字效果
- **多会话管理**：支持创建、切换、命名、删除多个对话会话
- **持久化存储**：对话历史和会话状态基于 Supabase 持久化
- **可扩展工具系统**：支持自定义工具、LangChain 工具和 MCP 工具
- **多模型支持**：支持 Google Gemini 和阿里云（通义千问、DeepSeek）

### 1.2 核心价值

| 价值维度 | 描述 |
|---------|------|
| **开发效率** | 基于 LangGraph 快速构建可控的 AI 对话流程 |
| **用户体验** | 流式响应 + Markdown 渲染，接近 ChatGPT 体验 |
| **可维护性** | 模块化架构，Hooks + 组件分离，职责清晰 |
| **可扩展性** | 工具系统支持热插拔，易于添加新能力 |
| **云原生** | 基于 Supabase，支持 Serverless 部署 |

### 1.3 目标用户

- 需要快速搭建 AI 聊天应用的开发者
- 学习 LangGraph/LangChain 的技术研究者
- 需要定制化 AI 对话系统的企业团队

---

## 2. 架构视图

### 2.1 系统架构全景图

```mermaid
graph TB
    subgraph client["客户端层"]
        User[用户交互<br/>输入消息/查看历史]
        User -->|访问网页| Browser[浏览器<br/>Chrome/Safari/Firefox]
    end

    Browser -->|HTTPS| ChatPage
    Browser -->|HTTPS| SessionSidebar

    subgraph frontend["LangGraph Chat App - 前端层 React 19"]
        ChatPage[聊天界面<br/>app/page.tsx<br/>实时打字效果]
        SessionSidebar[会话侧边栏<br/>SessionSidebar.tsx<br/>会话管理]
        Hooks[自定义 Hooks<br/>useSendMessage<br/>useSessionManager]

        ChatPage -->|POST消息| ChatAPI
        ChatPage -->|GET历史| HistoryAPI
        SessionSidebar -->|管理会话| SessionAPI
    end

    subgraph api["API路由层 - Next.js API Routes"]
        ChatAPI[聊天API<br/>POST api/chat<br/>流式响应处理]
        HistoryAPI[历史API<br/>GET api/chat<br/>消息历史]
        SessionAPI[会话API<br/>api/chat/sessions<br/>CRUD操作]
        AuthAPI[认证API<br/>api/auth/*<br/>登录/注册/登出]
    end

    ChatAPI -->|调用| ChatService
    HistoryAPI -->|调用| ChatService
    SessionAPI -->|调用| SessionService
    AuthAPI -->|调用| AuthService

    subgraph services["Services 业务逻辑层"]
        ChatService[ChatService<br/>聊天业务逻辑]
        SessionService[SessionService<br/>会话管理逻辑]
        AuthService[AuthService<br/>认证业务逻辑]
    end

    subgraph langgraph["业务逻辑层 - LangGraph Core"]
        StateGraph[状态图引擎<br/>StateGraph<br/>MessagesAnnotation]
        ChatbotNode[聊天节点<br/>chatbotNode<br/>消息处理]
        ToolNode[工具节点<br/>ToolNode<br/>工具执行]

        StateGraph -->|执行节点| ChatbotNode
        StateGraph -->|保存状态| Checkpointer
    end

    ChatbotNode -->|调用工具| ToolNode
    ChatbotNode -->|API请求| ModelProviders
    ModelProviders -->|流式响应| ChatbotNode

    subgraph storage["数据存储 - Supabase"]
        SupabaseDB[(Supabase 数据库<br/>sessions 表)]
        Checkpointer[SupabaseSaver<br/>检查点保存器]
        Storage[Supabase Storage<br/>checkpoints bucket]
    end

    Checkpointer -->|读写| Storage
    ChatService --> SupabaseDB
    SessionService --> SupabaseDB
    AuthService --> SupabaseDB

    subgraph external["外部服务"]
        GoogleAI[Google Gemini API<br/>gemini-2.5-flash<br/>temperature: 0.7]
        Aliyun[阿里云 API<br/>通义千问/DeepSeek<br/>OpenAI 兼容]
    end

    subgraph tools["工具系统"]
        CustomTools[自定义工具<br/>calculator/weather<br/>current_time]
        LangChainTools[LangChain 工具<br/>Tavily Search]
        MCPTools[MCP 工具<br/>sequential-thinking]
    end

    ChatService -->|调用| StateGraph
    ToolNode --> CustomTools
    ToolNode --> LangChainTools
    ToolNode --> MCPTools

    ModelProviders --> GoogleAI
    ModelProviders --> Aliyun

    %% 客户端层样式
    style User fill:#90caf9,stroke:none,color:#000,rx:10,ry:10
    style Browser fill:#bbdefb,stroke:none,color:#000,rx:10,ry:10

    %% 前端层样式
    style ChatPage fill:#81d4fa,stroke:none,color:#000,rx:10,ry:10
    style SessionSidebar fill:#81d4fa,stroke:none,color:#000,rx:10,ry:10
    style Hooks fill:#b3e5fc,stroke:none,color:#000,rx:10,ry:10

    %% API层样式
    style ChatAPI fill:#ffcc80,stroke:none,color:#000,rx:10,ry:10
    style HistoryAPI fill:#ffcc80,stroke:none,color:#000,rx:10,ry:10
    style SessionAPI fill:#ffb74d,stroke:none,color:#000,rx:10,ry:10
    style AuthAPI fill:#ffa726,stroke:none,color:#000,rx:10,ry:10

    %% Services层样式
    style ChatService fill:#ce93d8,stroke:none,color:#000,rx:10,ry:10
    style SessionService fill:#ba68c8,stroke:none,color:#000,rx:10,ry:10
    style AuthService fill:#b39ddb,stroke:none,color:#000,rx:10,ry:10

    %% LangGraph层样式
    style StateGraph fill:#e1bee7,stroke:none,color:#000,rx:10,ry:10
    style ChatbotNode fill:#ba68c8,stroke:none,color:#000,rx:10,ry:10
    style ToolNode fill:#ab47bc,stroke:none,color:#000,rx:10,ry:10
    style Checkpointer fill:#9c27b0,stroke:none,color:#000,rx:10,ry:10

    %% 存储层样式
    style SupabaseDB fill:#a5d6a7,stroke:none,color:#000,rx:10,ry:10
    style Storage fill:#81c784,stroke:none,color:#000,rx:10,ry:10

    %% 外部服务样式
    style GoogleAI fill:#ef9a9a,stroke:none,color:#000,rx:10,ry:10
    style Aliyun fill:#ffab91,stroke:none,color:#000,rx:10,ry:10
    style CustomTools fill:#ffcc80,stroke:none,color:#000,rx:10,ry:10
    style LangChainTools fill:#ffe0b2,stroke:none,color:#000,rx:10,ry:10
    style MCPTools fill:#fff3e0,stroke:none,color:#000,rx:10,ry:10

    %% 容器样式
    style client fill:#e3f2fd,stroke:none,color:#000,rx:15,ry:15
    style frontend fill:#e1f5fe,stroke:none,color:#000,rx:15,ry:15
    style api fill:#fff8e1,stroke:none,color:#000,rx:15,ry:15
    style services fill:#f3e5f5,stroke:none,color:#000,rx:15,ry:15
    style langgraph fill:#e1bee7,stroke:none,color:#000,rx:15,ry:15
    style storage fill:#e8f5e9,stroke:none,color:#000,rx:15,ry:15
    style external fill:#ffebee,stroke:none,color:#000,rx:15,ry:15
    style tools fill:#fbe9e7,stroke:none,color:#000,rx:15,ry:15
```

### 2.2 分层架构

| 层级 | 职责 | 关键技术 |
|------|------|----------|
| **客户端层** | 用户交互入口 | 浏览器 |
| **前端层** | UI渲染、状态管理、用户交互 | React 19, Next.js 16, Tailwind CSS |
| **API路由层** | 请求处理、流式响应、会话管理 | Next.js API Routes |
| **Service层** | 业务逻辑封装、数据转换 | TypeScript |
| **业务逻辑层** | AI对话引擎、状态图执行 | LangGraph, LangChain |
| **数据访问层** | 会话CRUD、认证操作 | Supabase Client |
| **数据存储层** | 持久化存储 | Supabase (PostgreSQL) |
| **外部服务层** | LLM推理 | Google Gemini, 阿里云 |

### 2.3 模块边界

```mermaid
graph TB
    subgraph frontend["前端层"]
        PageLayer[页面层<br/>page.tsx]
        HooksLayer[Hooks层<br/>useSendMessage<br/>useSessionManager]
        ComponentLayer[组件层<br/>MessageList<br/>ChatInput]

        PageLayer <-->|状态传递| HooksLayer
        HooksLayer <-->|Props| ComponentLayer
    end

    subgraph api["API路由层"]
        ChatRoute[chat/route<br/>POST/GET<br/>流式响应]
        SessionRoute[sessions/route<br/>CRUD操作]
        AuthRoute[auth/*<br/>认证操作]
    end

    subgraph services["Service层"]
        ChatService[ChatService<br/>聊天业务逻辑]
        SessionService[SessionService<br/>会话管理逻辑]
        AuthService[AuthService<br/>认证业务逻辑]
    end

    subgraph logic["业务逻辑层"]
        StateGraph[StateGraph<br/>状态图引擎]
        ChatbotNode[ChatbotNode<br/>聊天节点]
        Tools[Tools<br/>工具系统]

        StateGraph --> ChatbotNode
        ChatbotNode --> Tools
    end

    subgraph data["数据层"]
        Checkpointer[SupabaseSaver<br/>检查点存储]
        SessionDB[sessions.ts<br/>会话管理]
        SupabaseDB[(Supabase 数据库<br/>PostgreSQL)]
        SupabaseStorage[Supabase Storage<br/>checkpoints bucket]

        Checkpointer --> SupabaseStorage
        SessionDB --> SupabaseDB
    end

    %% 层间连接
    HooksLayer -->|HTTP 流式| ChatRoute
    HooksLayer -->|HTTP| SessionRoute
    ChatRoute -->|函数调用| ChatService
    SessionRoute -->|函数调用| SessionService
    AuthRoute -->|函数调用| AuthService
    ChatService -->|函数调用| StateGraph
    StateGraph -->|持久化| Checkpointer

    %% 前端层样式
    style PageLayer fill:#81d4fa,stroke:none,color:#000,rx:10,ry:10
    style HooksLayer fill:#4fc3f7,stroke:none,color:#000,rx:10,ry:10
    style ComponentLayer fill:#b3e5fc,stroke:none,color:#000,rx:10,ry:10

    %% API层样式
    style ChatRoute fill:#ffcc80,stroke:none,color:#000,rx:10,ry:10
    style SessionRoute fill:#ffb74d,stroke:none,color:#000,rx:10,ry:10
    style AuthRoute fill:#ffa726,stroke:none,color:#000,rx:10,ry:10

    %% Service层样式
    style ChatService fill:#ce93d8,stroke:none,color:#000,rx:10,ry:10
    style SessionService fill:#ba68c8,stroke:none,color:#000,rx:10,ry:10
    style AuthService fill:#b39ddb,stroke:none,color:#000,rx:10,ry:10

    %% 业务逻辑层样式
    style StateGraph fill:#e1bee7,stroke:none,color:#000,rx:10,ry:10
    style ChatbotNode fill:#ba68c8,stroke:none,color:#000,rx:10,ry:10
    style Tools fill:#ab47bc,stroke:none,color:#000,rx:10,ry:10

    %% 数据层样式
    style Checkpointer fill:#a5d6a7,stroke:none,color:#000,rx:10,ry:10
    style SessionDB fill:#81c784,stroke:none,color:#000,rx:10,ry:10
    style SupabaseDB fill:#66bb6a,stroke:none,color:#000,rx:10,ry:10
    style SupabaseStorage fill:#4caf50,stroke:none,color:#000,rx:10,ry:10

    %% 容器样式
    style frontend fill:#e1f5fe,stroke:none,color:#000,rx:15,ry:15
    style api fill:#fff8e1,stroke:none,color:#000,rx:15,ry:15
    style services fill:#f3e5f5,stroke:none,color:#000,rx:15,ry:15
    style logic fill:#e1bee7,stroke:none,color:#000,rx:15,ry:15
    style data fill:#e8f5e9,stroke:none,color:#000,rx:15,ry:15
```

---

## 3. 关键设计决策

### 3.1 技术选型

| 决策 | 选择 | 理由 | 取舍 |
|------|------|------|------|
| **前端框架** | Next.js 16 + React 19 | 全栈一体化，API Routes 简化后端开发 | 学习曲线较高 |
| **AI框架** | LangGraph + LangChain | 状态图支持复杂对话流程，生态完善 | 相比直接调用API更重 |
| **数据库** | Supabase (PostgreSQL) | 云原生、支持 Serverless、内置认证 | 需要 Supabase 账号 |
| **检查点存储** | SupabaseSaver | 与 Supabase 深度集成，支持大 blob | 依赖第三方包 |
| **样式方案** | Tailwind CSS 4 | 原子化CSS，开发效率高 | CSS体积需按需裁剪 |
| **状态管理** | 自定义Hooks | 轻量级、职责清晰、易测试 | 复杂场景需配合Context |

### 3.2 架构模式

- **Hooks 分离模式**：业务逻辑封装在 Hooks 中，UI 组件保持纯净
- **流式响应模式**：通过 streamEvents 实现实时打字效果
- **检查点模式**：LangGraph 内置状态持久化，支持对话恢复
- **Service 层模式**：业务逻辑从路由层抽离，提高复用性

### 3.3 设计约束

- **Supabase 依赖**：当前架构依赖 Supabase，不支持其他数据库
- **单实例限制**：当前架构不支持水平扩展
- **工具静态配置**：工具系统在启动时加载，不支持运行时热更新

---

## 4. 数据流与控制流

### 4.1 消息发送流程

```mermaid
sequenceDiagram
    participant User as 用户
    participant ChatInput as ChatInput 组件
    participant Page as ChatPage
    participant SendHook as useSendMessage Hook
    participant API as /api/chat
    participant Service as ChatService
    participant Graph as LangGraph Agent
    participant Model as AI 模型
    participant MessageHook as useChatMessages Hook
    participant MessageList as MessageList 组件

    User->>ChatInput: 输入消息并点击发送
    ChatInput->>Page: onSend(message)
    Page->>SendHook: sendMessage(message)

    SendHook->>MessageHook: addUserMessage(message)
    MessageHook->>MessageList: 显示用户消息
    MessageList->>User: 展示消息气泡

    SendHook->>API: POST {message, thread_id}
    API->>Service: getOrCreateThreadId()
    Service->>Service: 检查是否新会话

    API->>Service: streamChatResponse()
    Service->>Graph: app.streamEvents()

    loop 流式生成
        Graph->>Model: 调用 LLM
        Model-->>Graph: 返回 chunk
        Graph-->>Service: 流式事件
        Service-->>API: yield 数据块
        API-->>SendHook: {type: "chunk", content}
        SendHook->>MessageHook: updateMessageContent(id, content)
        MessageHook->>MessageList: 更新 AI 消息
        MessageList->>User: 实时显示打字效果
    end

    Graph-->>Service: 完成
    Service-->>API: {type: "end"}
    API-->>SendHook: 流结束
    SendHook->>MessageHook: finishStreaming(id)
    MessageList->>User: 移除打字光标
```

### 4.2 会话切换流程

```mermaid
sequenceDiagram
    participant User as 用户
    participant Sidebar as SessionSidebar
    participant Page as ChatPage
    participant SessionHook as useSessionManager
    participant HistoryHook as useChatHistory
    participant API as /api/chat
    participant MessageHook as useChatMessages

    User->>Sidebar: 点击历史会话
    Sidebar->>Page: onSelect(sessionId)
    Page->>SessionHook: selectSession(sessionId)
    SessionHook->>HistoryHook: 触发 useEffect

    HistoryHook->>API: GET /api/chat?thread_id=xxx
    API-->>HistoryHook: 返回历史消息
    HistoryHook->>HistoryHook: 转换 LangGraph 格式
    HistoryHook->>MessageHook: loadMessages(historyMsgs)
    MessageHook->>User: 显示历史对话
```

---

## 5. 运行与部署

### 5.1 运行环境

| 环境 | 要求 |
|------|------|
| Node.js | >= 18.0.0 |
| pnpm | >= 8.0.0 |
| 操作系统 | macOS / Linux / Windows |

### 5.2 配置方式

环境变量配置文件：`.env.local`

```bash
# Supabase 配置（必需）
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_DEFAULT_KEY=your-anon-key
NEXT_PUBLIC_APP_URL=http://localhost:3000

# Google Gemini 配置（必需）
GOOGLE_API_KEY=your-google-api-key

# 阿里云配置（可选，用于通义千问和 DeepSeek）
OPENAI_API_KEY=sk-your-aliyun-api-key
OPENAI_BASE_URL=https://dashscope.aliyuncs.com/compatible-mode/v1

# Tavily 搜索（可选）
TAVILY_API_KEY=your-tavily-api-key
```

### 5.3 部署方式

| 方式 | 命令 | 说明 |
|------|------|------|
| **开发** | `pnpm dev` | 本地开发，端口 3000 |
| **构建** | `pnpm build` | 构建生产版本 |
| **Vercel** | `vercel --prod` | 推荐，零配置部署 |

### 5.4 Supabase 配置

1. **创建项目**：在 Supabase 控制台创建新项目
2. **创建表**：执行 `supabase-migrations.sql`
3. **创建 Storage**：创建 `checkpoints` bucket
4. **配置环境变量**：复制 URL 和 anon key

---

## 6. 性能与弹性

### 6.1 性能关注点

| 维度 | 当前状态 | 优化方向 |
|------|----------|----------|
| **响应延迟** | 流式响应，首 token < 1s | 可接受 |
| **并发处理** | 支持 Serverless，无状态 | 良好 |
| **内存占用** | Vercel 限制 1G | 足够 |

### 6.2 扩展点

- **工具系统**：通过 `unifiedToolsConfig` 动态添加工具
- **LLM 提供商**：可替换为任何 OpenAI 兼容 API
- **存储后端**：基于 Supabase，易于迁移

### 6.3 缓存策略

- **Workflow 缓存**：已编译的 workflow 按 model+tools 组合缓存
- **FIFO 清理**：缓存超过 10 个时删除最旧的

---

## 7. 安全与合规

### 7.1 已实现的安全措施

| 措施 | 描述 |
|------|------|
| **Supabase Auth** | 内置用户认证和授权 |
| **环境变量隔离** | API Key 存储在 `.env` 文件中 |
| **类型检查** | TypeScript 严格模式 |
| **参数验证** | Zod schema 验证工具参数 |
| **错误处理** | API 层统一错误响应格式 |

### 7.2 待改进项

| 风险点 | 建议 |
|--------|------|
| **无速率限制** | 添加 API 速率限制 |
| **计算器工具注入风险** | 使用安全的表达式解析库替代 `eval` |

---

## 8. 可靠性

### 8.1 容错机制

| 场景 | 处理方式 |
|------|----------|
| **API 调用失败** | 前端显示错误消息，不影响其他功能 |
| **流式响应中断** | 消息标记为未完成状态 |
| **数据库连接失败** | 返回 500 错误，记录日志 |

---

# 第二部分：技术文档

> 面向开发者

---

## 9. 目录结构

```
langgraphjs-chat-app/
├── app/
│   ├── page.tsx                          # 主页面 (240行)
│   ├── layout.tsx                        # 应用布局
│   ├── globals.css                       # 全局样式
│   │
│   ├── hooks/                            # 自定义 Hooks (业务逻辑层)
│   │   ├── useChatMessages.ts           # 消息状态管理
│   │   ├── useSessionManager.ts         # 会话管理
│   │   ├── useChatHistory.ts            # 历史加载
│   │   └── useSendMessage.ts            # 消息发送
│   │
│   ├── components/                       # UI 组件层
│   │   ├── ChatHeader.tsx               # 头部导航
│   │   ├── MessageList.tsx              # 消息列表
│   │   ├── MessageBubble.tsx            # 消息气泡
│   │   ├── ChatInput.tsx                # 输入框
│   │   ├── SessionSidebar.tsx           # 会话侧边栏
│   │   ├── ModelSelector.tsx            # 模型选择器
│   │   ├── ToolSelector.tsx             # 工具选择器
│   │   ├── MarkdownRenderer.tsx         # Markdown渲染
│   │   ├── ToolCallDisplay.tsx          # 工具调用显示
│   │   ├── AuthForm.tsx                 # 登录/注册表单
│   │   └── ProtectedRoute.tsx           # 路由保护
│   │
│   ├── contexts/
│   │   └── AuthContext.tsx              # 认证状态管理
│   │
│   ├── api/                              # API Routes
│   │   ├── chat/
│   │   │   ├── route.ts                 # 聊天接口 (流式)
│   │   │   └── sessions/
│   │   │       └── route.ts             # 会话 CRUD
│   │   └── auth/                         # 认证接口
│   │       ├── session/route.ts         # 获取会话
│   │       ├── signin/route.ts          # 登录
│   │       ├── signup/route.ts          # 注册
│   │       └── signout/route.ts         # 登出
│   │
│   ├── agent/                            # LangGraph Agent
│   │   ├── chatbot.ts                   # 状态图引擎
│   │   ├── tools/                       # 工具实现
│   │   │   ├── calculator.tool.ts
│   │   │   ├── weather.tool.ts
│   │   │   └── current-time.tool.ts
│   │   ├── utils/
│   │   │   ├── models.ts                # 模型创建
│   │   │   └── tools.ts                 # 工具初始化
│   │   ├── config/
│   │   │   └── unified-tools.config.ts  # 工具配置
│   │   ├── types/
│   │   │   └── tool.types.ts            # 工具类型
│   │   └── index.ts                     # 导出
│   │
│   ├── services/                         # Service 层
│   │   ├── chat.service.ts              # 聊天服务
│   │   ├── session.service.ts           # 会话服务
│   │   ├── auth.service.ts              # 认证服务
│   │   └── types/index.ts               # 类型定义
│   │
│   ├── database/                         # 数据访问层
│   │   ├── supabase.ts                  # Supabase 客户端
│   │   ├── sessions.ts                  # 会话 CRUD
│   │   └── auth.ts                      # 认证操作
│   │
│   ├── middleware/
│   │   └── auth.ts                      # 认证中间件
│   │
│   └── utils/                            # 工具函数
│       ├── loadEnv.ts                   # 环境变量加载
│       ├── threadId.ts                  # 会话ID管理
│       └── api.ts                       # API 请求工具
│
├── docs/                                 # 文档
├── public/                               # 静态资源
├── supabase-migrations.sql               # 数据库迁移
├── package.json                          # 依赖配置
├── pnpm-lock.yaml                       # 依赖锁定
├── tsconfig.json                        # TypeScript 配置
├── next.config.ts                       # Next.js 配置
├── tailwind.config.ts                   # Tailwind 配置
└── README.md                             # 项目说明
```

---

## 10. 技术栈与依赖

### 10.1 核心依赖

| 类别 | 技术 | 版本 | 用途 |
|------|------|------|------|
| **前端框架** | Next.js | 16.1.1 | React 全栈框架 |
| **UI 库** | React | 19.2.0 | UI 组件库 |
| **类型检查** | TypeScript | 5.9.3 | 静态类型 |
| **样式** | Tailwind CSS | 4.1.17 | 原子化 CSS |
| **图标** | Lucide React | 0.468.0 | 图标库 |

### 10.2 AI 框架

| 技术 | 版本 | 用途 |
|------|------|------|
| @langchain/langgraph | 1.0.2 | 状态图引擎 |
| @langchain/core | 1.1.5 | LangChain 核心 |
| @langchain/google-genai | 2.1.3 | Google Gemini 集成 |
| @langchain/openai | 1.1.2 | OpenAI 兼容 API |
| @langchain/tavily | 1.2.0 | Tavily 搜索工具 |
| @langchain/mcp-adapters | 1.0.0 | MCP 适配器 |

### 10.3 数据与渲染

| 技术 | 版本 | 用途 |
|------|------|------|
| @supabase/supabase-js | 2.89.0 | Supabase 客户端 |
| @skroyc/langgraph-supabase-checkpointer | 2.2.0 | 状态持久化 |
| react-markdown | 10.1.0 | Markdown 渲染 |
| remark-gfm | 4.0.1 | GFM 支持 |
| rehype-highlight | 7.0.2 | 代码高亮 |

---

## 11. 配置与环境

### 11.1 环境变量

在 `.env.local` 创建配置文件：

```bash
# Supabase（必需）
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_DEFAULT_KEY=your-anon-key
NEXT_PUBLIC_APP_URL=http://localhost:3000

# Google Gemini（必需）
GOOGLE_API_KEY=your-google-api-key

# 阿里云（可选，通义千问/DeepSeek）
OPENAI_API_KEY=sk-your-aliyun-api-key
OPENAI_BASE_URL=https://dashscope.aliyuncs.com/compatible-mode/v1

# Tavily 搜索（可选）
TAVILY_API_KEY=your-tavily-api-key
```

### 11.2 环境切换

| 环境 | 配置方式 |
|------|----------|
| 开发 | `.env.local` |
| 生产 | Vercel 环境变量 |

---

## 12. 启动与运行

### 12.1 本地开发

```bash
# 1. 安装依赖
pnpm install

# 2. 配置环境变量
cp .env.example .env.local
# 编辑 .env.local 填入配置

# 3. 启动开发服务器
pnpm dev

# 访问 http://localhost:3000
```

### 12.2 常见问题

| 问题 | 解决方案 |
|------|----------|
| `NEXT_PUBLIC_SUPABASE_URL not found` | 检查 `.env.local` 文件配置 |
| `Supabase connection failed` | 确认 Supabase 项目已启动 |
| 端口被占用 | `lsof -i :3000` 查看占用进程 |

---

## 13. 模块与接口说明

### 13.1 API 路由表

| 方法 | 路径 | 请求体 | 响应 | 说明 |
|------|------|--------|------|------|
| POST | `/api/chat` | `{message, thread_id?, tools?, model?}` | 流式 JSON | 发送消息 |
| GET | `/api/chat?thread_id=xxx` | - | `{history: [...]}` | 获取历史 |
| GET | `/api/chat/sessions` | - | `[{id, name, created_at}]` | 会话列表 |
| POST | `/api/chat/sessions` | `{id, name}` | `{id, name}` | 创建会话 |
| PATCH | `/api/chat/sessions` | `{id, name}` | `{success: true}` | 更新名称 |
| DELETE | `/api/chat/sessions` | `{id}` | `{success: true}` | 删除会话 |
| POST | `/api/auth/signin` | `{email, password}` | `{user, session}` | 登录 |
| POST | `/api/auth/signup` | `{email, password, name}` | `{user, session?}` | 注册 |
| POST | `/api/auth/signout` | - | `{message}` | 登出 |
| GET | `/api/auth/session` | - | `{user}` | 获取会话 |

### 13.2 流式响应格式

```json
// 内容片段
{"type":"chunk","content":"你好"}

// 工具调用
{"type":"tool_calls","tool_calls":[...]}

// 工具结果
{"type":"tool_result","name":"calculator","data":{...}}

// 流结束
{"type":"end","status":"success","thread_id":"uuid"}

// 错误
{"type":"error","message":"错误信息"}
```

### 13.3 核心 Hooks

| Hook | 职责 | 返回值 |
|------|------|--------|
| `useChatMessages` | 消息状态管理 | `{messages, addUserMessage, ...}` |
| `useSessionManager` | 会话管理 | `{sessionId, sessions, ...}` |
| `useChatHistory` | 历史加载 | `{isLoading, error}` |
| `useSendMessage` | 消息发送 | `{sendMessage, isLoading}` |

---

## 14. 数据与存储

### 14.1 数据库表结构

**sessions 表**：

```sql
CREATE TABLE sessions (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  user_id TEXT NOT NULL,
  created_at TIMESTAMP DEFAULT NOW()
);

CREATE INDEX idx_sessions_user_id ON sessions(user_id);
CREATE INDEX idx_sessions_created_at ON sessions(created_at DESC);
```

**LangGraph checkpoints 表**（自动创建）：
- 存储消息历史
- 保存对话状态
- 支持会话恢复

**checkpoints Storage bucket**（需手动创建）：
- 存储大型 blob 数据

### 14.2 数据模型

```typescript
// 消息接口
interface Message {
  id: string
  content: string | Array<any>
  role: 'user' | 'assistant'
  isStreaming?: boolean
  tool_calls?: ToolCall[]
}

// 会话接口
interface Session {
  id: string
  name: string
  created_at: string
  user_id: string
}
```

---

## 15. 工具系统

### 15.1 工具类型

| 类型 | 描述 | 示例 |
|------|------|------|
| **custom** | 自定义工具 | calculator, weather, current_time |
| **langchain** | LangChain 预构建工具 | Tavily Search |
| **mcp** | MCP 工具 | sequential-thinking |

### 15.2 添加新工具

```typescript
// app/agent/config/unified-tools.config.ts
{
  id: 'my_tool',
  name: '我的工具',
  description: '工具描述',
  icon: '🛠️',
  enabled: true,
  type: 'custom',
  schema: z.object({
    param: z.string().describe('参数描述')
  }),
  handler: async ({ param }) => {
    return `处理结果: ${param}`
  }
}
```

---

## 16. 样式系统

### 16.1 全局样式

- Tailwind CSS 4 原子化类
- 自定义滚动条
- 动画效果 `fadeIn`, `typing-cursor`
- Markdown 样式 `.markdown-body`

### 16.2 主题配色

```css
/* 表格样式 */
.markdown-body table {
  border: 1px solid rgba(255, 255, 255, 0.2);
  border-radius: 8px;
}

/* 表头 */
.markdown-body th {
  background-color: rgba(168, 85, 247, 0.2);
}
```

---

## 17. 代码改进成果

### 17.1 架构演进

| 版本 | 主要变化 |
|------|----------|
| v1.0 | 单文件实现，所有逻辑在 page.tsx |
| v2.0 | Hooks + 组件分离，SQLite 存储 |
| v3.0 | Service 层抽离，Supabase 存储，多模型支持 |

### 17.2 当前架构优势

- **关注点分离**：UI 组件只负责渲染，Hooks 封装业务逻辑
- **Service 层**：业务逻辑可复用，易于测试
- **云原生**：基于 Supabase，支持 Serverless
- **类型安全**：完整的 TypeScript 类型定义

---

## 18. 未来优化方向

### 18.1 功能增强

- [ ] 支持语音输入
- [ ] 会话导出/导入
- [ ] 消息搜索
- [ ] 多语言支持

### 18.2 技术升级

- [ ] 实现消息虚拟滚动
- [ ] 添加单元测试和 E2E 测试
- [ ] 性能监控与告警

### 18.3 安全加固

- [ ] 实现 API 速率限制
- [ ] 替换不安全的表达式计算

---

# 附录：信息清单

| 项目 | 状态 |
|------|------|
| 单元测试 | 待添加 |
| 性能基准 | 待添加 |
| 监控告警 | 待添加 |

---

**文档版本**: 3.0.0
**最后更新**: 2026-01-02
**维护者**: Claude Code Assistant
