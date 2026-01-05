# 组件开发规范

## 组件结构

```
Page 层 (page.tsx)
    ↓
Hooks 层 (业务逻辑)
    ↓
组件层 (UI 展示)
    ↓
原子组件 (基础元素)
```

**原则**：逻辑复杂时提取到 Hook，保持组件纯粹。

---

## 组件模板

### 基础模板

```typescript
'use client'

import { ReactNode } from 'react'

interface MyComponentProps {
  title: string           // 必需属性
  children?: ReactNode    // 可选属性
  onAction?: () => void   // 回调函数
}

/**
 * 组件说明
 *
 * 功能: 列出主要功能和使用场景
 * Props: title-标题文本, onAction-点击回调
 */
export function MyComponent({
  title,
  children,
  onAction
}: MyComponentProps) {
  return (
    <div className="container">
      <h2>{title}</h2>
      {children}
      <button onClick={onAction}>Action</button>
    </div>
  )
}
```

### 复杂组件模板

```typescript
'use client'

import { useState, useCallback, useEffect } from 'react'

interface ComplexComponentProps {
  data: DataType[]
  onUpdate: (item: DataType) => void
}

export function ComplexComponent({
  data,
  onUpdate
}: ComplexComponentProps) {
  const [selected, setSelected] = useState<string | null>(null)

  const handleSelect = useCallback((id: string) => {
    setSelected(id)
  }, [])

  useEffect(() => {
    // 初始化逻辑
    console.log('组件挂载')
    return () => console.log('组件卸载')
  }, [])

  return (
    <div className="complex-container">
      {data.map(item => (
        <div
          key={item.id}
          onClick={() => handleSelect(item.id)}
          className={selected === item.id ? 'active' : ''}
        >
          {item.name}
        </div>
      ))}
    </div>
  )
}
```

---

## 何时提取 Hook

满足以下任一条件时，提取到 Hook：

- 逻辑复杂 (> 50 行)
- 需要在多处复用
- 包含多个 `useState`/`useEffect`
- 有副作用处理

---

## Hook 模板

```typescript
import { useState, useCallback, useEffect } from 'react';

interface UseExampleHookResult {
  data: Data | null;
  loading: boolean;
  error: Error | null;
  refresh: () => Promise<void>;
}

export function useExampleHook(param: string): UseExampleHookResult {
  const [data, setData] = useState<Data | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<Error | null>(null);

  const refresh = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await fetchData(param);
      setData(result);
    } catch (err) {
      setError(err instanceof Error ? err : new Error('请求失败'));
    } finally {
      setLoading(false);
    }
  }, [param]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  return { data, loading, error, refresh };
}
```

---

## Tailwind 类名顺序

```typescript
className="
  // 布局
  flex flex-col items-center justify-between

  // 尺寸
  w-full h-screen max-w-4xl min-h-0

  // 间距
  p-4 m-2 gap-4 space-y-2

  // 样式
  bg-white rounded-lg shadow-lg border border-gray-200

  // 文本
  text-white text-sm font-bold

  // 交互
  hover:bg-gray-100 focus:ring-2 active:scale-95

  // 动画
  transition-all duration-200 ease-in-out
"
```

**顺序**：布局 → 尺寸 → 间距 → 样式 → 文本 → 交互 → 动画

---

## 组件通信

### 父子通信

```typescript
// 父组件
<MessageList
  messages={messages}
  isLoading={isLoading}
/>

// 子组件
function MessageList({ messages, isLoading }: Props) {
  // 使用 props
}
```

### 事件向上传递

```typescript
// 子组件
<ChatInput onSend={handleSend} />

// 父组件
const handleSend = (message: string) => {
  // 处理消息
}
```

### 跨组件通信（使用 Hooks）

```typescript
// page.tsx
const { messages, addMessage } = useChatMessages()

// MessageList 读取
<MessageList messages={messages} />

// ChatInput 写入
<ChatInput onSend={(msg) => addMessage(msg)} />
```

---

## 性能优化

### React.memo

```typescript
export const MessageBubble = React.memo(({ message, index }: Props) => {
  return <div>...</div>
}, (prevProps, nextProps) => {
  return prevProps.message.id === nextProps.message.id
})
```

### useCallback

```typescript
const handleClick = useCallback(() => {
  // 事件处理
}, [dependencies])
```

### useMemo

```typescript
const sortedMessages = useMemo(() => {
  return messages.sort((a, b) => a.timestamp - b.timestamp)
}, [messages])
```

---

## 检查清单

- [ ] Props 接口清晰定义
- [ ] 使用 TypeScript 类型
- [ ] 添加 JSDoc 注释
- [ ] 组件职责单一
- [ ] 复杂逻辑提取到 Hook
- [ ] 使用性能优化（memo/useCallback/useMemo）
- [ ] 组件保持小而专注（<300 行）
