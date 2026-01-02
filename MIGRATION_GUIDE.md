# Supabase 迁移指南

本项目已从 SQLite 成功迁移到 Supabase 数据库。

## 📋 迁移内容

### 1. Checkpoint 存储
- **之前**: 使用 `SqliteSaver` 和 `better-sqlite3`
- **现在**: 使用 `SupabaseSaver` 和 `@skroyc/langgraph-supabase-checkpointer`

### 2. Sessions 会话管理
- **之前**: 使用 SQLite 本地数据库 (`app/agent/db.ts`)
- **现在**: 使用 Supabase PostgreSQL (`app/database/sessions.ts`)

## 🚀 快速开始

### 步骤 1: 配置环境变量

复制 `.env.example` 到 `.env` 并填写 Supabase 配置：

```bash
cp .env.example .env
```

在 `.env` 文件中配置：

```env
# Supabase 配置
NEXT_PUBLIC_SUPABASE_URL=your_supabase_project_url
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_DEFAULT_KEY=your_supabase_publishable_key
```

**获取方式**：
1. 登录 [Supabase Dashboard](https://supabase.com/dashboard)
2. 选择你的项目
3. 进入 Settings → API
4. 复制 `Project URL` 和 `anon public` key

### 步骤 2: 创建数据库表

在 Supabase SQL Editor 中执行 `supabase-migrations.sql` 文件中的 SQL 语句：

1. 打开 Supabase Dashboard
2. 进入 SQL Editor
3. 创建新查询
4. 复制粘贴 `supabase-migrations.sql` 的内容
5. 点击 Run 执行

### 步骤 3: 安装 LangGraph Checkpoint 表

`@skroyc/langgraph-supabase-checkpointer` 包需要特定的表结构。执行以下 SQL：

```sql
-- 复制 node_modules/@skroyc/langgraph-supabase-checkpointer/migrations.sql 的内容
-- 或者在应用首次运行时会自动创建
```

### 步骤 4: 启动应用

```bash
pnpm install
pnpm dev
```

## 📦 新增依赖

```json
{
  "@skroyc/langgraph-supabase-checkpointer": "^2.2.0",
  "@supabase/supabase-js": "^2.89.0"
}
```

## 🗑️ 移除的依赖

```json
{
  "better-sqlite3": "^12.4.1",
  "@types/better-sqlite3": "^7.6.13",
  "@langchain/langgraph-checkpoint-sqlite": "^1.0.0"
}
```

## 📁 文件变更

### 新增文件
- `app/database/supabase.ts` - Supabase 客户端初始化
- `app/database/sessions.ts` - Supabase sessions 管理
- `supabase-migrations.sql` - 数据库迁移 SQL
- `MIGRATION_GUIDE.md` - 本文档

### 修改文件
- `app/agent/chatbot.ts` - 使用 `SupabaseSaver`
- `app/services/session.service.ts` - 方法改为异步
- `app/api/chat/sessions/route.ts` - 添加 `await` 调用
- `.env.example` - 添加 Supabase 配置
- `pnpm-workspace.yaml` - 移除 better-sqlite3

### 删除文件
- `app/agent/db.ts` - 已被 `app/database/sessions.ts` 替代
- `chat_history.db` - SQLite 数据库文件（如果存在）

## 🔄 数据迁移（可选）

如果你有现有的 SQLite 数据需要迁移：

### 导出 Sessions 数据

```bash
sqlite3 chat_history.db
.mode csv
.output sessions.csv
SELECT * FROM sessions;
.quit
```

### 导入到 Supabase

1. 在 Supabase Dashboard 中打开 Table Editor
2. 选择 `sessions` 表
3. 点击 Import data
4. 上传 `sessions.csv` 文件

## ⚠️ 注意事项

1. **异步方法**: `SessionService` 的所有方法现在都是异步的，调用时需要使用 `await`
2. **环境变量**: 确保 `.env` 文件中配置了正确的 Supabase 凭据
3. **数据库表**: 首次运行前必须在 Supabase 中创建必要的表
4. **网络连接**: 应用现在需要网络连接才能访问 Supabase

## 🐛 故障排查

### 错误: "Missing Supabase environment variables"
- 检查 `.env` 文件是否存在
- 确认 `NEXT_PUBLIC_SUPABASE_URL` 和 `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_DEFAULT_KEY` 已正确配置

### 错误: "relation 'sessions' does not exist"
- 在 Supabase SQL Editor 中执行 `supabase-migrations.sql`

### 错误: "Failed to fetch sessions"
- 检查网络连接
- 确认 Supabase 项目状态正常
- 检查 API keys 是否正确

## 📚 相关资源

- [Supabase 文档](https://supabase.com/docs)
- [@skroyc/langgraph-supabase-checkpointer](https://www.npmjs.com/package/@skroyc/langgraph-supabase-checkpointer)
- [LangGraph 文档](https://langchain-ai.github.io/langgraph/)

## ✅ 验证迁移

运行以下检查确保迁移成功：

1. ✅ 应用启动无错误
2. ✅ 可以创建新会话
3. ✅ 可以发送消息并获得回复
4. ✅ 会话列表正常显示
5. ✅ 可以重命名和删除会话
6. ✅ 对话历史正常保存和加载

---

**迁移完成日期**: 2025-12-31
**分支**: `feature/supabase-checkpoint`
