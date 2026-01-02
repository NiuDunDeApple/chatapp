# Canvas Artifacts 解析与渲染流程文档

## 📋 目录

- [概述](#概述)
- [核心流程图](#核心流程图)
- [1. 数据结构](#1-数据结构)
- [2. 解析流程](#2-解析流程)
- [3. 状态管理](#3-状态管理)
- [4. Card 渲染](#4-card-渲染)
- [5. 完整流程示例](#5-完整流程示例)
- [6. 关键文件](#6-关键文件)

---

## 概述

Canvas Artifacts 是一个实时代码生成与预览功能，允许 AI 在对话流中生成 React 组件代码，并通过卡片形式展示在聊天界面中。本文档详细说明前端如何解析 AI 返回的 XML 标签流，并将其转换为可交互的 Canvas Card。

**核心特性：**
- ✅ 流式解析 AI 输出的 XML 标签
- ✅ 实时更新代码内容
- ✅ 在聊天界面中渲染可点击的 Card
- ✅ 支持版本管理和历史恢复

---

## 核心流程图

```
用户发送消息
    ↓
API 返回流式响应
    ↓
CanvasArtifactParser 实时解析 XML 标签
    ↓
触发解析器回调 (onArtifactStart, onCodeUpdate, onArtifactComplete)
    ↓
CanvasStore 更新状态
    ↓
MarkdownRenderer 渲染 Markdown + Canvas Card
    ↓
CanvasTitleCard 显示在聊天界面
```

---

## 1. 数据结构

### 1.1 CanvasArtifact 类型

定义在 [canvas-types.ts](../app/canvas/canvas-types.ts:45-78)

```typescript
interface CanvasArtifact {
  // 元数据
  id: string;              // 唯一标识符
  type: CanvasType;        // 'react' | 'component'
  title: string;           // 组件标题

  // 代码信息
  code: {
    language: CanvasLanguage;  // 'jsx'
    content: string;            // 代码内容
  };

  // 状态信息
  status: CanvasStatus;    // 'creating' | 'streaming' | 'ready' | 'executing' | 'error'
  isStreaming: boolean;    // 是否正在流式接收

  // 关联信息
  messageId: string;       // 所属消息 ID
  sessionId: string;       // 会话 ID

  // 版本信息
  currentVersion: number;  // 当前版本号

  // 时间戳
  createdAt: Date;
  updatedAt: Date;
}
```

### 1.2 XML 标签格式

AI 输出的标签结构：

```xml
<canvasArtifact id="counter-demo" type="react" title="计数器组件">
  <canvasCode language="jsx">
    import React, { useState } from 'react';

    export default function Counter() {
      const [count, setCount] = useState(0);
      return <div>Count: {count}</div>;
    }
  </canvasCode>
</canvasArtifact>
```

---

## 2. 解析流程

### 2.1 解析器架构

**文件位置：** [CanvasArtifactParser.ts](../app/canvas/CanvasArtifactParser.ts:33-382)

#### 核心职责：
1. **流式解析**：逐字符读取 AI 输出，处理跨块的 XML 标签
2. **状态机管理**：维护解析状态（是否在 artifact 内、是否在 code 内）
3. **回调触发**：在不同阶段触发对应的回调函数

### 2.2 解析状态机

解析器使用状态机跟踪当前解析位置：

```typescript
interface ParserState {
  position: number;           // 当前解析位置
  insideArtifact: boolean;    // 是否在 <canvasArtifact> 内
  insideCode: boolean;        // 是否在 <canvasCode> 内
  insideConfig: boolean;      // 是否在 <canvasConfig> 内
  currentArtifact: { id, type, title } | null;
  currentCode: { language, content, startPosition } | null;
  fullContent: string;        // 完整内容缓冲区
  messageId: string;          // 消息 ID
}
```

### 2.3 解析步骤

#### 步骤 1: 检测 `<canvasArtifact>` 开始标签

**代码位置：** [CanvasArtifactParser.ts:89-131](../app/canvas/CanvasArtifactParser.ts#L89-L131)

```typescript
private parseArtifactStart(content: string, startPos: number) {
  const tagStart = content.indexOf(ARTIFACT_TAG_OPEN, startPos);
  if (tagStart === -1) return { success: false, endPos: startPos };

  const tagEnd = this.findTagEnd(content, tagStart + ARTIFACT_TAG_OPEN.length);
  if (tagEnd === -1) return { success: false, endPos: tagStart }; // 等待更多数据

  // 提取属性: id, type, title
  const attrString = content.slice(tagStart + ARTIFACT_TAG_OPEN.length, tagEnd);
  const attributes = parseAttributes(attrString);

  // 验证必需属性和类型
  if (!attributes.id || !attributes.type || !attributes.title) {
    this.callbacks.onError?.({ message: 'Missing required attributes' });
    return { success: false };
  }

  return { success: true, endPos: tagEnd + 1, attributes };
}
```

**触发回调：** `onArtifactStart`

#### 步骤 2: 检测 `<canvasCode>` 标签并累积代码

**代码位置：** [CanvasArtifactParser.ts:136-158](../app/canvas/CanvasArtifactParser.ts#L136-L158)

```typescript
private parseCodeStart(content: string, startPos: number) {
  const tagStart = content.indexOf(CODE_TAG_OPEN, startPos);
  if (tagStart === -1) return { success: false, endPos: startPos, language: 'jsx' };

  const tagEnd = this.findTagEnd(content, tagStart + CODE_TAG_OPEN.length);
  if (tagEnd === -1) return { success: false, endPos: tagStart, language: 'jsx' };

  // 提取 language 属性
  const attrString = content.slice(tagStart + CODE_TAG_OPEN.length, tagEnd);
  const attributes = parseAttributes(attrString);
  const language = (attributes.language || 'jsx') as CanvasLanguage;

  return { success: true, endPos: tagEnd + 1, language };
}
```

#### 步骤 3: 实时累积代码内容

**代码位置：** [CanvasArtifactParser.ts:241-263](../app/canvas/CanvasArtifactParser.ts#L241-L263)

```typescript
// 在 code 内，累积代码内容
if (state.insideCode) {
  const codeEnd = content.indexOf(CODE_TAG_CLOSE, pos);
  if (codeEnd === -1) {
    // 还没找到结束标签，累积内容
    if (state.currentCode && state.currentArtifact) {
      const currentContent = content.slice(state.currentCode.startPosition, content.length);
      state.currentCode.content = currentContent;

      // 🔥 实时触发代码更新回调
      this.callbacks.onCodeUpdate?.({
        messageId,
        artifactId: state.currentArtifact.id,
        language: state.currentCode.language,
        content: unescapeXML(currentContent),
      });
    }
    pos = content.length;
    break;
  }
  // ... 处理结束标签
}
```

**触发回调：** `onCodeUpdate` (流式累积时实时触发)

#### 步骤 4: 完成解析

**代码位置：** [CanvasArtifactParser.ts:323-359](../app/canvas/CanvasArtifactParser.ts#L323-L359)

```typescript
private completeArtifact(messageId: string, state: ParserState): void {
  if (!state.currentArtifact) return;

  this.callbacks.onArtifactComplete?.({
    id: state.currentArtifact.id,
    type: state.currentArtifact.type,
    title: state.currentArtifact.title,
    code: {
      language: state.currentCode?.language || 'jsx',
      content: state.currentCode?.content || '',
    },
    messageId,
  });

  // 重置状态
  state.insideArtifact = false;
  state.insideCode = false;
  state.currentArtifact = null;
  state.currentCode = null;
}
```

**触发回调：** `onArtifactComplete`

---

## 3. 状态管理

### 3.1 CanvasStore (全局单例)

**文件位置：** [useCanvasArtifacts.ts:404-575](../app/hooks/useCanvasArtifacts.ts#L404-L575)

#### 核心职责：
1. 管理所有 artifact 的状态
2. 订阅-发布模式通知 UI 更新
3. 提供 artifact 的 CRUD 操作

#### 数据结构：

```typescript
class CanvasStore {
  private artifacts: Map<string, Map<string, CanvasArtifact>>;
  //                     ↑ messageId    ↑ artifactId

  private activeArtifactId: string | null;
  private isCanvasVisible: boolean;
  private listeners: Set<() => void>;
}
```

#### 关键方法：

```typescript
// 设置 artifact
setArtifact(messageId: string, artifact: CanvasArtifact): void {
  if (!this.artifacts.has(messageId)) {
    this.artifacts.set(messageId, new Map());
  }
  this.artifacts.get(messageId)!.set(artifact.id, artifact);
  this.notify(); // 通知所有订阅者
}

// 获取 artifact
getArtifact(messageId: string, artifactId: string): CanvasArtifact | undefined {
  return this.artifacts.get(messageId)?.get(artifactId);
}

// 订阅变化
subscribe(listener: () => void): () => void {
  this.listeners.add(listener);
  return () => this.listeners.delete(listener);
}
```

### 3.2 解析器回调配置

**文件位置：** [useSendMessage.ts:90-167](../app/hooks/useSendMessage.ts#L90-L167)

在 `useSendMessage` Hook 中设置解析器回调：

```typescript
useEffect(() => {
  canvasParser.current.setCallbacks({
    // 1. 开始解析 artifact
    onArtifactStart: (metadata) => {
      console.log('🎨 Canvas Artifact 开始:', metadata);

      // 创建初始 artifact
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
      });

      // 自动打开右侧 Canvas 面板
      canvasStore.setActiveArtifactId(metadata.id);
      canvasStore.setIsCanvasVisible(true, 'editor');
    },

    // 2. 实时更新代码内容
    onCodeUpdate: (data) => {
      const artifact = canvasStore.getArtifact(data.messageId, data.artifactId);
      if (artifact) {
        canvasStore.setArtifact(data.messageId, {
          ...artifact,
          code: {
            language: data.language,
            content: data.content, // 累积的代码
          },
          updatedAt: new Date(),
        });
      }
    },

    // 3. 完成 artifact
    onArtifactComplete: (artifact) => {
      console.log('🎉 Canvas Artifact 完成:', artifact);

      const existing = canvasStore.getArtifact(artifact.messageId, artifact.id);
      const currentVersion = existing ? existing.currentVersion + 1 : 1;

      const updatedArtifact = {
        id: artifact.id,
        type: artifact.type,
        title: artifact.title,
        code: artifact.code,
        status: 'ready' as const,
        isStreaming: false,
        messageId: artifact.messageId,
        sessionId: sessionId,
        currentVersion,
        createdAt: existing?.createdAt || new Date(),
        updatedAt: new Date(),
      };

      canvasStore.setArtifact(artifact.messageId, updatedArtifact);

      // 保存到数据库
      saveArtifactToDb(updatedArtifact);
    },

    onError: (error) => {
      console.error('❌ Canvas 解析错误:', error);
    },
  });
}, [sessionId]);
```

### 3.3 流式处理流程

**文件位置：** [useSendMessage.ts:269-342](../app/hooks/useSendMessage.ts#L269-L342)

```typescript
// 处理流式响应
const reader = response.body?.getReader();
const decoder = new TextDecoder();
let buffer = '';
let canvasFullContent = '';

const canvasParser = getCanvasParser();

while (true) {
  const { done, value } = await reader.read();
  if (done) break;

  buffer += decoder.decode(value, { stream: true });
  const lines = buffer.split('\n');
  buffer = lines.pop() || '';

  for (const line of lines) {
    if (line.trim()) {
      const data = JSON.parse(line);

      if (data.type === 'chunk' && data.content) {
        // Canvas 解析：累积内容并解析
        canvasFullContent += data.content;
        canvasParser.parse(assistantMessage.id!, data.content);

        // 正常更新消息内容
        updateMessageContent(assistantMessage.id!, data.content);
      }
    }
  }
}
```

---

## 4. Card 渲染

### 4.1 MarkdownRenderer 组件

**文件位置：** [MarkdownRenderer.tsx:18-216](../app/components/MarkdownRenderer.tsx#L18-L216)

#### 核心职责：
1. 渲染 Markdown 内容
2. 自定义 `<canvasartifact>` 标签渲染为 Canvas Card
3. 订阅 CanvasStore 变化以实时更新

#### 实现原理：

```typescript
export function MarkdownRenderer({ content, messageId }: MarkdownRendererProps) {
  // 1. 订阅 canvasStore 变化
  const [, forceUpdate] = React.useReducer((x) => x + 1, 0);

  React.useEffect(() => {
    const unsubscribe = canvasStore.subscribe(() => {
      forceUpdate(); // 强制重新渲染
    });
    return unsubscribe;
  }, []);

  // 2. 获取 artifact 数据
  const getArtifactData = React.useCallback(
    (artifactId: string) => {
      if (!messageId) return undefined;
      return canvasStore.getArtifact(messageId, artifactId);
    },
    [messageId]
  );

  // 3. 自定义 canvasartifact 标签渲染
  return (
    <ReactMarkdown
      remarkPlugins={[remarkGfm]}
      rehypePlugins={[rehypeHighlight, rehypeRaw]}
      components={{
        // 自定义 <canvasartifact> 标签
        canvasartifact: ({ node, ...props }: any) => {
          const artifactId = props.id;
          const artifact = getArtifactData(artifactId);

          // 使用 store 中的数据或标签属性
          const displayArtifact = artifact || {
            id: artifactId,
            type: props.type || 'component',
            title: props.title || '未命名组件',
            code: { language: 'jsx', content: '' },
            status: 'creating',
            isStreaming: true,
            messageId: messageId || '',
            sessionId: '',
            currentVersion: 1,
            createdAt: new Date(),
            updatedAt: new Date(),
          };

          return (
            <CanvasTitleCard
              key={artifactId}
              artifact={displayArtifact}
              onOpen={handleOpenArtifact}
            />
          );
        },
      }}
    >
      {content}
    </ReactMarkdown>
  );
}
```

**关键点：**
- `rehypeRaw` 插件允许解析 HTML 标签（包括自定义标签）
- `canvasStore.subscribe()` 订阅状态变化，确保实时更新
- `getArtifactData()` 从 store 中获取最新的 artifact 数据

### 4.2 CanvasTitleCard 组件

**文件位置：** [CanvasTitleCard.tsx:19-84](../app/components/canvas/CanvasTitleCard.tsx#L19-L84)

#### UI 结构：

```typescript
export function CanvasTitleCard({ artifact, onOpen }: CanvasTitleCardProps) {
  return (
    <div className="canvas-title-card" onClick={() => onOpen(artifact.id)}>
      <div className="flex items-center gap-3">
        {/* 1. 图标 */}
        <div className="icon-container">
          <FileCode />
        </div>

        {/* 2. 标题和版本 */}
        <div className="flex-1">
          <h3>{artifact.title}</h3>
          {artifact.currentVersion > 1 && (
            <span className="version-badge">v{artifact.currentVersion}</span>
          )}
          <p className="text-sm">React 组件 · {artifact.code.language}</p>
        </div>

        {/* 3. 状态指示 */}
        <div className="flex items-center gap-2">
          {!artifact.isStreaming && (
            <button onClick={handleOpenInNewTab}>
              <ExternalLink />
            </button>
          )}
          {artifact.isStreaming ? (
            <span className="text-blue-300">生成中</span>
          ) : (
            <span>点击查看 <ChevronRight /></span>
          )}
        </div>
      </div>
    </div>
  );
}
```

#### 交互功能：
1. **点击卡片**：在右侧 Canvas 面板中打开预览
2. **点击外部链接图标**：在新标签页中打开独立页面
3. **流式状态显示**：显示"生成中"动画

---

## 5. 完整流程示例

### 场景：用户请求生成一个计数器组件

#### 步骤 1: 用户发送消息

```typescript
// 用户输入: "帮我生成一个计数器组件"
sendMessage("帮我生成一个计数器组件");
```

#### 步骤 2: API 返回流式响应

```json
{ "type": "chunk", "content": "好的，我来为你创建一个计数器组件。\n\n" }
{ "type": "chunk", "content": "<canvasArtifact id=\"counter-demo\"" }
{ "type": "chunk", "content": " type=\"react\" title=\"计数器组件\">\n" }
{ "type": "chunk", "content": "<canvasCode language=\"jsx\">\n" }
{ "type": "chunk", "content": "import React, { useState } from 'react';\n\n" }
{ "type": "chunk", "content": "export default function Counter() {\n" }
{ "type": "chunk", "content": "  const [count, setCount] = useState(0);\n" }
{ "type": "chunk", "content": "  return (\n    <div>\n" }
{ "type": "chunk", "content": "      <p>Count: {count}</p>\n" }
{ "type": "chunk", "content": "      <button onClick={() => setCount(count + 1)}>+</button>\n" }
{ "type": "chunk", "content": "    </div>\n  );\n}\n" }
{ "type": "chunk", "content": "</canvasCode>\n</canvasArtifact>" }
{ "type": "end" }
```

#### 步骤 3: 解析器处理流

| 时间点 | 接收内容 | 解析器状态 | 触发回调 | Store 状态 |
|--------|----------|-----------|---------|-----------|
| T1 | `<canvasArtifact id="counter-demo" type="react" title="计数器组件">` | `insideArtifact=true` | `onArtifactStart` | 创建初始 artifact，status='creating' |
| T2 | `<canvasCode language="jsx">` | `insideCode=true` | - | 更新 status='streaming' |
| T3 | `import React...` | 累积代码 | `onCodeUpdate` | 更新 code.content |
| T4 | `export default...` | 累积代码 | `onCodeUpdate` | 更新 code.content |
| T5 | `</canvasCode>` | `insideCode=false` | `onCodeComplete` | - |
| T6 | `</canvasArtifact>` | `insideArtifact=false` | `onArtifactComplete` | status='ready', 保存到数据库 |

#### 步骤 4: UI 渲染

1. **T1 时刻**：MarkdownRenderer 检测到 `<canvasartifact>` 标签，渲染 CanvasTitleCard
2. **T3-T4 时刻**：canvasStore 通知更新，Card 实时显示"生成中"状态
3. **T6 时刻**：Card 状态变为"点击查看"，用户可以点击打开

#### 步骤 5: 最终渲染效果

聊天界面显示：

```
AI: 好的，我来为你创建一个计数器组件。

┌─────────────────────────────────────────┐
│ 📄  计数器组件                 v1       │
│     React 组件 · jsx                    │
│                            点击查看 >   │
└─────────────────────────────────────────┘
```

---

## 6. 关键文件

| 文件路径 | 职责 | 核心功能 |
|---------|------|---------|
| [canvas-types.ts](../app/canvas/canvas-types.ts) | 类型定义 | 定义 CanvasArtifact、ParserState 等类型 |
| [canvas-parser-constants.ts](../app/canvas/canvas-parser-constants.ts) | 常量定义 | XML 标签常量、属性解析函数 |
| [CanvasArtifactParser.ts](../app/canvas/CanvasArtifactParser.ts) | 核心解析器 | 流式解析 XML 标签，触发回调 |
| [useCanvasArtifacts.ts](../app/hooks/useCanvasArtifacts.ts) | 状态管理 | CanvasStore 单例，管理所有 artifact |
| [useSendMessage.ts](../app/hooks/useSendMessage.ts) | 消息处理 | 配置解析器回调，处理流式响应 |
| [MarkdownRenderer.tsx](../app/components/MarkdownRenderer.tsx) | Markdown 渲染 | 自定义 `<canvasartifact>` 标签渲染 |
| [CanvasTitleCard.tsx](../app/components/canvas/CanvasTitleCard.tsx) | Card 组件 | 显示 artifact 卡片，处理点击事件 |
| [MessageBubble.tsx](../app/components/MessageBubble.tsx) | 消息气泡 | 渲染用户/AI 消息，调用 MarkdownRenderer |

---

## 总结

Canvas Artifacts 的解析与渲染是一个高度模块化的系统：

1. **CanvasArtifactParser** 负责流式解析 AI 输出的 XML 标签
2. **CanvasStore** 使用订阅-发布模式管理 artifact 状态
3. **MarkdownRenderer** 通过 `react-markdown` 的自定义组件渲染 `<canvasartifact>` 标签
4. **CanvasTitleCard** 提供可交互的卡片 UI

整个流程是**响应式**和**实时**的：
- 解析器实时解析 → 触发回调
- Store 更新状态 → 通知订阅者
- UI 组件重新渲染 → 显示最新内容

这种架构确保了从 AI 生成到 UI 展示的**毫秒级延迟**和**流畅体验**。
