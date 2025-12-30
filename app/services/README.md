# Services 层架构说明

## 概述

本项目采用分层架构设计，将业务逻辑从路由层分离到 Services 层，实现职责分离和代码复用。

## 架构层次

```
┌─────────────────────────────────────┐
│         API Routes Layer            │  只负责路由处理
│   (app/api/**/route.ts)             │  - 接收请求
│                                     │  - 参数验证
│                                     │  - 调用 Service
│                                     │  - 返回响应
├─────────────────────────────────────┤
│         Services Layer              │  负责业务逻辑
│   (app/services/*.service.ts)       │  - 业务逻辑处理
│                                     │  - 数据转换
│                                     │  - 第三方服务调用
├─────────────────────────────────────┤
│      Data Access Layer              │  数据访问
│   (app/agent/db.ts, etc.)           │  - 数据库操作
│                                     │  - 外部 API 调用
└─────────────────────────────────────┘
```

## Services 目录结构

```
app/services/
├── index.ts                  # 统一导出入口
├── types/
│   └── index.ts             # 通用类型定义
├── upload/                   # 文件上传服务模块
│   ├── index.ts             # 统一上传服务入口
│   ├── types.ts             # 上传相关类型定义
│   ├── gcs.service.ts       # Google Cloud Storage 服务
│   ├── gemini.service.ts    # Gemini Files API 服务
│   └── aliyun-oss.service.ts # 阿里云 OSS 服务
├── chat.service.ts          # 聊天服务
├── session.service.ts       # 会话管理服务
└── README.md                # 本文档
```

## 服务说明

### 1. UnifiedUploadService (upload/)

**职责**: 统一的文件上传服务，支持多种上传方式

**支持的上传提供商**:

- **GCS**: Google Cloud Storage（默认）
- **Gemini**: Gemini Files API（适用于大文件 > 20MB）
- **Aliyun**: 阿里云 OSS

**主要方法**:

- `upload(input)`: 统一上传接口，根据 provider 选择上传方式
- `getAvailableProviders()`: 获取所有可用的上传提供商
- `isProviderAvailable(provider)`: 检查提供商是否可用

**使用示例**:

```typescript
import { unifiedUploadService, UploadProvider } from '@/app/services/upload';

// 使用 GCS 上传（默认）
const result1 = await unifiedUploadService.upload({
  file,
  provider: UploadProvider.GCS,
});

// 使用 Gemini Files API 上传
const result2 = await unifiedUploadService.upload({
  file,
  provider: UploadProvider.GEMINI,
  options: {
    displayName: '我的视频.mp4',
  },
});

// 使用阿里云 OSS 上传
const result3 = await unifiedUploadService.upload({
  file,
  provider: UploadProvider.ALIYUN_OSS,
  options: {
    objectName: 'uploads/myfile.jpg',
    storageClass: 'Standard',
    acl: 'private',
  },
});

// 获取可用的提供商
const providers = unifiedUploadService.getAvailableProviders();
```

**API 端点**:

```bash
# 上传文件（通过 provider 参数指定上传方式）
POST /api/upload
Content-Type: multipart/form-data

# 参数：
# - file: 文件（必填）
# - provider: gcs | gemini | aliyun（可选，默认: gcs）
# - displayName: Gemini 专用选项
# - objectName: 阿里云 OSS 专用选项
# - storageClass: 阿里云 OSS 专用选项
# - acl: 阿里云 OSS 专用选项

# 获取可用的上传提供商
GET /api/upload
```

**Gemini Files API 进阶用法**:

如果需要直接使用 Gemini Files API 的高级功能，可以直接导入服务：

```typescript
import { geminiFileService } from '@/app/services/upload';

// 1. 列出所有文件（迭代器方式，符合官方文档）
for await (const file of geminiFileService.listFilesIterator()) {
  console.log(file.name, file.displayName);
}

// 2. 列出文件（数组方式）
const { files, nextPageToken } = await geminiFileService.listFiles({
  pageSize: 10,
  pageToken: 'xxx',
});

// 3. 获取单个文件信息
const fileInfo = await geminiFileService.getFile({
  name: 'files/abc123',
});

// 4. 删除单个文件
await geminiFileService.deleteFile({
  name: 'files/abc123',
});

// 5. 批量删除文件
await geminiFileService.deleteFiles(['files/abc123', 'files/def456']);
```

### 2. ChatService (chat.service.ts)

**职责**: 处理聊天相关的业务逻辑

**主要方法**:

- `parseUserMessage(message)`: 解析用户消息
- `extractSessionName(message)`: 提取会话名称
- `getOrCreateThreadId(input)`: 获取或创建会话 ID
- `streamChatResponse(input, threadId, isNewSession)`: 创建流式聊天响应
- `getChatHistory(query)`: 获取聊天历史

**使用示例**:

```typescript
import { chatService } from '@/app/services';

const { threadId, isNewSession } = chatService.getOrCreateThreadId({
  message,
  thread_id,
  tools,
  model,
});

for await (const data of chatService.streamChatResponse(
  { message, thread_id, tools, model },
  threadId,
  isNewSession
)) {
  // 处理流式数据
}
```

### 3. SessionService (session.service.ts)

**职责**: 处理会话管理相关的业务逻辑

**主要方法**:

- `getAllSessions()`: 获取所有会话列表
- `createSession(input)`: 创建新会话
- `deleteSession(input)`: 删除会话
- `updateSessionName(input)`: 更新会话名称

**使用示例**:

```typescript
import { sessionService } from '@/app/services';

const sessions = sessionService.getAllSessions();
const { id } = sessionService.createSession({ name: '新会话' });
sessionService.updateSessionName({ id, name: '更新的名称' });
sessionService.deleteSession({ id });
```

## 设计原则

### 1. 单一职责原则 (SRP)

- **Route 层**: 只负责 HTTP 请求/响应处理
- **Service 层**: 只负责业务逻辑处理
- **Data 层**: 只负责数据访问

### 2. 依赖倒置原则 (DIP)

- Route 层依赖 Service 层的抽象接口
- Service 层通过类型定义规范输入输出

### 3. 开闭原则 (OCP)

- 通过 Service 类可以方便地扩展新功能
- 不需要修改现有的 Route 代码

### 4. 单例模式

- 所有 Service 都导出单例实例
- 避免重复初始化和资源浪费

## 迁移前后对比

### 迁移前 (route.ts)

```typescript
export async function POST(request: NextRequest) {
  // ❌ 路由层包含大量业务逻辑
  const formData = await request.formData();
  const file = formData.get('file');

  // 验证、处理、上传等所有逻辑都在这里
  const timestamp = Date.now();
  const safeName = fileName.replace(/[^a-zA-Z0-9.-]/g, '_');
  const gcsFileName = `uploads/${timestamp}-${safeName}`;
  // ... 更多业务逻辑

  return NextResponse.json(result);
}
```

### 迁移后 (route.ts + service.ts)

```typescript
// ✅ 路由层只负责请求响应
export async function POST(request: NextRequest) {
  const formData = await request.formData();
  const file = formData.get('file');

  if (!file) {
    return NextResponse.json({ error: '未找到文件' }, { status: 400 });
  }

  // 调用 Service 处理业务逻辑
  const result = await uploadService.uploadFile({ file });
  return NextResponse.json(result);
}
```

## 优势

1. **代码复用**: 业务逻辑可以在不同的 Route 中复用
2. **易于测试**: Service 层可以独立测试，不依赖 HTTP 上下文
3. **职责清晰**: 每一层只关注自己的职责
4. **易于维护**: 修改业务逻辑不会影响路由处理
5. **可扩展性**: 新增功能只需扩展 Service 类

## 类型安全

所有 Service 的输入输出都有明确的类型定义（见 [types/index.ts](types/index.ts)），确保类型安全和良好的开发体验。

```typescript
interface UploadFileInput {
  file: File;
}

interface UploadFileResult {
  success: boolean;
  type: 'url';
  url: string;
  fileName: string;
  fileSize: number;
  fileType: string;
  gcsPath: string;
}
```

## 扩展指南

如需添加新的 Service:

1. 在 `app/services/` 下创建新的 service 文件
2. 在 `types/index.ts` 中定义相关类型
3. 创建 Service 类并导出单例实例
4. 在 `index.ts` 中添加导出
5. 在对应的 route 文件中使用

示例:

```typescript
// app/services/example.service.ts
export class ExampleService {
  async doSomething(input: ExampleInput): Promise<ExampleResult> {
    // 业务逻辑
  }
}

export const exampleService = new ExampleService();
```
