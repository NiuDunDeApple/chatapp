# Canvas Artifact ID 优化说明

## 优化目标

让系统自动生成 Canvas Artifact ID，AI 不再需要思考和决定组件的 ID 名称，只需使用系统提供的 ID。

## 修改内容

### 1. `app/canvas/canvas-prompt.ts`

#### 改动前
```typescript
export const CANVAS_SYSTEM_PROMPT = `你是一个专业的 AI 助手...
2. **属性要求**:
   - \`id\`: 必填,使用 kebab-case 格式(如 "counter"、"todo-list")
`;

export function getCanvasSystemPrompt(): string {
  return CANVAS_SYSTEM_PROMPT;
}
```

#### 改动后
```typescript
export const getCanvasSystemPrompt = (artifactId: string) => `你是一个专业的 AI 助手...
2. **属性要求**:
   - \`id\`: **必须使用 "${artifactId}"**，这是系统预生成的唯一 ID，请直接使用，不要自己创建或修改
`;

export function generateArtifactId(): string {
  return uuidv4();
}
```

**关键变化：**
- `CANVAS_SYSTEM_PROMPT` 从常量改为函数 `getCanvasSystemPrompt(artifactId: string)`
- 在 prompt 中使用模板字符串 `${artifactId}` 动态插入生成的 ID
- 所有示例代码中的 `id` 属性都替换为 `"${artifactId}"`
- 新增 `generateArtifactId()` 函数用于生成唯一 ID

### 2. `app/agent/chatbot.ts`

#### 改动前
```typescript
import { getCanvasSystemPrompt } from '../canvas/canvas-prompt';

async function chatbotNode(state: typeof MessagesAnnotation.State) {
  try {
    const canvasSystemPrompt = getCanvasSystemPrompt();
    const systemMessage = new SystemMessage(canvasSystemPrompt);
    // ...
  }
}
```

#### 改动后
```typescript
import { getCanvasSystemPrompt, generateArtifactId } from '../canvas/canvas-prompt';

async function chatbotNode(state: typeof MessagesAnnotation.State) {
  try {
    // 为每次对话生成唯一的 artifact ID
    const artifactId = generateArtifactId();

    // 注入 Canvas System Prompt（包含生成的 artifact ID）
    const canvasSystemPrompt = getCanvasSystemPrompt(artifactId);
    const systemMessage = new SystemMessage(canvasSystemPrompt);
    // ...
  }
}
```

**关键变化：**
- 导入 `generateArtifactId` 函数
- 在每次 chatbot 节点调用时生成新的 artifact ID
- 将生成的 ID 传递给 `getCanvasSystemPrompt()` 函数

## 优化效果

### 改进前
AI 需要：
1. 思考组件的功能
2. 想一个合适的 kebab-case ID 名称
3. 输出 `<canvasArtifact id="counter" ...>` 或 `<canvasArtifact id="todo-list" ...>`

示例输出：
```xml
<canvasArtifact id="counter" type="react" title="计数器组件">
```

### 改进后
AI 只需：
1. 使用系统提供的 ID（已经在 prompt 中）
2. 输出代码

系统会自动注入：
```xml
<canvasArtifact id="a1b2c3d4-e5f6-7890-abcd-ef1234567890" type="react" title="计数器组件">
```

## 技术细节

### ID 生成方式
- 使用 `uuid` 库的 `v4()` 方法生成 UUID
- 每次对话请求都会生成新的唯一 ID
- 格式：`xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx`（标准 UUID v4）

### Prompt 注入方式
在 System Message 中动态插入 ID：

```typescript
const artifactId = generateArtifactId(); // "a1b2c3d4-..."
const prompt = getCanvasSystemPrompt(artifactId);
// prompt 中包含：
// id: **必须使用 "a1b2c3d4-..."**
```

### 为什么每次对话生成新 ID？
- 确保每个生成的组件都有唯一标识
- 避免 ID 冲突
- 便于后续扩展（如组件版本管理、历史记录等）

## 后续优化建议

1. **修改现有组件的 ID 管理**
   - 当用户要求修改已有组件时，应该复用之前的 ID
   - 可以在用户消息中包含原组件 ID，并在生成 prompt 时传入

2. **组件版本管理**
   - 可以基于 artifact ID 实现组件的版本历史
   - 每次修改生成新版本，但保留相同的 base ID

3. **ID 持久化**
   - 考虑将 artifact ID 存储在数据库中
   - 关联到对话 session 和消息历史

## 验证方式

运行以下测试：

```bash
# 类型检查
npx tsc --noEmit

# 启动开发服务器
pnpm dev

# 测试生成组件
# 发送消息："创建一个计数器组件"
# 检查生成的代码中 id 属性是否为 UUID 格式
```

## 注意事项

- ⚠️ 这是一个 Breaking Change：旧代码期望 `getCanvasSystemPrompt()` 无参数调用
- ✅ 所有调用处已更新：只有 `chatbot.ts` 需要修改
- ✅ 向后兼容性：现有的 artifact 解析逻辑不受影响
