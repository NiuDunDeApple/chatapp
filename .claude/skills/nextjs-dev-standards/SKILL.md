---
name: nextjs-dev-standards
description: 统一本项目 Next.js 开发规范的工作流与约束；当用户要求新增/修改 Next.js 功能、组件、API 路由或服务层逻辑时使用。
---

# Next.js 开发规范 Skill

## 触发条件

当用户请求以下任一任务时，必须先遵循本规范：

- 新增或修改 Next.js 页面 (`app/page.tsx`, `app/*/page.tsx`)
- 新增或修改 React 组件 (`app/components/*.tsx`)
- 新增或修改 API 路由 (`app/api/**/route.ts`)
- 新增或修改 Service 层逻辑 (`app/services/*.service.ts`)
- 新增或修改数据访问层 (`app/database/*.ts`)
- 新增或修改自定义 Hooks (`app/hooks/*.ts`)
- 新增或修改中间件 (`app/middleware/*.ts`)
- 涉及认证/授权的功能变更

---

## 快速参考

> 快速查阅请查看 [`quick-reference.md`](./quick-reference.md)

## 规范文档索引

| 任务类型 | 查看文档 | 说明 |
|----------|----------|------|
| **分层架构** | [`layered-architecture.md`](./layered-architecture.md) | Route/Service/Database 三层职责、禁止跨层、单例模式 |
| **组件开发** | [`component-guide.md`](./component-guide.md) | 组件模板、Hook 时机、Tailwind 类名顺序 |
| **API 路由** | [`api-routes.md`](./api-routes.md) | 路由模板、HTTP 方法、响应格式、流式响应 |
| **认证授权** | [`auth-guide.md`](./auth-guide.md) | withAuth 使用、Token 处理、RLS 策略 |

---

## 核心原则速览

### 分层架构

```
Route (app/api/**/route.ts)
  ↓ 只调用
Service (app/services/*.service.ts)
  ↓ 只调用
Database (app/database/*.ts)
```

**硬性规则**：
1. 禁止跨层访问（Route 不能直接调用 Database）
2. Service 必须包含业务逻辑（不能只做转发）
3. Database 只做数据操作（不含业务验证）
4. 认证客户端通过 Service 传递
5. Service 使用单例导出

### 组件结构

```
Page 层 → Hooks 层 → 组件 层 → 原子组件
```

**何时提取 Hook**：逻辑 >50 行、需要复用、多个 state/effect

---

## 工作流程

1. **确认层级**：判断改动属于 Route/Service/Database/Component/Hook
2. **查阅规范**：根据层级查看对应的规范文档
3. **参考模板**：使用文档中的代码模板
4. **检查清单**：完成后对照检查清单验证

---

## 代码审查检查清单

### 架构规范

- [ ] Route 只调用 Service，不直接调用 Database
- [ ] Service 包含数据验证和业务逻辑
- [ ] Database 只负责数据操作
- [ ] 认证客户端通过 Service 传递
- [ ] Service 使用单例导出

### 代码质量

- [ ] 所有层级都有清晰的类型定义
- [ ] 错误处理统一且完整
- [ ] 避免引入未使用的依赖
- [ ] 复杂逻辑有注释说明

### 组件规范

- [ ] Props 接口清晰定义
- [ ] 组件职责单一
- [ ] 复杂逻辑提取到 Hook
- [ ] 使用性能优化（memo/useCallback/useMemo）

---

## 参考资料

| 文档 | 路径 | 内容 |
|------|------|------|
| 项目规范 | `CLAUDE.md` | 架构原则、常用命令 |
| 分层架构详解 | `docs/7.分层架构设计详解.md` | 完整架构说明 |
| 组件指南详解 | `docs/component-guide.md` | 完整组件说明 |
| 架构文档 | `docs/architecture.md` | 系统架构、技术栈 |
