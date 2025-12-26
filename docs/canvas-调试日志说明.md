# Canvas Artifacts 调试日志说明

## 📋 日志前缀分类

为了方便在浏览器控制台中过滤和调试 Canvas Artifacts 功能，所有日志都使用统一的前缀标识。

### 日志前缀列表

| 前缀 | 作用范围 | 说明 |
|------|---------|------|
| `[CanvasParser]` | 解析器内部 | CanvasArtifactParser 的解析过程 |
| `[CanvasCallback]` | 回调函数 | 解析器触发的回调处理逻辑 |
| `[StreamHandler]` | 流式处理 | 流式响应的接收和分发 |

---

## 🔍 如何使用日志过滤

在浏览器控制台中，你可以使用以下方式快速过滤日志：

### 方法 1: 控制台过滤器

```
[CanvasParser]      # 只查看解析器日志
[CanvasCallback]    # 只查看回调日志
[StreamHandler]     # 只查看流处理日志
```

### 方法 2: 正则表达式

```javascript
// 查看所有 Canvas 相关日志
/\[Canvas.*\]/

// 排除 Canvas 日志
!/\[Canvas.*\]/
```

---

## 📝 详细日志点说明

### 1. CanvasParser - 解析器日志

**文件位置：** [CanvasArtifactParser.ts](../app/canvas/CanvasArtifactParser.ts)

#### 1.1 接收新内容

**日志点：** [CanvasArtifactParser.ts:169-173](../app/canvas/CanvasArtifactParser.ts#L169-L173)

```typescript
console.log('[CanvasParser] 📥 接收新内容:', {
  messageId,
  contentLength: newContent.length,
  preview: newContent.slice(0, 50),
});
```

**触发时机：** 每次调用 `parse()` 方法接收新的流式内容时

**日志内容：**
- `messageId`: 消息 ID
- `contentLength`: 新内容的字符长度
- `preview`: 新内容的前 50 个字符预览

---

#### 1.2 检测到 Artifact 开始标签

**日志点：** [CanvasArtifactParser.ts:201](../app/canvas/CanvasArtifactParser.ts#L201)

```typescript
console.log('[CanvasParser] 🎨 检测到 Artifact 开始标签:', { id, type, title });
```

**触发时机：** 成功解析到 `<canvasArtifact>` 开始标签时

**日志内容：**
- `id`: Artifact ID
- `type`: 组件类型（'react' | 'component'）
- `title`: 组件标题

---

#### 1.3 检测到 Code 开始标签

**日志点：** [CanvasArtifactParser.ts:216](../app/canvas/CanvasArtifactParser.ts#L216)

```typescript
console.log('[CanvasParser] 📝 检测到 Code 开始标签:', { language: codeResult.language });
```

**触发时机：** 成功解析到 `<canvasCode>` 开始标签时

**日志内容：**
- `language`: 代码语言（'jsx'）

---

#### 1.4 实时更新代码内容

**日志点：** [CanvasArtifactParser.ts:262-266](../app/canvas/CanvasArtifactParser.ts#L262-L266)

```typescript
console.log('[CanvasParser] 🔄 实时更新代码内容:', {
  artifactId: state.currentArtifact.id,
  contentLength: currentContent.length,
  preview: currentContent.slice(0, 50),
});
```

**触发时机：** 在 `<canvasCode>` 标签内，每次累积新的代码内容时（流式更新）

**日志内容：**
- `artifactId`: 当前 Artifact ID
- `contentLength`: 当前累积的代码总长度
- `preview`: 代码前 50 个字符预览

**频率：** 高频（每个 chunk 可能触发一次）

---

#### 1.5 Code 标签结束

**日志点：** [CanvasArtifactParser.ts:288-291](../app/canvas/CanvasArtifactParser.ts#L288-L291)

```typescript
console.log('[CanvasParser] ✅ Code 标签结束:', {
  contentLength: state.currentCode.content.length,
  preview: state.currentCode.content.slice(0, 50),
});
```

**触发时机：** 检测到 `</canvasCode>` 结束标签时

**日志内容：**
- `contentLength`: 最终代码的总长度
- `preview`: 代码前 50 个字符预览

---

#### 1.6 Artifact 解析完成

**日志点：** [CanvasArtifactParser.ts:360-365](../app/canvas/CanvasArtifactParser.ts#L360-L365)

```typescript
console.log('[CanvasParser] 🎉 Artifact 解析完成:', {
  id: state.currentArtifact.id,
  type: state.currentArtifact.type,
  title: state.currentArtifact.title,
  codeLength: state.currentCode?.content.length || 0,
});
```

**触发时机：** 检测到 `</canvasArtifact>` 结束标签时

**日志内容：**
- `id`: Artifact ID
- `type`: 组件类型
- `title`: 组件标题
- `codeLength`: 最终代码长度

---

### 2. CanvasCallback - 回调日志

**文件位置：** [useSendMessage.ts](../app/hooks/useSendMessage.ts)

#### 2.1 onArtifactStart 回调

**日志点：** [useSendMessage.ts:94](../app/hooks/useSendMessage.ts#L94)

```typescript
console.log('[CanvasCallback] 🎨 onArtifactStart 触发:', metadata)
```

**触发时机：** 解析器检测到 `<canvasArtifact>` 开始标签后触发

**后续操作：**
- 创建初始 Artifact 对象
- 打开右侧 Canvas 面板到编辑器模式

---

#### 2.2 打开 Canvas 面板

**日志点：** [useSendMessage.ts:112](../app/hooks/useSendMessage.ts#L112)

```typescript
console.log('[CanvasCallback] 🚀 自动打开 Canvas 面板到编辑器模式，激活 artifact:', metadata.id)
```

**触发时机：** `onArtifactStart` 回调中，设置 Canvas 面板可见性之前

---

#### 2.3 onCodeUpdate 回调

**日志点：** [useSendMessage.ts:118-122](../app/hooks/useSendMessage.ts#L118-L122)

```typescript
console.log('[CanvasCallback] 🔄 onCodeUpdate 触发:', {
  artifactId: data.artifactId,
  contentLength: data.content.length,
  preview: data.content.slice(0, 50),
})
```

**触发时机：** 解析器实时累积代码内容时触发

**后续操作：**
- 更新 CanvasStore 中的代码内容
- 通知订阅者重新渲染

**频率：** 高频（流式更新）

---

#### 2.4 onCodeComplete 回调

**日志点：** [useSendMessage.ts:139-143](../app/hooks/useSendMessage.ts#L139-L143)

```typescript
console.log('[CanvasCallback] ✅ onCodeComplete 触发:', {
  language: data.language,
  contentLength: data.content.length,
  preview: data.content.slice(0, 50),
})
```

**触发时机：** 解析器检测到 `</canvasCode>` 结束标签后触发

**说明：** 此回调已被 `onArtifactComplete` 取代，仅用于日志记录

---

#### 2.5 onArtifactComplete 回调

**日志点：** [useSendMessage.ts:149-154](../app/hooks/useSendMessage.ts#L149-L154)

```typescript
console.log('[CanvasCallback] 🎉 onArtifactComplete 触发:', {
  id: artifact.id,
  title: artifact.title,
  type: artifact.type,
  codeLength: artifact.code.content.length,
})
```

**触发时机：** 解析器检测到 `</canvasArtifact>` 结束标签后触发

**后续操作：**
- 更新 Artifact 状态为 'ready'
- 保存到数据库

---

#### 2.6 保存 Artifact 到数据库

**日志点：** [useSendMessage.ts:175](../app/hooks/useSendMessage.ts#L175)

```typescript
console.log('[CanvasCallback] 💾 准备保存 Artifact 到数据库:', artifact.id)
```

**触发时机：** `onArtifactComplete` 回调中，调用 `saveArtifactToDb()` 之前

---

#### 2.7 onError 回调

**日志点：** [useSendMessage.ts:180](../app/hooks/useSendMessage.ts#L180)

```typescript
console.error('[CanvasCallback] ❌ onError 触发:', error)
```

**触发时机：** 解析器遇到错误时触发

---

### 3. StreamHandler - 流处理日志

**文件位置：** [useSendMessage.ts](../app/hooks/useSendMessage.ts)

#### 3.1 收到流式 chunk

**日志点：** [useSendMessage.ts:316-321](../app/hooks/useSendMessage.ts#L316-L321)

```typescript
console.log('[StreamHandler] 📦 收到 chunk，开始解析:', {
  messageId: assistantMessage.id,
  chunkLength: data.content.length,
  totalLength: canvasFullContent.length,
  preview: data.content.slice(0, 30),
})
```

**触发时机：** 每次从服务器接收到流式响应的 `chunk` 类型数据时

**日志内容：**
- `messageId`: 消息 ID
- `chunkLength`: 当前 chunk 的长度
- `totalLength`: 累积的总内容长度
- `preview`: chunk 前 30 个字符预览

**频率：** 高频（流式传输期间持续触发）

---

## 🎯 典型调试场景

### 场景 1: 追踪完整的 Artifact 生成流程

在控制台中过滤 `[Canvas` 查看所有日志，典型的日志顺序：

```
[StreamHandler] 📦 收到 chunk，开始解析
[CanvasParser] 📥 接收新内容
[CanvasParser] 🎨 检测到 Artifact 开始标签
[CanvasCallback] 🎨 onArtifactStart 触发
[CanvasCallback] 🚀 自动打开 Canvas 面板到编辑器模式

[StreamHandler] 📦 收到 chunk，开始解析
[CanvasParser] 📥 接收新内容
[CanvasParser] 📝 检测到 Code 开始标签

[StreamHandler] 📦 收到 chunk，开始解析
[CanvasParser] 📥 接收新内容
[CanvasParser] 🔄 实时更新代码内容
[CanvasCallback] 🔄 onCodeUpdate 触发

... (多次代码更新)

[CanvasParser] ✅ Code 标签结束
[CanvasCallback] ✅ onCodeComplete 触发

[CanvasParser] 🎉 Artifact 解析完成
[CanvasCallback] 🎉 onArtifactComplete 触发
[CanvasCallback] 💾 准备保存 Artifact 到数据库
```

---

### 场景 2: 调试代码内容更新问题

只关注代码更新相关日志：

```
[CanvasParser] 🔄 实时更新代码内容
[CanvasCallback] 🔄 onCodeUpdate 触发
```

检查：
- `contentLength` 是否持续增长
- `preview` 是否符合预期
- 是否有异常的重复或丢失

---

### 场景 3: 调试流式传输问题

只关注流处理日志：

```
[StreamHandler] 📦 收到 chunk，开始解析
```

检查：
- `chunkLength` 是否合理
- `totalLength` 是否持续增长
- 是否有流中断或异常

---

## 💡 日志优化建议

### 生产环境日志控制

建议在生产环境中通过环境变量控制日志级别：

```typescript
const DEBUG_CANVAS = process.env.NEXT_PUBLIC_DEBUG_CANVAS === 'true';

if (DEBUG_CANVAS) {
  console.log('[CanvasParser] 📥 接收新内容:', ...);
}
```

### 性能考虑

由于 `[CanvasParser] 🔄 实时更新代码内容` 和 `[StreamHandler] 📦 收到 chunk` 是高频日志，可以考虑：

1. **降低日志频率**：每 N 次更新才打印一次
2. **条件日志**：只在开发环境或 debug 模式下打印
3. **日志聚合**：使用 `console.group()` 折叠高频日志

示例：

```typescript
// 每 5 次更新打印一次
let updateCount = 0;
if (++updateCount % 5 === 0) {
  console.log('[CanvasParser] 🔄 实时更新代码内容 (x5):', ...);
}
```

---

## 📊 日志统计

| 日志类型 | 触发频率 | 是否高频 |
|---------|---------|---------|
| 接收新内容 | 每个 chunk | ✅ 是 |
| 检测到 Artifact 开始 | 每个 artifact | ❌ 否 |
| 检测到 Code 开始 | 每个 artifact | ❌ 否 |
| 实时更新代码内容 | 每个 chunk (在 code 内) | ✅ 是 |
| Code 标签结束 | 每个 artifact | ❌ 否 |
| Artifact 解析完成 | 每个 artifact | ❌ 否 |
| onArtifactStart 触发 | 每个 artifact | ❌ 否 |
| onCodeUpdate 触发 | 每个 chunk (在 code 内) | ✅ 是 |
| onArtifactComplete 触发 | 每个 artifact | ❌ 否 |
| 收到 chunk | 每个 chunk | ✅ 是 |

---

## 🔧 快速调试命令

在浏览器控制台中执行：

```javascript
// 清除控制台
console.clear();

// 只看 CanvasParser 日志
filter: [CanvasParser]

// 只看回调日志
filter: [CanvasCallback]

// 排除高频日志
filter: !/🔄|📦/

// 查看所有 Canvas 日志
filter: /\[Canvas/
```

---

## 总结

通过统一的日志前缀，你可以：

1. **快速定位问题**：根据前缀过滤相关日志
2. **追踪完整流程**：从流式接收 → 解析 → 回调 → 存储
3. **性能监控**：观察高频日志的触发频率
4. **调试优化**：根据需要开启/关闭特定日志

所有日志都遵循统一格式：`[前缀] 图标 描述: 详细信息`，方便阅读和过滤。
