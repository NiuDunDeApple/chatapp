# Canvas 功能需求文档

## 📋 文档说明

本文档专注于 Canvas 代码编辑器的**功能需求**和**协议设计**，不涉及具体代码实现。适合产品经理、设计师和开发人员理解功能全貌。

### 快速参考：支持的类型

| 项目 | 当前支持 | 未来计划 |
|------|---------|---------|
| **Artifact 类型** | `type="react"` | HTML, JavaScript, Vue |
| **代码语言** | `language="jsx"` | TypeScript (tsx) |
| **文件数量** | 单文件 | 多文件项目 |
| **依赖库** | React, lucide-react, TailwindCSS | 更多 npm 包 |

⚠️ **重要**：当前版本仅支持 `type="react"` 和 `language="jsx"`，其他类型将在未来版本中支持。

---

## 1. 功能概述

### 1.1 核心定位

Canvas 是一个集成在 AI 聊天应用中的**交互式代码编辑和预览系统**，允许 AI 在对话过程中直接生成可执行的 React 组件，用户可以实时预览和编辑这些组件。

### 1.2 核心价值

| 价值点 | 说明 |
|--------|------|
| **零门槛创建** | 用户无需编写代码，通过自然语言描述即可生成组件 |
| **即时反馈** | 代码修改后实时预览效果，无需手动编译 |
| **版本管理** | 自动保存修改历史，支持查看不同版本 |
| **安全执行** | iframe 沙箱隔离，防止恶意代码影响主应用 |
| **简化复杂度** | 单文件架构，降低学习成本 |

### 1.3 使用场景

1. **快速原型设计** - 产品经理通过对话快速创建 UI 原型
2. **组件开发辅助** - 开发者让 AI 生成基础组件代码，再手动优化
3. **教学演示** - 教师展示 React 组件的实时效果
4. **设计探索** - 设计师尝试不同的视觉方案

---

## 2. 核心模块设计

### 2.1 协议层：XML 标签定义

**职责**：定义 AI 输出的结构化标签格式

#### 2.1.1 关键决策

| 决策点 | 方案 | 理由 |
|--------|------|------|
| 命名空间 | canvas | 语义清晰，避免与 HTML 标签冲突 |
| 标签风格 | `<canvasArtifact>` | PascalCase，与 HTML 标签区分 |
| 属性命名 | camelCase | 符合 JavaScript 编码习惯 |
| ID 格式 | kebab-case | SEO 友好，可读性好，URL 安全 |

#### 2.1.2 标签层次结构

```xml
<canvasArtifact>              ← 容器（元数据）
  ├─ <canvasCode>             ← 代码内容
  │   └─ [代码文本]
  └─ <canvasConfig>           ← 配置（可选，未来扩展）
      └─ [JSON 配置]
</canvasArtifact>
```

**标签说明**：

| 标签 | 用途 | 必填 | 说明 |
|------|------|------|------|
| `<canvasArtifact>` | 顶层容器 | ✅ | 包含所有元数据和内容 |
| `<canvasCode>` | 代码内容 | ✅ | 包裹实际的代码文本 |
| `<canvasConfig>` | 配置信息 | ❌ | 未来扩展用，可包含依赖、主题等 |

#### 2.1.3 类型系统设计

**核心类型枚举**：

```typescript
// Artifact 类型（决定如何执行）
CanvasType:
  - 'react'       // React 组件（唯一支持的类型）

// 代码语言（语法高亮）
CanvasLanguage:
  - 'jsx'         // JavaScript + JSX（默认且唯一支持）

// Artifact 状态
CanvasStatus:
  - 'creating'    // 正在创建（检测到开始标签）
  - 'streaming'   // 正在流式接收代码
  - 'ready'       // 已完成，可以打开
  - 'executing'   // 正在执行（预览中）
  - 'error'       // 执行出错
```

**重要说明**：

- ✅ **当前版本仅支持 React 组件**
  - `type` 属性固定为 `'react'`
  - AI 输出时必须使用 `type="react"`

- ✅ **当前仅支持 JSX 语言**
  - `language` 属性固定为 `'jsx'`
  - 不支持 TypeScript (tsx)
  - 不支持纯 HTML 或纯 JavaScript

- 📌 **未来扩展预留**（暂不支持）
  - TypeScript (TSX)
  - 纯 HTML 页面
  - 纯 JavaScript
  - Vue/Svelte 等其他框架

**完整数据结构**：

```typescript
CanvasArtifact {
  // 元数据
  id: string              // 唯一标识 (kebab-case)
  type: CanvasType        // artifact 类型
  title: string           // 标题

  // 代码信息
  code: {
    language: CanvasLanguage    // 代码语言
    content: string             // 代码内容
  }

  // 配置（可选）
  config?: {
    autoExecute: boolean        // 是否自动执行
    dependencies: string[]      // 依赖列表
    theme: 'light' | 'dark'     // 主题
  }

  // 状态信息
  status: CanvasStatus    // 当前状态
  isStreaming: boolean    // 是否正在流式生成

  // 关联信息
  messageId: string       // 所属消息 ID
  sessionId: string       // 所属会话 ID

  // 版本信息
  currentVersion: number  // 当前版本号

  // 时间戳
  createdAt: Date
  updatedAt: Date

  // 执行结果（可选）
  executionResult?: {
    output: any           // 组件输出
    error: string         // 错误信息
    console: string[]     // 控制台日志
  }
}
```

#### 2.1.4 协议扩展性设计

**当前版本（单文件）**：

```xml
<canvasArtifact id="counter" type="react" title="计数器组件">
  <canvasCode language="jsx">
    import React, { useState } from 'react';

    export default function Counter() {
      const [count, setCount] = useState(0);
      return <div>Count: {count}</div>;
    }
  </canvasCode>
</canvasArtifact>
```

**未来扩展（多文件项目 - 仅为设计预留，暂不支持）**：

```xml
<canvasArtifact id="multi-file-app" type="react" title="多文件项目">
  <!-- 多个代码文件 -->
  <canvasFile path="App.jsx" language="jsx">
    import { Button } from './components/Button';
    export default function App() {
      return (
        <div>
          <h1>多文件应用示例</h1>
          <Button />
        </div>
      );
    }
  </canvasFile>

  <canvasFile path="components/Button.jsx" language="jsx">
    export function Button() {
      return <button>点击我</button>;
    }
  </canvasFile>

  <!-- 依赖声明 -->
  <canvasDependencies>
    ["react", "lodash"]
  </canvasDependencies>

  <!-- 配置 -->
  <canvasConfig>
    {
      "entryPoint": "App.jsx",
      "autoExecute": true,
      "theme": "light"
    }
  </canvasConfig>
</canvasArtifact>

注意：此功能为未来扩展预留，当前版本仅支持单文件 React 组件。
```

---

### 2.2 Prompt 层：AI 输出控制

**职责**：通过精心设计的 Prompt 引导 LLM 正确输出协议标签

#### 2.2.1 Prompt 工程策略

##### A. System Prompt 结构设计

```
┌─────────────────────────────────────────────────┐
│ 1. 角色定义 (Role Definition)                    │
│    "你是一个专业的前端开发助手..."                 │
│    - 设定 AI 的身份和职责                         │
│    - 明确专业领域和能力边界                        │
└─────────────────────────────────────────────────┘
                      ↓
┌─────────────────────────────────────────────────┐
│ 2. 协议规范说明 <canvas_artifact_protocol>       │
│    - 标签格式详解                                 │
│    - 属性使用说明                                 │
│    - 代码要求（完整、可运行）                      │
│    - 每个标签的语义和用途                         │
└─────────────────────────────────────────────────┘
                      ↓
┌─────────────────────────────────────────────────┐
│ 3. 规则约束 <artifact_rules>                     │
│    - id 命名规范（kebab-case）                    │
│    - type 选择逻辑（何时用 react/html/js）        │
│    - 代码完整性要求（不允许省略）                  │
│    - 禁止事项（占位符、截断、TODO）               │
└─────────────────────────────────────────────────┘
                      ↓
┌─────────────────────────────────────────────────┐
│ 4. Few-shot 示例 <examples>                      │
│    - 简单组件（计数器）                           │
│    - 复杂应用（待办列表）                         │
│    - HTML 页面（登录表单）                        │
│    - 覆盖不同场景和类型                           │
└─────────────────────────────────────────────────┘
                      ↓
┌─────────────────────────────────────────────────┐
│ 5. 指导方针 <guidelines>                         │
│    - 输出风格：自然流畅                           │
│    - 不向用户提及技术术语（如"artifact"）         │
│    - 可在标签前后添加说明文字                      │
│    - 保持对话的连贯性                             │
└─────────────────────────────────────────────────┘
```

##### B. Few-shot 示例设计原则

| 原则 | 说明 | 示例 |
|------|------|------|
| **完整性** | 每个示例都是完整可运行的 | 包含所有必要的 import、state、JSX，无占位符 |
| **渐进性** | 从简单到复杂 | 计数器（10 行）→ 待办（50 行）→ 表单（100 行） |
| **多样性** | 覆盖不同场景 | 简单交互、表单处理、列表渲染等 |
| **正确性** | 严格遵循协议格式 | 属性齐全，标签正确闭合，type 和 language 固定 |
| **反例** | 说明不要做什么 | ❌ 不要用 `// TODO`，❌ 不要用 `...` |

**示例模板**：

```xml
<!-- 示例 1: 简单 React 组件 -->
<canvasArtifact id="simple-counter" type="react" title="简单计数器">
  <canvasCode language="jsx">
    import React, { useState } from 'react';

    export default function Counter() {
      const [count, setCount] = useState(0);

      return (
        <div className="p-4">
          <h1 className="text-2xl">计数: {count}</h1>
          <button onClick={() => setCount(count + 1)}>增加</button>
        </div>
      );
    }
  </canvasCode>
</canvasArtifact>

<!-- 示例 2: 待办列表组件 -->
<canvasArtifact id="todo-list" type="react" title="待办列表">
  <canvasCode language="jsx">
    import React, { useState } from 'react';

    export default function TodoList() {
      const [todos, setTodos] = useState([]);
      const [input, setInput] = useState('');

      const addTodo = () => {
        if (input.trim()) {
          setTodos([...todos, { id: Date.now(), text: input }]);
          setInput('');
        }
      };

      return (
        <div className="p-4">
          <h2 className="text-xl mb-4">我的待办</h2>
          <div className="flex gap-2 mb-4">
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyPress={(e) => e.key === 'Enter' && addTodo()}
              className="flex-1 px-3 py-2 border rounded"
              placeholder="添加新任务..."
            />
            <button
              onClick={addTodo}
              className="px-4 py-2 bg-blue-500 text-white rounded"
            >
              添加
            </button>
          </div>
          <ul className="space-y-2">
            {todos.map(todo => (
              <li key={todo.id} className="p-2 bg-gray-100 rounded">
                {todo.text}
              </li>
            ))}
          </ul>
        </div>
      );
    }
  </canvasCode>
</canvasArtifact>

<!-- 反例说明 -->
❌ 错误示例（不允许使用占位符）：
<canvasArtifact id="bad-example" type="react" title="错误">
  <canvasCode language="jsx">
    import React from 'react';

    export default function Component() {
      // TODO: 实现逻辑
      return <div>...</div>;  // ← 不允许省略代码
    }
  </canvasCode>
</canvasArtifact>

<!-- 注意：type 和 language 必须固定 -->
✅ 正确：type="react" language="jsx"
❌ 错误：type="html" 或 type="javascript" （暂不支持）
```

##### C. Prompt 注入点

```typescript
// 在消息处理流程中注入 System Prompt

Step 1: 获取协议 Prompt
  const systemPrompt = getCanvasSystemPrompt();

Step 2: 组装完整消息数组
  const messages = [
    {
      role: 'system',
      content: systemPrompt      // ← 协议说明在最前面
    },
    ...conversationHistory,      // 历史对话
    {
      role: 'user',
      content: userMessage       // 用户最新消息
    }
  ];

Step 3: 发送到 LLM
  const response = await llm.invoke(messages);
```

##### D. Prompt 优化迭代策略

```
观察阶段：收集 AI 输出样本
  ├─ 是否正确使用标签？
  ├─ 代码是否完整？
  ├─ id 命名是否合理？
  ├─ type 选择是否正确？
  └─ 是否有占位符或截断？
          ↓
发现问题：分析失败模式
  ├─ 问题 1: AI 忘记闭合 </canvasArtifact>
  ├─ 问题 2: 使用了占位符 "// ..."
  ├─ 问题 3: id 不符合 kebab-case
  └─ 问题 4: 在不需要时也输出 artifact
          ↓
调整 Prompt：针对性优化
  ├─ 强化规则: "【重要】必须闭合所有标签"
  ├─ 添加反例: "❌ 错误：// 其他代码保持不变"
  ├─ 增加 Few-shot: 添加相似场景的正确示例
  └─ 明确触发条件: "仅在需要展示可交互组件时使用"
          ↓
测试验证：多场景测试
  ├─ 简单组件（计数器、按钮）
  ├─ 复杂应用（表单、列表、图表）
  ├─ 边界情况（修改现有、多次迭代）
  └─ 记录失败案例，继续优化
          ↓
持续改进：建立知识库
  ├─ 维护"已知问题"列表
  ├─ 记录有效的 Prompt 技巧
  ├─ 定期回顾和更新示例
  └─ 版本化管理 Prompt 模板
```

**优化检查清单**：

- [ ] AI 是否 100% 正确闭合标签？
- [ ] 代码是否从不包含占位符（`// TODO`、`...` 等）？
- [ ] id 命名是否符合 kebab-case？
- [ ] **type 是否固定为 "react"？（必须）**
- [ ] **language 是否固定为 "jsx"？（必须）**
- [ ] 是否仅在合适时机输出 artifact（交互式组件）？
- [ ] 代码是否完整可运行（包含完整的 import、state、JSX）？
- [ ] 标签前后的说明文字是否自然流畅？
- [ ] 修改场景是否正确复用相同的 id？

---

### 2.3 解析层：流式 XML 解析器

**职责**：实时解析 AI 输出的文本流，提取协议标签

#### 2.3.1 解析器常量定义

**标签常量**（参考 boltArtifact 和自定义渲染协议的最佳实践）：

```typescript
// lib/canvas-parser-constants.ts

/** Artifact 容器标签 */
export const ARTIFACT_TAG_OPEN = '<canvasArtifact';
export const ARTIFACT_TAG_CLOSE = '</canvasArtifact>';

/** 代码内容标签 */
export const CODE_TAG_OPEN = '<canvasCode';
export const CODE_TAG_CLOSE = '</canvasCode>';

/** 配置标签（可选，未来扩展） */
export const CONFIG_TAG_OPEN = '<canvasConfig>';
export const CONFIG_TAG_CLOSE = '</canvasConfig>';

/** 属性名称 */
export const ATTR_ID = 'id';
export const ATTR_TYPE = 'type';
export const ATTR_TITLE = 'title';
export const ATTR_LANGUAGE = 'language';

/** XML 转义字符映射 */
export const XML_ESCAPE_MAP: Record<string, string> = {
  '&lt;': '<',
  '&gt;': '>',
  '&amp;': '&',
  '&quot;': '"',
  '&#39;': "'",
};

/** 正则表达式 */
export const ATTR_REGEX = /(\w+)="([^"]*)"/g;  // 匹配属性: id="value"
export const TAG_END_REGEX = />/;              // 匹配标签结束符
```

**使用示例**：

```typescript
import { ARTIFACT_TAG_OPEN, CODE_TAG_OPEN } from './canvas-parser-constants';

// 检测 artifact 开始
if (input.slice(i).startsWith(ARTIFACT_TAG_OPEN)) {
  // 处理逻辑
}
```

**设计优势**：
- 集中管理所有标签字符串，便于统一修改
- 类型安全，避免拼写错误
- 符合参考文档中的最佳实践

#### 2.3.2 核心挑战

| 挑战 | 描述 | 解决方案 |
|------|------|----------|
| **流式传输** | 标签可能跨多个 chunk 被分割 | 维护全局缓冲区，累积完整文本 |
| **不完整标签** | `<canvasArti` 被截断 | 状态机记录解析位置，等待后续 chunk |
| **嵌套结构** | `<artifact><code>...` | 多级状态标志，跟踪嵌套层级 |
| **混合文本** | 标签前后有普通文字 | 区分 artifact 内外，分别处理 |
| **错误恢复** | AI 输出格式错误 | 超时检测，回退机制 |

#### 2.3.3 状态机设计

**解析器状态数据结构**：

```typescript
ParserState {
  // 解析位置
  position: number              // 当前解析到的字符位置

  // 嵌套状态标志
  insideArtifact: boolean       // 是否在 <canvasArtifact> 内
  insideCode: boolean           // 是否在 <canvasCode> 内
  insideConfig: boolean         // 是否在 <canvasConfig> 内

  // 当前正在构建的 artifact
  currentArtifact: {
    id: string                  // 从开始标签提取的 id
    type: CanvasType            // 从开始标签提取的 type
    title: string               // 从开始标签提取的 title
  }

  // 当前正在累积的代码
  currentCode: {
    language: CanvasLanguage    // 从 <canvasCode> 提取
    content: string             // 累积的代码内容
    startPosition: number       // 代码开始位置
  }

  // 当前配置（可选）
  currentConfig: {
    content: string             // 累积的配置 JSON
  }

  // 缓冲区
  fullContent: string           // 累积的完整文本

  // 消息上下文
  messageId: string             // 当前消息 ID
}
```

**状态转换图**：

```
[IDLE]
  ↓ 检测到 <canvasArtifact id="..." type="..." title="...">
  ├─ 提取属性 (id, type, title)
  ├─ 创建 currentArtifact
  ├─ 触发回调: onArtifactStart(metadata)
  └─ 进入状态: insideArtifact = true

[INSIDE_ARTIFACT]
  ↓ 检测到 <canvasCode language="...">
  ├─ 提取 language 属性
  ├─ 初始化 currentCode
  └─ 进入状态: insideCode = true

[INSIDE_CODE]
  ↓ 逐字符累积代码内容
  ├─ 跳过 XML 转义 (&lt; → <, &gt; → >)
  ├─ 保留原始格式（缩进、换行）
  └─ 累积到 currentCode.content

[INSIDE_CODE]
  ↓ 检测到 </canvasCode>
  ├─ 代码累积完成
  ├─ 触发回调: onCodeComplete(code)
  └─ 退出状态: insideCode = false

[INSIDE_ARTIFACT]
  ↓ 检测到 <canvasConfig>（可选）
  ├─ 初始化 currentConfig
  └─ 进入状态: insideConfig = true

[INSIDE_CONFIG]
  ↓ 累积配置 JSON
  └─ 检测到 </canvasConfig> → 退出

[INSIDE_ARTIFACT]
  ↓ 检测到 </canvasArtifact>
  ├─ 组装完整 artifact 对象
  ├─ 触发回调: onArtifactComplete(artifact)
  ├─ 重置 currentArtifact, currentCode
  └─ 退出状态: insideArtifact = false → [IDLE]
```

#### 2.3.4 解析流程详解

**核心策略**：保留原始标签，通过 Markdown 自定义渲染处理

**流式处理循环**：

```
每次接收新的 chunk 文本:

Step 1: 追加到缓冲区
  fullContent += newChunk

Step 2: 从上次位置继续解析
  从 state.position 开始扫描

Step 3: 状态机判断

  如果 !insideArtifact:
    ├─ 搜索 <canvasArtifact 起始位置
    ├─ 找到后尝试提取完整开始标签
    │   如果标签不完整（缺少 >）:
    │     └─ 等待下一个 chunk
    │   如果标签完整:
    │     ├─ 解析属性 (id="...", type="...", title="...")
    │     ├─ 创建 artifact 元数据并存储到状态管理
    │     ├─ 调用 onArtifactStart(metadata)
    │     └─ 设置 insideArtifact = true
    └─ 将标签之前的文本作为普通内容输出

  如果 insideArtifact && !insideCode:
    ├─ 搜索 <canvasCode 起始位置
    ├─ 找到后提取 language 属性
    ├─ 初始化代码累积器
    └─ 设置 insideCode = true

  如果 insideCode:
    ├─ 搜索 </canvasCode> 结束位置
    ├─ 累积标签之间的所有内容到 code.content
    ├─ 处理 XML 转义字符
    │   ├─ &lt; → <
    │   ├─ &gt; → >
    │   ├─ &amp; → &
    │   └─ &quot; → "
    ├─ 找到结束标签后:
    │   ├─ 更新状态管理中的代码内容
    │   ├─ 调用 onCodeComplete(code)
    │   └─ 设置 insideCode = false
    └─ 如果未找到，等待下一个 chunk

  如果 insideArtifact && !insideCode && !insideConfig:
    ├─ 搜索 <canvasConfig> 或 </canvasArtifact>
    ├─ 如果找到 <canvasConfig>:
    │   └─ 设置 insideConfig = true
    └─ 如果找到 </canvasArtifact>:
        ├─ 组装完整 artifact
        ├─ 调用 onArtifactComplete(artifact)
        ├─ 清空 currentArtifact, currentCode
        └─ 设置 insideArtifact = false

  如果 insideConfig:
    ├─ 累积配置内容
    └─ 搜索 </canvasConfig> 结束

Step 4: 更新解析位置
  state.position = 当前已处理到的位置

Step 5: 返回原始文本
  不进行任何替换，保留完整的 <canvasArtifact> 标签
  返回原始文本供 Markdown 渲染
```

#### 2.3.5 关键算法

**A. 标签匹配算法**

```
findTag(content, tagName, startPos):
  pattern = `<${tagName}([^>]*)>`     // 匹配开始标签和属性
  match = content.match(pattern, startPos)

  if match:
    return {
      found: true,
      startIndex: match.index,
      endIndex: match.index + match[0].length,
      attributes: parseAttributes(match[1])
    }
  else:
    return { found: false }
```

**B. 属性提取算法**

```
parseAttributes(attrString):
  // 输入: id="counter" type="react" title="计数器"
  // 输出: { id: "counter", type: "react", title: "计数器" }

  pattern = /(\w+)="([^"]*)"/g
  result = {}

  while (match = pattern.exec(attrString)):
    key = match[1]
    value = match[2]
    result[key] = value

  return result
```

**C. 内容提取算法**

```
extractContent(fullText, startTag, endTag, startPos):
  startIdx = fullText.indexOf(startTag, startPos)
  if startIdx === -1:
    return null  // 起始标签未找到

  contentStart = startIdx + startTag.length
  endIdx = fullText.indexOf(endTag, contentStart)

  if endIdx === -1:
    return { partial: true, content: fullText.substring(contentStart) }

  content = fullText.substring(contentStart, endIdx)
  return {
    complete: true,
    content: unescapeXML(content),
    endPosition: endIdx + endTag.length
  }
```

**D. XML 转义处理**

```
unescapeXML(text):
  return text
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
```

#### 2.3.6 回调机制

```typescript
ParserCallbacks {
  // Artifact 开始（检测到开始标签）
  onArtifactStart?: (metadata: {
    id: string
    type: CanvasType
    title: string
    messageId: string
  }) => void

  // 代码完成（检测到 </canvasCode>）
  onCodeComplete?: (code: {
    language: CanvasLanguage
    content: string
  }) => void

  // Artifact 完成（检测到 </canvasArtifact>）
  onArtifactComplete?: (artifact: {
    id: string
    type: CanvasType
    title: string
    code: {
      language: CanvasLanguage
      content: string
    }
    config?: any
    messageId: string
  }) => void

  // 解析错误
  onError?: (error: {
    message: string
    position: number
    context: string
  }) => void
}
```

#### 2.3.7 解析器输出处理

**核心策略**：保留原始标签，通过 Markdown 自定义渲染处理

```
原始 AI 输出（保持不变）:
  这是一个计数器组件：
  <canvasArtifact id="counter" type="react" title="计数器">
    <canvasCode language="jsx">...</canvasCode>
  </canvasArtifact>
  你可以点击按钮增加计数。

解析器行为:
  1. 检测到标签后，将 artifact 数据（id, title, code）存储到状态管理（useCanvasStore）
  2. 返回原始文本（不修改），保留完整的 <canvasArtifact> 标签
  3. Markdown 渲染时，rehype-raw 插件识别 <canvasArtifact> 标签
  4. 通过自定义组件配置直接渲染为 React 组件
```

**聊天框 Markdown 渲染实现**：

```typescript
// components/MessageMarkdown.tsx
import ReactMarkdown from 'react-markdown';
import rehypeRaw from 'rehype-raw';
import { useCanvasStore } from '../stores/canvas-store';

interface MessageMarkdownProps {
  content: string;
  messageId: string;
}

export function MessageMarkdown({ content, messageId }: MessageMarkdownProps) {
  return (
    <ReactMarkdown
      rehypePlugins={[rehypeRaw]}
      components={{
        // 自定义渲染 canvasArtifact 标签
        canvasartifact: ({ node, ...props }) => {
          const artifactId = props.id;
          const artifactTitle = props.title;

          // 从状态管理获取 artifact 数据
          const artifact = useCanvasStore(state =>
            state.getArtifact(messageId, artifactId)
          );

          if (!artifact) {
            return <div className="canvas-artifact-loading">加载中...</div>;
          }

          // 渲染为标题卡片（点击后在右侧编辑器打开）
          return (
            <CanvasTitleCard
              title={artifactTitle}
              artifactId={artifactId}
              messageId={messageId}
            />
          );
        }
      }}
    >
      {content}
    </ReactMarkdown>
  );
}

// 聊天框中的标题卡片组件
function CanvasTitleCard({ title, artifactId, messageId }: {
  title: string;
  artifactId: string;
  messageId: string;
}) {
  const { setActiveArtifactId, setIsCanvasVisible } = useCanvasStore();

  const handleClick = () => {
    // 在右侧编辑器中打开此 artifact
    setActiveArtifactId(artifactId);
    setIsCanvasVisible(true);
  };

  return (
    <div
      className="canvas-title-card"
      onClick={handleClick}
      style={{
        padding: '12px 16px',
        margin: '8px 0',
        backgroundColor: '#f3f4f6',
        borderRadius: '8px',
        cursor: 'pointer',
        borderLeft: '4px solid #3b82f6',
        transition: 'all 0.2s'
      }}
    >
      <div className="flex items-center gap-2">
        <span className="text-2xl">📦</span>
        <span className="font-medium text-gray-900">{title}</span>
        <span className="text-xs text-gray-500 ml-auto">
          点击查看代码 →
        </span>
      </div>
    </div>
  );
}
```

**优势对比**：

| 方案 | 占位符替换（旧） | Markdown 自定义渲染（新） |
|------|-----------------|------------------------|
| 字符串操作 | ✅ 需要替换 | ❌ 无需替换 |
| 渲染方式 | 检测 `__canvasArtifact__` class | rehype-raw 直接识别自定义标签 |
| 聊天框显示 | 完整代码卡片 | 仅标题卡片 |
| 代码显示位置 | 混在聊天流中 | 右侧独立编辑器 |
| 代码复杂度 | 高（需要正则替换、占位符生成） | 低（仅配置 components） |
| 可维护性 | 差（替换逻辑分散） | 好（集中在 Markdown 配置） |
| 流式更新 | 需要重新替换 | 状态变化自动触发重渲染 |

---

### 2.4 状态管理层：Canvas 数据

**职责**:管理所有 Canvas Artifact 的状态

#### 2.4.1 方案选择

| 方案 | 优点 | 缺点 | 推荐 |
|------|------|------|------|
| React Hook (useState) | 简单，无依赖 | 跨组件共享困难 | ⚠️ 适合小型应用 |
| Zustand | 轻量，全局共享 | 需要额外依赖 | ✅ 推荐 |
| Context API | React 原生 | 性能问题，嵌套复杂 | ❌ 不推荐 |

**推荐方案**: 使用 Custom Hook + Map

#### 2.4.2 Hook 接口设计

```typescript
useCanvasArtifacts() {
  // 状态
  artifacts: Map<artifactId, CanvasArtifact>
  activeArtifactId: string | null
  isCanvasVisible: boolean

  // 核心方法
  createArtifact(data: ArtifactMetadata): void
    // 创建新 artifact（检测到 <canvasArtifact>）

  startCode(id: string, language: CanvasLanguage): void
    // 开始代码流式接收（检测到 <canvasCode>）

  appendCodeChunk(id: string, chunk: string): void
    // 追加代码片段（流式累积）

  endCode(id: string, fullContent: string): void
    // 完成代码接收（检测到 </canvasCode>）

  setConfig(id: string, config: any): void
    // 设置配置（检测到 <canvasConfig>）

  completeArtifact(id: string): void
    // 完成 artifact（检测到 </canvasArtifact>）

  updateArtifact(id: string, updates: Partial<CanvasArtifact>): void
    // 更新 artifact 属性

  deleteArtifact(id: string): void
    // 删除 artifact

  setActiveArtifactId(id: string | null): void
    // 切换当前激活的 artifact

  setIsCanvasVisible(visible: boolean): void
    // 显示/隐藏 Canvas 面板

  getArtifact(id: string): CanvasArtifact | undefined
    // 获取单个 artifact

  getArtifactsByMessage(messageId: string): CanvasArtifact[]
    // 获取消息的所有 artifacts
}
```

#### 2.4.3 数据存储结构

```typescript
// 全局状态示例
{
  artifacts: Map {
    'counter-app' => {
      id: 'counter-app',
      type: 'react',
      title: '计数器应用',
      code: {
        language: 'tsx',
        content: 'import React...'
      },
      config: { autoExecute: true },
      status: 'ready',
      isStreaming: false,
      messageId: 'msg-123',
      sessionId: 'session-456',
      currentVersion: 1,
      createdAt: Date('2025-12-24T10:00:00Z'),
      updatedAt: Date('2025-12-24T10:05:00Z')
    },
    'todo-list' => {
      id: 'todo-list',
      type: 'react',
      title: '待办列表',
      ...
    }
  },
  activeArtifactId: 'counter-app',
  isCanvasVisible: true
}
```

#### 2.4.4 状态更新流程

```
解析器回调 → Hook 方法 → 状态更新 → UI 重新渲染

onArtifactStart(metadata)
  ↓
createArtifact({ id, type, title, messageId })
  ↓
artifacts.set(id, {
  id, type, title,
  status: 'creating',
  isStreaming: true,
  ...
})
  ↓
UI: 显示 Artifact 卡片骨架屏

onCodeComplete({ language, content })
  ↓
endCode(id, content)
  ↓
artifacts.get(id).code = { language, content }
  ↓
UI: 代码内容填充到卡片

onArtifactComplete(artifact)
  ↓
completeArtifact(id)
  ↓
artifacts.get(id).status = 'ready'
artifacts.get(id).isStreaming = false
  ↓
UI: 卡片变为可交互状态

用户点击"打开 Canvas"
  ↓
setActiveArtifactId(id)
setIsCanvasVisible(true)
  ↓
CanvasPanel 显示并加载 artifact 数据
```

#### 2.4.5 与解析器的集成

```typescript
// 在流式消息处理中设置解析器回调

const { createArtifact, endCode, completeArtifact } = useCanvasArtifacts();

parserRef.current.setCallbacks({
  onArtifactStart: (metadata) => {
    createArtifact({
      id: metadata.id,
      type: metadata.type,
      title: metadata.title,
      messageId: currentMessageId,
      sessionId: currentSessionId,
    });
  },

  onCodeComplete: ({ language, content }) => {
    endCode(currentArtifactId, content);
  },

  onArtifactComplete: (artifact) => {
    completeArtifact(artifact.id);
  }
});
```

---

### 2.5 集成层:消息处理

**职责**: 将解析器集成到现有的消息流处理中

#### 2.5.1 集成关键点

```typescript
// useSendMessage Hook 中的集成步骤

Step 1: 初始化解析器
  const parserRef = useRef(new CanvasArtifactParser());

Step 2: 设置回调（关联状态管理）
  parserRef.current.setCallbacks({
    onArtifactStart: createArtifact,
    onCodeComplete: endCode,
    onArtifactComplete: completeArtifact,
  });

Step 3: 累积完整内容
  let fullContent = '';

Step 4: 流式接收
  for each chunk in stream:
    fullContent += chunk.content

Step 5: 实时解析
  const parsedText = parserRef.current.parse(messageId, fullContent);
  // parsedText: Artifact 标签被替换为占位符的纯文本
  // 解析器内部已触发回调，更新了 Canvas 状态

Step 6: 更新消息显示
  updateMessageContent(messageId, parsedText);
```

#### 2.5.2 与现有架构的集成点

```
现有 Hook                    新增内容/修改
─────────────                ─────────────────
useChatMessages              不需要修改
  └─ messages: Message[]     （继续管理消息列表）

useSendMessage               ✅ 集成解析器
  ├─ sendMessage()           ├─ 初始化 CanvasArtifactParser
  │                          ├─ 设置 callbacks
  │                          └─ 在 chunk 循环中调用 parser.parse()
  └─ streamResponse()

useSessionManager            不需要修改
  └─ sessions, activeSession （继续管理会话）

新增：
useCanvasArtifacts           ✅ Canvas 状态管理
  ├─ artifacts: Map
  ├─ activeArtifactId
  ├─ isCanvasVisible
  └─ createArtifact(), endCode(), completeArtifact(), ...
```

#### 2.5.3 完整数据流向

```
LLM API Response (chunk)
  ↓
useSendMessage 接收
  ↓
fullContent 累积
  fullContent += chunk.content
  ↓
CanvasArtifactParser.parse(messageId, fullContent)
  ├─ 检测 <canvasArtifact> 标签
  ├─ 提取属性和代码
  ├─ 触发回调
  │   ├─ onArtifactStart → useCanvasArtifacts.createArtifact()
  │   ├─ onCodeComplete → useCanvasArtifacts.endCode()
  │   └─ onArtifactComplete → useCanvasArtifacts.completeArtifact()
  └─ 返回纯文本（标签替换为占位符）
  ↓
updateMessageContent(messageId, parsedText)
  ↓
UI 渲染
  ├─ MessageBubble 显示纯文本
  ├─ MarkdownRenderer 检测占位符
  │   └─ 渲染 CanvasArtifactCard 组件
  └─ CanvasPanel 显示编辑器 + 预览
```

#### 2.5.4 错误处理

```typescript
// 解析错误处理

parserRef.current.setCallbacks({
  // ... 其他回调

  onError: (error) => {
    console.error('Canvas 解析错误:', error);

    // 显示错误提示
    showToast({
      type: 'error',
      message: '无法解析代码组件，请检查格式',
    });

    // 降级处理：显示原始文本
    updateMessageContent(messageId, fullContent);
  }
});
```

---

### 2.6 渲染层：UI 组件

**职责**: 提供可视化界面展示和编辑 Canvas Artifacts

#### 2.6.1 组件层次结构

```
app/page.tsx (主页面)
  ├─ SessionSidebar (会话列表)
  │   └─ SessionList
  │
  ├─ ChatArea (聊天区域)
  │   ├─ MessageList
  │   │   └─ MessageBubble
  │   │       ├─ MessageMarkdown ✨
  │   │       │   ├─ [普通 Markdown 内容]
  │   │       │   └─ canvasartifact 标签
  │   │       │       → 渲染为 CanvasTitleCard (仅显示标题)
  │   │       └─ ToolCallDisplay
  │   │
  │   └─ ChatInput
  │
  └─ CanvasPanel (右侧编辑面板，默认隐藏)
      ├─ CanvasPanelHeader
      │   ├─ 标题 + 版本号
      │   └─ 关闭按钮 [✕]
      │
      ├─ CodeEditorPanel (代码编辑器)
      │   ├─ LanguageBadge (jsx)
      │   ├─ MonacoEditor (代码编辑器)
      │   └─ StatusBar (行号、字数统计)
      │
      ├─ CodePreviewPanel (预览区域)
      │   ├─ TabBar
      │   │   ├─ [预览]
      │   │   ├─ [控制台]
      │   │   └─ [错误]
      │   ├─ PreviewIframe (代码执行)
      │   ├─ ConsoleOutput (console.log 输出)
      │   └─ ErrorDisplay (错误信息展示)
      │
      └─ CanvasFooter
          └─ 状态信息（创建时间、代码行数、字符数）
```

#### 2.6.2 组件职责划分

| 组件 | 职责 | 输入 Props | 输出事件 |
|------|------|-----------|---------|
| **MessageMarkdown** | Markdown 渲染器，识别 canvasArtifact 标签 | `content`, `messageId` | - |
| **CanvasTitleCard** | 在聊天框中显示 artifact 标题卡片 | `title`, `artifactId`, `messageId` | `onClick: () => void` |
| **CanvasPanel** | 右侧编辑和预览面板容器 | `activeArtifact`, `isVisible` | `onClose: () => void` |
| **CodeEditorPanel** | 代码编辑器区域 | `code`, `language` | `onChange: (code) => void` |
| **MonacoEditor** | Monaco 编辑器封装 | `code`, `language`, `theme` | `onChange: (value) => void` |
| **CodePreviewPanel** | 预览区域容器 | `artifact` | - |
| **PreviewIframe** | iframe 执行环境 | `code`, `type` | `onExecute: (result) => void` |
| **ConsoleOutput** | 控制台输出 | `logs: string[]` | - |
| **ErrorDisplay** | 错误展示 | `error`, `stack` | - |

#### 2.6.3 关键交互流程

##### A. 用户打开 Canvas 面板

```
用户在 MessageBubble 点击"在 Canvas 中打开"
  ↓
触发 onClick 事件
  ↓
调用 setActiveArtifactId(artifact.id)
  ↓
调用 setIsCanvasVisible(true)
  ↓
CanvasPanel 显示（动画滑入）
  ↓
加载 artifact 数据到编辑器和预览区
```

##### B. 用户编辑代码

```
用户在 MonacoEditor 输入
  ↓
触发 onChange 事件
  ↓
更新 artifact.code.content
  ↓
防抖 500ms
  ↓
触发预览刷新
  ↓
PreviewIframe 重新执行代码
```

##### C. 用户点击"运行"

```
用户点击"运行"按钮
  ↓
PreviewIframe 重新加载
  ↓
Babel 转译代码
  ↓
React 渲染组件
  ↓
捕获 console.log
  ↓
显示到 ConsoleOutput 面板
  ↓
如果有错误
  ↓
捕获错误信息
  ↓
显示到 ErrorDisplay 面板
```

##### D. 用户复制代码

```
用户点击"复制"按钮
  ↓
调用 navigator.clipboard.writeText(code)
  ↓
显示 Toast 提示: "代码已复制到剪贴板"
```

##### E. 用户下载代码

```
用户点击"下载"按钮
  ↓
根据 type 确定文件扩展名
  (react → .jsx, html → .html)
  ↓
生成 Blob 对象
  const blob = new Blob([code], { type: 'text/plain' })
  ↓
创建下载链接
  const url = URL.createObjectURL(blob)
  ↓
触发下载
  文件名: {artifact.title}.{extension}
```

#### 2.6.3 关键交互流程

##### A. AI 生成组件并在聊天框显示标题卡片

```
AI 输出 canvasArtifact 标签
  ↓
解析器检测标签，提取 id 和 title，存储到状态管理
  ↓
Markdown 渲染器识别 <canvasArtifact> 标签
  ↓
渲染为 CanvasTitleCard（仅显示 title）
  ↓
用户看到：📦 计数器组件 (点击查看代码 →)
```

##### B. 用户点击标题卡片打开右侧编辑器

```
用户点击 CanvasTitleCard
  ↓
触发 onClick 事件
  ↓
调用 setActiveArtifactId(artifact.id)
调用 setIsCanvasVisible(true)
  ↓
右侧 CanvasPanel 滑入显示
  ↓
从状态管理加载 artifact.code.content 到编辑器
  ↓
同时加载预览区域，执行代码并显示结果
```

##### C. 用户在编辑器中修改代码

```
用户在 MonacoEditor 输入
  ↓
触发 onChange 事件
  ↓
更新 artifact.code.content
  ↓
防抖 500ms
  ↓
触发预览刷新
  ↓
PreviewIframe 重新执行代码
```

---

### 2.7 执行层：代码运行

**职责**: 在安全的沙箱中执行用户/AI 生成的代码

#### 2.7.1 技术选型

| 方案 | 优点 | 缺点 | 适用场景 |
|------|------|------|---------|
| iframe + Babel | 完全隔离，支持 React/JSX | 需要 CDN，转译较慢 | ✅ React, JSX |
| iframe + 原生 | 快速，无依赖 | 不支持 JSX | HTML, JS |
| Web Worker | 不阻塞主线程 | 无 DOM 访问 | 纯计算任务 |
| VM2/isolated-vm | 服务端执行 | 需要后端，安全风险 | Node.js 代码 |

**推荐**: **iframe + Babel**（客户端转译）

#### 2.7.2 执行流程

```
1. 构建完整 HTML 文档
  ├─ 注入 React CDN (UMD)
  ├─ 注入 ReactDOM CDN
  ├─ 注入 Babel Standalone
  ├─ 注入 TailwindCSS CDN（可选）
  └─ 包装用户代码

2. 代码转译
  ├─ Babel 转译 JSX → JavaScript
  ├─ 转换 ES6 imports → 全局变量引用
  └─ 错误处理（语法错误）

3. 注入 iframe
  ├─ 使用 srcdoc 属性
  └─ 设置 sandbox 安全限制

4. 执行代码
  ├─ ReactDOM.createRoot()
  ├─ root.render(<Component />)
  ├─ 捕获 console.log
  └─ 捕获运行时错误

5. 结果通信
  ├─ iframe → parent: postMessage
  ├─ 传递 { type: 'console', data: [...] }
  └─ 传递 { type: 'error', error: '...' }
```

#### 2.7.3 HTML 模板结构

```html
<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">

  <!-- React 核心库 -->
  <script crossorigin src="https://unpkg.com/react@18/umd/react.production.min.js"></script>
  <script crossorigin src="https://unpkg.com/react-dom@18/umd/react-dom.production.min.js"></script>

  <!-- Babel Standalone (JSX 转译) -->
  <script src="https://unpkg.com/@babel/standalone/babel.min.js"></script>

  <!-- TailwindCSS CDN（可选） -->
  <script src="https://cdn.tailwindcss.com"></script>

  <!-- 基础样式 -->
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body { font-family: system-ui, -apple-system, sans-serif; }
    #root { width: 100%; height: 100vh; }
  </style>
</head>
<body>
  <div id="root"></div>

  <script type="text/babel">
    // 解构 React hooks
    const { useState, useEffect, useRef, useMemo, useCallback } = React;

    // === 用户代码注入点 ===
    ${transformedUserCode}
    // === 结束 ===

    // 渲染逻辑
    const root = ReactDOM.createRoot(document.getElementById('root'));
    const Component = typeof exports !== 'undefined' ? exports.default : App;
    root.render(<Component />);

    // 错误捕获
    window.onerror = (msg, url, line, col, error) => {
      window.parent.postMessage({
        type: 'error',
        error: msg,
        stack: error?.stack,
        line: line,
        col: col
      }, '*');
      return true; // 阻止默认错误处理
    };

    // Promise rejection 捕获
    window.onunhandledrejection = (event) => {
      window.parent.postMessage({
        type: 'error',
        error: event.reason?.message || event.reason,
        stack: event.reason?.stack
      }, '*');
    };

    // 劫持 console
    ['log', 'info', 'warn', 'error'].forEach(level => {
      const original = console[level];
      console[level] = (...args) => {
        original(...args);
        window.parent.postMessage({
          type: 'console',
          level: level,
          args: args.map(arg =>
            typeof arg === 'object' ? JSON.stringify(arg, null, 2) : String(arg)
          )
        }, '*');
      };
    });
  </script>
</body>
</html>
```

#### 2.7.4 沙箱安全配置

```html
<iframe
  srcDoc={htmlTemplate}
  sandbox="allow-scripts allow-same-origin allow-modals"
  style={{ width: '100%', height: '100%', border: 'none' }}
  title="Canvas Preview"
/>
```

**sandbox 属性说明**：

| 属性 | 说明 | 是否启用 |
|------|------|---------|
| `allow-scripts` | 允许 JavaScript 执行 | ✅ 必需 |
| `allow-same-origin` | 允许访问 DOM（React 渲染需要） | ✅ 必需 |
| `allow-modals` | 允许 alert/confirm 弹窗 | ✅ 启用 |
| `allow-top-navigation` | 允许跳转父页面 | ❌ 禁止 |
| `allow-forms` | 允许表单提交 | ❌ 禁止 |
| `allow-popups` | 允许打开新窗口 | ❌ 禁止 |

#### 2.7.5 性能优化策略

##### 1. 代码缓存

```typescript
// 缓存已转译的代码
const codeCache = new Map<string, string>();

function getCachedCode(code: string): string {
  const hash = hashCode(code); // 计算哈希
  if (codeCache.has(hash)) {
    return codeCache.get(hash)!;
  }
  const transpiled = transformCode(code);
  codeCache.set(hash, transpiled);
  return transpiled;
}
```

##### 2. 防抖执行

```typescript
// 用户编辑时，300ms 防抖后执行
const debouncedExecute = useMemo(
  () => debounce((code) => {
    executeCode(code);
  }, 300),
  []
);
```

##### 3. 懒加载 Babel

```typescript
// 首次需要时才加载 Babel CDN
let babelLoaded = false;

async function ensureBabel() {
  if (babelLoaded) return;

  await loadScript('https://unpkg.com/@babel/standalone/babel.min.js');
  babelLoaded = true;
}
```

##### 4. Web Worker 转译（高级优化）

```typescript
// 将 Babel 转译放到 Worker，不阻塞主线程
const worker = new Worker('/workers/babel-worker.js');

worker.postMessage({ code: userCode });
worker.onmessage = (e) => {
  const { transpiledCode } = e.data;
  executeInIframe(transpiledCode);
};
```

#### 2.7.6 错误处理

##### 1. 语法错误

```
Babel 转译失败
  ↓
在预览区显示友好的错误信息
  ↓
ErrorDisplay 组件:
  "语法错误：第 15 行缺少闭合标签 </div>"
  ↓
高亮错误行号（编辑器中标记）
```

##### 2. 运行时错误

```
代码执行抛出异常
  ↓
window.onerror 捕获
  ↓
通过 postMessage 发送到父窗口
  ↓
ErrorDisplay 显示:
  - 错误消息
  - 错误堆栈
  - 发生错误的行号
  ↓
提供"让 AI 修复"按钮（可选）
```

##### 3. 超时保护

```typescript
// 5秒未响应 → 终止执行
let executionTimeout: NodeJS.Timeout;

function executeCode(code: string) {
  clearTimeout(executionTimeout);

  executionTimeout = setTimeout(() => {
    showError('代码执行超时（5秒），可能存在死循环');
    reloadIframe(); // 强制重新加载 iframe
  }, 5000);
}

// 执行成功后清除超时
window.addEventListener('message', (event) => {
  if (event.data.type === 'ready') {
    clearTimeout(executionTimeout);
  }
});
```

##### 4. CDN 资源加载失败

```
检测 CDN 不可用
  ↓
降级处理:
  - 显示纯文本代码
  - 提示用户: "无法加载依赖，请检查网络"
  ↓
或使用备用 CDN:
  Primary: https://unpkg.com/react
  Fallback: https://cdn.jsdelivr.net/npm/react
```

---

### 2.8 持久化层：数据存储

**职责**: 保存 Canvas Artifact 到数据库，支持历史查看和恢复

#### 2.8.1 数据库设计

```sql
-- artifacts 表
CREATE TABLE IF NOT EXISTS artifacts (
  id TEXT PRIMARY KEY,              -- artifact.id (kebab-case)
  session_id TEXT NOT NULL,         -- 关联会话
  message_id TEXT,                  -- 关联消息
  type TEXT NOT NULL,               -- react/html/javascript
  title TEXT NOT NULL,              -- 标题
  language TEXT NOT NULL,           -- tsx/jsx/html
  code TEXT NOT NULL,               -- 完整代码
  config TEXT,                      -- JSON 序列化的配置
  status TEXT NOT NULL,             -- 状态 (ready/error)
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,

  FOREIGN KEY (session_id) REFERENCES sessions(id) ON DELETE CASCADE
);

-- 索引
CREATE INDEX idx_artifacts_session ON artifacts(session_id);
CREATE INDEX idx_artifacts_message ON artifacts(message_id);
CREATE INDEX idx_artifacts_created ON artifacts(created_at DESC);

-- 版本历史表（可选功能）
CREATE TABLE IF NOT EXISTS artifact_versions (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  artifact_id TEXT NOT NULL,
  version INTEGER NOT NULL,
  code TEXT NOT NULL,
  description TEXT,                 -- 变更说明
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,

  FOREIGN KEY (artifact_id) REFERENCES artifacts(id) ON DELETE CASCADE,
  UNIQUE(artifact_id, version)
);

-- 版本索引
CREATE INDEX idx_versions_artifact ON artifact_versions(artifact_id, version DESC);
```

#### 2.8.2 API 设计

```typescript
// GET /api/artifacts?session_id=xxx
// 获取会话的所有 Artifacts
Request: { sessionId: string }
Response: {
  artifacts: CanvasArtifact[]
}

// POST /api/artifacts
// 创建新 Artifact
Request: {
  sessionId: string
  messageId: string
  id: string
  type: CanvasType
  title: string
  code: { language, content }
  config?: any
}
Response: {
  id: string
  ...artifact
}

// PATCH /api/artifacts/:id
// 更新 Artifact
Request: {
  code?: { language, content }
  config?: any
  status?: CanvasStatus
}
Response: {
  success: boolean
}

// DELETE /api/artifacts/:id
// 删除 Artifact
Response: {
  success: boolean
}

// GET /api/artifacts/:id/versions
// 获取版本历史（可选功能）
Response: {
  versions: Array<{
    version: number
    code: string
    description: string
    createdAt: Date
  }>
}

// POST /api/artifacts/:id/versions
// 创建新版本（用户手动编辑后）
Request: {
  code: string
  description?: string
}
Response: {
  version: number
}
```

#### 2.8.3 数据同步策略

##### 1. 创建时保存

```
onArtifactComplete 回调触发
  ↓
保存到数据库
  POST /api/artifacts
  ↓
返回保存成功
```

##### 2. 用户编辑时自动保存

```
MonacoEditor onChange 事件
  ↓
防抖 3 秒
  ↓
自动保存到数据库
  PATCH /api/artifacts/:id
  ↓
显示保存状态提示: "已自动保存"
```

##### 3. 会话切换时加载

```
用户切换会话
  ↓
调用 selectSession(sessionId)
  ↓
加载会话的所有 Artifacts
  GET /api/artifacts?session_id=xxx
  ↓
填充到 artifacts Map
```

##### 4. 离线支持（可选）

```
使用 IndexedDB 作为本地缓存
  ↓
在线时:
  - 优先保存到服务器
  - 同步到 IndexedDB
  ↓
离线时:
  - 保存到 IndexedDB
  - 标记为"待同步"
  ↓
恢复在线后:
  - 检测"待同步"数据
  - 批量上传到服务器
```

#### 2.8.4 数据序列化

##### 保存到数据库前

```typescript
// CanvasArtifact → DB Record
const dbRecord = {
  id: artifact.id,
  session_id: artifact.sessionId,
  message_id: artifact.messageId,
  type: artifact.type,
  title: artifact.title,
  language: artifact.code.language,
  code: artifact.code.content,        // 提取 content
  config: JSON.stringify(artifact.config || {}),  // 序列化 config
  status: artifact.status,
  created_at: artifact.createdAt.toISOString(),
  updated_at: artifact.updatedAt.toISOString(),
};

await db.run(`
  INSERT INTO artifacts (...)
  VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
`, Object.values(dbRecord));
```

##### 从数据库加载后

```typescript
// DB Record → CanvasArtifact
const artifact: CanvasArtifact = {
  id: dbRecord.id,
  type: dbRecord.type as CanvasType,
  title: dbRecord.title,
  code: {
    language: dbRecord.language as CanvasLanguage,
    content: dbRecord.code
  },
  config: JSON.parse(dbRecord.config || '{}'),
  status: dbRecord.status as CanvasStatus,
  isStreaming: false,
  messageId: dbRecord.message_id,
  sessionId: dbRecord.session_id,
  currentVersion: 1, // 或从 versions 表查询
  createdAt: new Date(dbRecord.created_at),
  updatedAt: new Date(dbRecord.updated_at),
};
```

#### 2.8.5 版本管理（可选功能）

```typescript
// 用户手动编辑代码后，保存为新版本

async function saveNewVersion(artifactId: string, newCode: string) {
  // 1. 获取当前最高版本号
  const maxVersion = await db.get(`
    SELECT MAX(version) as max FROM artifact_versions
    WHERE artifact_id = ?
  `, [artifactId]);

  const nextVersion = (maxVersion?.max || 0) + 1;

  // 2. 插入新版本
  await db.run(`
    INSERT INTO artifact_versions (artifact_id, version, code, description)
    VALUES (?, ?, ?, ?)
  `, [artifactId, nextVersion, newCode, '用户编辑']);

  // 3. 更新主表的 updated_at
  await db.run(`
    UPDATE artifacts
    SET code = ?, updated_at = CURRENT_TIMESTAMP
    WHERE id = ?
  `, [newCode, artifactId]);

  return nextVersion;
}

// 查看版本历史
async function getVersionHistory(artifactId: string) {
  return await db.all(`
    SELECT version, code, description, created_at
    FROM artifact_versions
    WHERE artifact_id = ?
    ORDER BY version DESC
  `, [artifactId]);
}

// 回退到指定版本
async function rollbackToVersion(artifactId: string, version: number) {
  const versionRecord = await db.get(`
    SELECT code FROM artifact_versions
    WHERE artifact_id = ? AND version = ?
  `, [artifactId, version]);

  if (!versionRecord) {
    throw new Error('版本不存在');
  }

  await db.run(`
    UPDATE artifacts
    SET code = ?, updated_at = CURRENT_TIMESTAMP
    WHERE id = ?
  `, [versionRecord.code, artifactId]);
}
```

---

### 2.9 功能流程图

#### 2.9.1 标题卡片创建与展示

**功能说明**：
- AI 输出特定格式的 XML 标签后，系统自动识别并创建标题卡片
- 标题卡片在聊天消息流中以嵌入式组件形式展示
- 支持流式生成，标题随 AI 输出逐步显示

**用户界面元素**：
- 图标（📦）
- 标题文本（canvasArtifact.title）
- 提示文字："点击查看代码 →"

**交互行为**：
- 点击卡片：在右侧编辑器打开并显示完整代码
- 鼠标悬停：高亮提示可点击

#### 2.9.2 代码编辑与预览

**功能说明**：
- 右侧面板提供代码编辑器和预览区域
- 用户手动修改代码后，预览区域自动更新
- 支持代码格式化、行号显示

**编辑器功能**：
- 语法高亮（JSX/JavaScript）
- 自动缩进
- 括号匹配
- 行号显示

**实时预览**：
- 代码修改后自动编译和渲染
- 编译错误时显示错误信息
- 运行时错误捕获和展示

#### 2.9.3 版本管理

**功能说明**：
- 每次 AI 生成新代码时，自动创建新版本
- 版本号自动递增（v1, v2, v3...）
- 保留历史版本记录

**版本识别规则**：
- **新建卡片**：AI 使用新的 `id`，版本从 v1 开始
- **修改卡片**：AI 复用相同的 `id`，版本号自动 +1

**用户操作**：
- 查看当前版本号（在编辑器标题栏显示）
- （未来）查看版本历史列表
- （未来）回退到历史版本

#### 2.9.4 Canvas 编辑面板

**布局结构**：
```
┌──────────────────────────────────┐
│ 头部                              │
│ 📦 计数器组件 v2         [✕]      │
├──────────────┬───────────────────┤
│ 代码编辑器    │    实时预览区域     │
│              │                   │
│              │                   │
├──────────────┴───────────────────┤
│ 底部状态栏                        │
│ 78 行 · 1234 字符 · 无错误        │
└──────────────────────────────────┘
```

**面板操作**：
- 点击 X 关闭面板
- 编辑器和预览区域并排显示（固定布局）

#### 2.9.5 代码执行与预览

**执行环境**：
- 使用 iframe 沙箱隔离
- 注入 React、ReactDOM、Babel Standalone
- 自动加载 TailwindCSS 和 lucide-react

**执行流程**：
1. 用户代码通过 Babel 转换 JSX
2. 将 ES6 import 转换为全局变量引用
3. 注入 HTML 模板，包含所有依赖
4. 在 iframe 中加载并执行
5. 渲染组件到预览区域

**错误处理**：
- 编译错误：显示语法错误位置和原因
- 运行时错误：捕获并显示错误堆栈
- 超时保护：防止无限循环

---

## 3. 协议设计

### 3.1 XML 标签协议

#### 3.1.1 基本格式

```xml
<canvasArtifact id="唯一标识" type="react" title="组件标题">
  <canvasCode language="jsx">
    组件代码（JSX）
  </canvasCode>
</canvasArtifact>
```

#### 3.1.2 属性规范

| 属性 | 必填 | 格式 | 说明 | 示例 |
|------|------|------|------|------|
| `id` | ✅ | kebab-case | artifact 唯一标识，修改时必须复用 | `counter`, `todo-list` |
| `type` | ✅ | "react" | artifact 类型，当前仅支持 react | `react` |
| `title` | ✅ | 文本 | artifact 显示标题 | `计数器组件`, `待办事项列表` |
| `language` | ✅ | "jsx" | 代码语言（canvasCode 子标签的属性） | `jsx` |

**ID 命名规则**：
- 使用小写字母和连字符
- 具有语义性，描述组件用途
- 多个单词用 `-` 连接
- 示例：`user-profile`, `image-gallery`, `login-form`

#### 3.1.3 代码内容规范

**必须遵守**：

1. **必须包含 default export**
   ```jsx
   export default function MyComponent() { ... }
   ```

2. **只允许使用预定义依赖**
   - `react` - React 核心库（useState, useEffect 等）
   - `lucide-react` - 图标库
   - TailwindCSS - 样式（自动注入，无需 import）

3. **Import 格式要求**
   ```jsx
   import React, { useState, useEffect } from 'react';
   import { Icon1, Icon2 } from 'lucide-react';
   ```

**严格禁止**：

- ❌ 占位符代码：`// TODO`, `...`, `<!-- 实现省略 -->`
- ❌ 外部 API 调用：`fetch()`, `axios` （除非明确说明）
- ❌ 多文件导入：`import './styles.css'`
- ❌ Node.js 模块：`fs`, `path` 等
- ❌ 不安全的代码：`eval()`, `innerHTML` 等

### 3.2 版本管理协议

#### 3.2.1 版本递增规则

| 场景 | AI 操作 | 系统行为 | 版本变化 |
|------|---------|----------|----------|
| 用户：创建计数器 | 输出 `id="counter"` | 创建新卡片 | v1 |
| 用户：添加重置按钮 | 输出 `id="counter"`（复用） | 检测到相同 ID，创建新版本 | v1 → v2 |
| 用户：改变样式 | 输出 `id="counter"`（复用） | 继续递增版本 | v2 → v3 |
| 用户：创建新的登录表单 | 输出 `id="login-form"`（新 ID） | 创建全新卡片 | v1 |

#### 3.2.2 AI Prompt 要求

AI 必须在 System Prompt 中接收以下指令：

```
当用户要求修改已存在的组件时，你必须：
1. 复用相同的 id 属性
2. 保持 title 一致（除非用户明确要求修改）
3. 输出完整的新代码（不是 diff）

示例：
用户："给计数器添加重置按钮"
你应该输出：
<canvasArtifact id="counter" type="react" title="计数器组件">
  <canvasCode language="jsx">
    [完整的新代码，包含重置按钮]
  </canvasCode>
</canvasArtifact>
```

### 3.3 数据流协议

#### 3.3.1 创建流程

```
AI 开始输出 → 检测到 <canvasArtifact id="..." type="react" title="...">
                ↓
            创建 artifact 骨架（状态：creating）
                ↓
            在消息中通过 Markdown 自定义渲染显示加载状态
                ↓
            检测到 <canvasCode language="jsx">
                ↓
            开始累积代码内容
                ↓
            检测到 </canvasCode>
                ↓
            检测到 </canvasArtifact>
                ↓
            完成 artifact（状态：ready）
                ↓
            Markdown 渲染器更新显示为可交互的 artifact 组件
```

#### 3.3.2 状态定义

| 状态 | 说明 | 用户看到的效果 |
|------|------|----------------|
| `creating` | artifact 正在创建，代码未完整 | 骨架屏 + 加载动画（通过 Markdown 自定义组件） |
| `ready` | artifact 已完成，可以打开 | 完整 artifact UI，可交互 |
| `executing` | 代码正在执行（预览中） | 预览区域显示加载状态 |
| `error` | 执行出错 | 显示错误信息 |

#### 3.3.3 Markdown 自定义渲染协议

**核心设计理念**：
- **不使用 HTML 占位符**，而是通过 Markdown 渲染器的自定义组件功能直接渲染
- 解析器检测到 `<canvasArtifact>` 标签后，将数据存储到状态管理中
- 原始文本保留标签（不替换），Markdown 渲染时通过 rehype-raw 插件识别并转换为 React 组件

**实现方式**：

```typescript
// Markdown 渲染器配置
<ReactMarkdown
  rehypePlugins={[rehypeRaw]}
  components={{
    // 自定义渲染 canvasArtifact 标签
    canvasartifact: ({ node, ...props }) => {
      const artifactId = props.id;
      const messageId = getCurrentMessageId();
      const artifact = useCanvasStore(state =>
        state.getArtifact(messageId, artifactId)
      );

      return <CanvasArtifactCard artifact={artifact} />;
    }
  }}
>
  {content}
</ReactMarkdown>
```

**优势**：
- 无需字符串替换，保留原始标签结构
- 渲染逻辑集中在 Markdown 组件配置中
- 支持流式更新（状态变化自动触发重渲染）

---

## 4. 技术约束与限制

### 4.1 功能限制

| 限制项 | 原因 | 影响 |
|--------|------|------|
| **仅支持单文件组件** | 简化架构，降低复杂度 | 无法拆分多个文件，所有代码必须在一个组件中 |
| **仅支持 React + JSX** | 执行环境仅配置 React 依赖 | 无法使用 Vue、Angular、TypeScript 等 |
| **type 固定为 "react"** | 当前版本唯一支持的类型 | 不支持纯 HTML、纯 JavaScript |
| **language 固定为 "jsx"** | 当前版本唯一支持的语言 | 不支持 tsx、html、javascript |
| **依赖库受限** | CDN 可用性和安全性 | 只能使用 React、lucide-react、TailwindCSS |
| **无 npm 包管理** | 浏览器环境限制 | 无法安装任意 npm 包 |
| **无服务端调用** | 沙箱隔离 | 无法直接调用后端 API（除非用户自行处理） |

### 4.2 安全约束

1. **iframe 沙箱配置**

   ```html
   <iframe
     sandbox="allow-scripts allow-same-origin allow-modals"
     srcDoc={htmlTemplate}
   />
   ```

   **启用的权限**：
   - ✅ `allow-scripts` - 允许 JavaScript 执行（React 组件运行必需）
   - ✅ `allow-same-origin` - 允许访问 iframe 内部 DOM（React 渲染到 DOM 必需）
   - ✅ `allow-modals` - 允许 alert/confirm/prompt 弹窗

   **禁用的权限**：
   - ❌ `allow-top-navigation` - 禁止跳转父页面 URL
   - ❌ `allow-popups` - 禁止打开新窗口
   - ❌ `allow-forms` - 禁止表单提交到外部 URL
   - ❌ `allow-pointer-lock` - 禁止鼠标锁定

   **说明**：
   - `allow-same-origin` 是安全的，因为 iframe 使用 `srcdoc` 属性（无独立源）
   - 即使启用，iframe 内代码也无法访问父窗口的 DOM 和变量

2. **代码执行限制**
   - 禁止使用 `eval()`、`Function()` 等动态代码执行
   - 通过 Babel 转译时检测危险模式
   - 禁止访问 `window.top`、`window.parent`（CSP 策略）

3. **资源加载限制**
   - 仅允许加载白名单 CDN 资源（React、TailwindCSS、lucide-react）
   - 禁止加载外部脚本（通过 CSP: `script-src 'self' 'unsafe-inline' cdn.jsdelivr.net unpkg.com`）
   - 防止 XSS 攻击（所有用户代码在隔离环境执行）

### 4.3 性能约束

| 约束项 | 限制值 | 超出时行为 |
|--------|--------|-----------|
| 代码文件大小 | 建议 < 500 行 | 编辑器可能卡顿 |
| 组件渲染时间 | 超时 5 秒 | 显示超时错误 |
| 历史版本数量 | 建议 < 10 个 | 内存占用增加 |
| 同时打开卡片数 | 1 个 | 关闭当前卡片才能打开新的 |

---

## 5. 用户交互设计

### 5.1 交互流程

#### 5.1.1 创建组件

```
用户输入
  "帮我创建一个计数器组件，有加减按钮"
     ↓
AI 思考并生成代码
  (无需用户操作，等待 AI 输出)
     ↓
卡片逐步显示
  1. 先显示骨架屏（标题 + 加载动画）
  2. 代码逐行填充
  3. 完成后显示完整卡片
     ↓
用户可选操作
  - 点击"打开 Canvas"查看预览
  - 点击"复制"获取代码
  - 继续对话修改组件
```

#### 5.1.2 修改组件

```
用户输入
  "给计数器添加重置按钮"
     ↓
AI 识别上下文
  (自动找到之前的 counter 卡片)
     ↓
AI 生成新版本
  (复用相同 ID: id="counter")
     ↓
卡片版本更新
  v1 → v2 （版本号自动递增）
     ↓
用户看到新卡片
  - 新消息中显示 v2 卡片
  - 旧卡片（v1）保留在历史消息中
```

#### 5.1.3 使用 Canvas 面板

```
用户点击"打开 Canvas"
     ↓
右侧弹出编辑面板
  (动画滑入，300ms 过渡)
     ↓
默认分屏模式
  左侧：代码编辑器
  右侧：实时预览
     ↓
用户编辑代码
  1. 修改代码
  2. 自动保存（防抖 500ms）
  3. 预览区域自动更新
     ↓
用户切换视图
  - 点击"代码"：仅显示编辑器
  - 点击"预览"：仅显示预览
  - 点击"分屏"：恢复默认布局
     ↓
用户关闭面板
  点击 X → 面板滑出 → 编辑内容已保存
```

### 5.2 错误提示

#### 5.2.1 编译错误

**场景**：代码语法错误，无法编译

**显示位置**：预览区域

**错误信息格式**：
```
编译错误

SyntaxError: Unexpected token (第 15 行)
  13 |   return (
  14 |     <div className="container"
> 15 |       <h1>标题</h1>
     |       ^
  16 |     </div>
  17 |   );

缺少闭合的 >
```

#### 5.2.2 运行时错误

**场景**：代码执行时抛出异常

**错误信息格式**：
```
运行时错误

TypeError: Cannot read property 'map' of undefined
  at TodoList (line 25)
  at renderComponent (line 3)

建议：检查数据是否已正确初始化
```

#### 5.2.3 超时错误

**场景**：组件渲染超过 5 秒

**错误信息**：
```
执行超时

组件渲染时间超过 5 秒，可能存在无限循环。

建议：
- 检查 useEffect 依赖项
- 检查递归调用
- 检查大量数据渲染
```

---

## 6. 数据结构设计

### 6.1 卡片数据模型

```
CanvasCard {
  id: string                    // 卡片 ID (kebab-case)
  title: string                 // 标题
  code: string                  // JSX 代码
  messageId: string             // 所属消息 ID
  sessionId: string             // 所属会话 ID
  status: 枚举值                // creating | ready | executing | error
  isStreaming: boolean          // 是否正在流式生成
  currentVersion: number        // 当前版本号
  createdAt: 时间戳             // 创建时间
  updatedAt: 时间戳             // 更新时间
  executionResult: {            // 执行结果（可选）
    output: 任意类型            // 组件输出
    error: string               // 错误信息
    console: string数组         // 控制台日志
  }
}
```

### 6.2 数据存储结构

```
Map<messageId, Map<cardId, CanvasCard>>

示例：
{
  "msg-1": {
    "counter": {
      id: "counter",
      title: "计数器组件",
      currentVersion: 1,
      ...
    }
  },
  "msg-3": {
    "counter": {
      id: "counter",
      title: "计数器组件",
      currentVersion: 2,  // 版本号递增
      ...
    },
    "todo-list": {
      id: "todo-list",
      title: "待办事项",
      currentVersion: 1,
      ...
    }
  }
}
```

**设计理由**：
- 第一层 Map：按消息 ID 分组，便于渲染消息时获取卡片
- 第二层 Map：按卡片 ID 索引，快速查找和更新
- 版本号存储在卡片数据中，自动管理

---

## 7. 非功能需求

### 7.1 性能要求

| 指标 | 目标值 | 测量方法 |
|------|--------|----------|
| 流式解析延迟 | < 50ms | 从检测到标签到创建卡片的时间 |
| 卡片渲染时间 | < 100ms | 从 ready 状态到 UI 显示的时间 |
| 代码执行时间 | < 2s | 从代码提交到预览显示的时间 |
| Canvas 面板打开 | < 300ms | 点击到面板完全展开的动画时间 |
| 代码编辑器响应 | < 16ms | 键盘输入到字符显示的延迟（60fps） |

### 7.2 兼容性要求

**浏览器支持**：
- Chrome/Edge ≥ 90
- Firefox ≥ 88
- Safari ≥ 14

**屏幕分辨率**：
- 最小宽度：1280px（编辑面板需要足够空间）
- 推荐宽度：≥ 1920px

**移动端**：
- 暂不支持移动端编辑
- 仅支持查看卡片和代码

### 7.3 可访问性要求

1. **键盘导航**
   - Tab 键可切换所有交互元素
   - Enter 键可打开 Canvas 面板
   - Esc 键可关闭 Canvas 面板

2. **屏幕阅读器**
   - 卡片标题和状态可被朗读
   - 错误信息可被朗读
   - 按钮有明确的 aria-label

3. **视觉辅助**
   - 错误信息使用红色高亮
   - 成功状态使用绿色提示
   - 支持高对比度模式

---

## 8. 未来扩展方向

### 8.1 短期计划（1-3 个月）

- [ ] **Monaco Editor 集成** - 替换简单编辑器，提供自动补全、智能提示
- [ ] **数据库持久化** - 卡片保存到 SQLite，刷新页面后仍可访问
- [ ] **版本历史 UI** - 图形化查看和回退历史版本
- [ ] **导出功能** - 导出为独立 HTML 文件或 CodePen 链接

### 8.2 中期计划（3-6 个月）

- [ ] **TypeScript 支持** - 类型检查和更好的自动补全
- [ ] **更多依赖库** - 支持 Chart.js、D3.js 等可视化库
- [ ] **代码模板** - 预设常用组件模板（表单、卡片、导航等）
- [ ] **性能分析工具** - 显示组件渲染时间、重渲染次数

### 8.3 长期计划（6-12 个月）

- [ ] **协作编辑** - 多用户实时协作编辑同一组件
- [ ] **组件市场** - 用户分享和下载优秀组件
- [ ] **AI 辅助优化** - AI 自动分析性能瓶颈并提供优化建议
- [ ] **多框架支持** - 支持 Vue、Svelte 等其他前端框架

---

## 9. 成功指标

### 9.1 用户满意度指标

- **卡片创建成功率** ≥ 95%（AI 输出的卡片能正确解析和渲染）
- **代码执行成功率** ≥ 90%（生成的代码能无错误运行）
- **用户修改代码比例** ≥ 30%（用户主动打开 Canvas 编辑代码）
- **平均交互次数** ≥ 2 次/会话（创建后至少修改一次）

### 9.2 性能指标

- **流式解析正确率** = 100%（不丢失任何卡片）
- **版本识别准确率** ≥ 95%（正确识别修改和新建）
- **平均响应时间** < 1 秒（从 AI 输出到卡片显示）
- **错误率** < 5%（编译和运行时错误占比）

### 9.3 业务指标

- **Canvas 功能使用率** ≥ 20%（有 Canvas 卡片的会话占比）
- **代码复制率** ≥ 10%（用户复制代码的比例）
- **会话时长提升** ≥ 15%（使用 Canvas 的会话更长）

---

## 10. 风险与挑战

### 10.1 技术风险

| 风险 | 影响 | 缓解措施 |
|------|------|----------|
| AI 输出格式不规范 | 卡片解析失败 | 强化 System Prompt，添加格式检测 |
| 流式解析丢失数据 | 代码不完整 | 实现状态机，添加完整性校验 |
| iframe 沙箱限制 | 某些功能无法实现 | 文档中明确说明限制，引导用户预期 |
| CDN 不稳定 | 依赖加载失败 | 提供降级方案，使用多个 CDN 源 |

### 10.2 用户体验风险

| 风险 | 影响 | 缓解措施 |
|------|------|----------|
| 生成代码质量不佳 | 用户不信任功能 | 优化 AI Prompt，提供示例代码 |
| 编辑器功能简陋 | 用户编辑体验差 | 集成 Monaco Editor |
| 错误提示不清晰 | 用户无法修复错误 | 优化错误信息，提供修复建议 |
| 性能问题 | 编辑卡顿 | 添加防抖、限制代码大小 |

### 10.3 业务风险

| 风险 | 影响 | 缓解措施 |
|------|------|----------|
| 用户不知道如何使用 | 功能使用率低 | 添加新手引导、示例对话 |
| 功能定位不清晰 | 用户误解用途 | 明确文档说明，添加使用场景示例 |
| 与竞品差异化不足 | 吸引力不足 | 强化版本管理、流式生成等特色功能 |

---

## 11. 附录

### 11.1 术语表

| 术语 | 定义 |
|------|------|
| Canvas Artifact | 可编辑的代码组件，包含 React 组件代码和预览功能 |
| 流式解析 | 从 AI 的流式输出中实时检测和提取 artifact 数据 |
| 版本递增 | 修改组件时，版本号自动 +1 的机制 |
| iframe 沙箱 | 隔离的执行环境，防止恶意代码影响主应用 |
| Markdown 自定义渲染 | 通过 ReactMarkdown 的 components 配置直接渲染自定义标签为 React 组件 |
| 骨架屏 | 内容加载时显示的占位 UI |

### 11.2 参考示例

#### 示例 1：计数器组件

**用户输入**：
```
帮我创建一个计数器组件，有加减按钮，使用 TailwindCSS 样式
```

**AI 输出**：
```xml
<canvasArtifact id="counter" type="react" title="计数器组件">
  <canvasCode language="jsx">
    import React, { useState } from 'react';
    import { Plus, Minus } from 'lucide-react';

    export default function Counter() {
      const [count, setCount] = useState(0);

      return (
        <div className="flex items-center gap-4 p-8 bg-gray-100 rounded-lg">
          <button
            onClick={() => setCount(count - 1)}
            className="px-4 py-2 bg-red-500 text-white rounded"
          >
            <Minus className="w-5 h-5" />
          </button>
          <span className="text-2xl font-bold">{count}</span>
          <button
            onClick={() => setCount(count + 1)}
            className="px-4 py-2 bg-blue-500 text-white rounded"
          >
            <Plus className="w-5 h-5" />
          </button>
        </div>
      );
    }
  </canvasCode>
</canvasArtifact>
```

#### 示例 2：待办事项列表

**用户输入**：
```
创建一个待办事项列表，可以添加、删除和标记完成
```

**AI 输出**：
```xml
<canvasArtifact id="todo-list" type="react" title="待办事项列表">
  <canvasCode language="jsx">
    import React, { useState } from 'react';
    import { Plus, Trash2, Check } from 'lucide-react';

    export default function TodoList() {
      const [todos, setTodos] = useState([]);
      const [input, setInput] = useState('');

      const addTodo = () => {
        if (input.trim()) {
          setTodos([...todos, { id: Date.now(), text: input, done: false }]);
          setInput('');
        }
      };

      const toggleTodo = (id) => {
        setTodos(todos.map(t => t.id === id ? { ...t, done: !t.done } : t));
      };

      const deleteTodo = (id) => {
        setTodos(todos.filter(t => t.id !== id));
      };

      return (
        <div className="max-w-md mx-auto p-6 bg-white rounded-lg shadow">
          <h2 className="text-2xl font-bold mb-4">待办事项</h2>

          <div className="flex gap-2 mb-4">
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyPress={(e) => e.key === 'Enter' && addTodo()}
              className="flex-1 px-3 py-2 border rounded"
              placeholder="添加新任务..."
            />
            <button
              onClick={addTodo}
              className="px-4 py-2 bg-blue-500 text-white rounded"
            >
              <Plus className="w-5 h-5" />
            </button>
          </div>

          <div className="space-y-2">
            {todos.map(todo => (
              <div
                key={todo.id}
                className="flex items-center gap-2 p-3 bg-gray-50 rounded"
              >
                <button
                  onClick={() => toggleTodo(todo.id)}
                  className={`w-5 h-5 rounded border ${
                    todo.done ? 'bg-green-500 border-green-500' : 'border-gray-300'
                  }`}
                >
                  {todo.done && <Check className="w-4 h-4 text-white" />}
                </button>
                <span className={`flex-1 ${todo.done ? 'line-through text-gray-400' : ''}`}>
                  {todo.text}
                </span>
                <button
                  onClick={() => deleteTodo(todo.id)}
                  className="text-red-500 hover:bg-red-50 p-1 rounded"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        </div>
      );
    }
  </canvasCode>
</canvasArtifact>
```

---

## 12. 联系与反馈

如有疑问或建议，请联系项目维护者或在项目仓库提交 Issue。

**文档版本**: v1.0
**最后更新**: 2025-12-24
**维护者**: [您的名字/团队]
