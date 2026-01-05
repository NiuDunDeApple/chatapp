# 快速参考

> 详细规范请查看对应的专门文档

## 分层架构

```
Route → Service → Database
```

| 层级 | 文件 | 职责 |
|------|------|------|
| Route | `app/api/**/route.ts` | 接收请求 → 调用 Service → 返回响应 |
| Service | `app/services/*.service.ts` | 业务逻辑 + 验证 + 转换 |
| Database | `app/database/*.ts` | 数据库 CRUD |

**详细规范**：[`layered-architecture.md`](./layered-architecture.md)

---

## 代码模板

### Route

```typescript
export const POST = withAuth(async (request: NextRequest, auth) => {
  const body = await request.json();
  const result = await xxxService.doSomething({...body, userId: auth.user.id}, auth.client);
  return NextResponse.json(result);
});
```

**详细规范**：[`api-routes.md`](./api-routes.md)

### Service

```typescript
export class XxxService {
  async doSomething(input: XxxInput, client?: SupabaseClient): Promise<XxxResult> {
    if (!input.name?.trim()) throw new Error('参数错误');  // 验证
    const data = this.transform(input);                   // 转换
    return await dbCreate(data, client);                  // 调用数据层
  }
}
export const xxxService = new XxxService();
```

**详细规范**：[`layered-architecture.md`](./layered-architecture.md)

### Component

```typescript
'use client'
interface Props { title: string; onAction?: () => void; }
export function MyComponent({ title, onAction }: Props) {
  return <div onClick={onAction}>{title}</div>;
}
```

**详细规范**：[`component-guide.md`](./component-guide.md)

---

## Tailwind 类名顺序

```
布局 → 尺寸 → 间距 → 样式 → 文本 → 交互 → 动画
```

---

## Hook 时机

- 逻辑 > 50 行
- 需要复用
- 多个 state/effect

---

## 提交前检查

```
架构: □ Route→Service→Database  □ Service 单例  □ auth.client 传递
代码: □ 类型定义  □ 错误处理  □ 无未用依赖
组件: □ Props 清晰  □ 逻辑提取 Hook  □ 性能优化
```
