-- ============================================
-- Supabase 数据库迁移 SQL
-- ============================================
-- 本文件包含从 SQLite 迁移到 Supabase 所需的所有表结构
-- 请在 Supabase 控制台的 SQL Editor 中执行这些语句

-- ============================================
-- 1. 创建 sessions 表（会话管理）
-- ============================================
CREATE TABLE IF NOT EXISTS sessions (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  user_id TEXT NOT NULL,
  type TEXT DEFAULT 'chat',
  created_at TIMESTAMP DEFAULT NOW()
);

-- 为 sessions 表创建索引以提高查询性能
CREATE INDEX IF NOT EXISTS idx_sessions_user_id ON sessions(user_id);
CREATE INDEX IF NOT EXISTS idx_sessions_created_at ON sessions(created_at DESC);

-- 如果旧表没有 user_id，可执行以下迁移：
-- ALTER TABLE sessions ADD COLUMN IF NOT EXISTS user_id TEXT;
-- UPDATE sessions SET user_id = '' WHERE user_id IS NULL;
-- ALTER TABLE sessions ALTER COLUMN user_id SET NOT NULL;

-- ============================================
-- 2. 创建 LangGraph checkpoint 相关表
-- ============================================
-- 注意：@skroyc/langgraph-supabase-checkpointer 包会自动管理 checkpoint 表
-- 如果需要手动创建，请参考包的 migrations.sql 文件
-- 位置：node_modules/@skroyc/langgraph-supabase-checkpointer/migrations.sql

-- ============================================
-- 3. 启用 Row Level Security (RLS) - 可选
-- ============================================
-- 如果需要多租户隔离，可以启用 RLS
-- ALTER TABLE sessions ENABLE ROW LEVEL SECURITY;

-- 创建策略示例（根据实际需求调整）
-- CREATE POLICY "Users can access their own sessions"
--   ON sessions FOR ALL
--   USING (auth.uid()::text = user_id)
--   WITH CHECK (auth.uid()::text = user_id);

-- ============================================
-- 4. 数据迁移（如果需要从 SQLite 迁移现有数据）
-- ============================================
-- 1. 从 SQLite 导出数据：
--    sqlite3 chat_history.db ".mode csv" ".output sessions.csv" "SELECT * FROM sessions;"
-- 
-- 2. 在 Supabase 控制台导入 CSV 文件到 sessions 表

-- ============================================
-- 完成！
-- ============================================
-- 迁移完成后，请确保：
-- 1. 在 .env 文件中配置 SUPABASE_URL 和 SUPABASE_ANON_KEY
-- 2. 测试应用的会话管理功能
-- 3. 测试 LangGraph checkpoint 功能
