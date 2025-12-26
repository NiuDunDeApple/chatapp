/**
 * Canvas Artifact 数据库 Schema
 *
 * 用于持久化存储 Canvas Artifacts
 */

import Database from 'better-sqlite3';
import path from 'path';

const dbPath = path.resolve(process.cwd(), 'chat_history.db');
export const db = new Database(dbPath);

// 创建 artifacts 表
export function initArtifactTable() {
  db.exec(`
    CREATE TABLE IF NOT EXISTS artifacts (
      id TEXT PRIMARY KEY,
      message_id TEXT NOT NULL,
      session_id TEXT,
      title TEXT NOT NULL,
      type TEXT NOT NULL DEFAULT 'component',
      code_content TEXT NOT NULL,
      code_language TEXT NOT NULL DEFAULT 'jsx',
      status TEXT NOT NULL DEFAULT 'ready',
      current_version INTEGER NOT NULL DEFAULT 1,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,

      -- 可选的执行结果
      execution_output TEXT,
      execution_error TEXT,
      execution_console TEXT,

      -- 可选的元数据
      metadata TEXT
    );

    -- 创建索引
    CREATE INDEX IF NOT EXISTS idx_artifacts_message_id ON artifacts(message_id);
    CREATE INDEX IF NOT EXISTS idx_artifacts_session_id ON artifacts(session_id);
    CREATE INDEX IF NOT EXISTS idx_artifacts_created_at ON artifacts(created_at DESC);
  `);
}

// Artifact 数据类型
export interface ArtifactRecord {
  id: string;
  message_id: string;
  session_id: string | null;
  title: string;
  type: string;
  code_content: string;
  code_language: string;
  status: string;
  current_version: number;
  created_at: string;
  updated_at: string;
  execution_output?: string | null;
  execution_error?: string | null;
  execution_console?: string | null;
  metadata?: string | null;
}

// 保存或更新 Artifact
export function saveArtifact(artifact: Omit<ArtifactRecord, 'created_at' | 'updated_at'>): void {
  const stmt = db.prepare(`
    INSERT INTO artifacts (
      id, message_id, session_id, title, type, code_content, code_language,
      status, current_version, execution_output, execution_error, execution_console, metadata
    )
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT(id) DO UPDATE SET
      message_id = excluded.message_id,
      session_id = excluded.session_id,
      title = excluded.title,
      type = excluded.type,
      code_content = excluded.code_content,
      code_language = excluded.code_language,
      status = excluded.status,
      current_version = excluded.current_version,
      execution_output = excluded.execution_output,
      execution_error = excluded.execution_error,
      execution_console = excluded.execution_console,
      metadata = excluded.metadata,
      updated_at = CURRENT_TIMESTAMP
  `);

  stmt.run(
    artifact.id,
    artifact.message_id,
    artifact.session_id,
    artifact.title,
    artifact.type,
    artifact.code_content,
    artifact.code_language,
    artifact.status,
    artifact.current_version,
    artifact.execution_output ?? null,
    artifact.execution_error ?? null,
    artifact.execution_console ?? null,
    artifact.metadata ?? null
  );
}

// 获取 Artifact by ID
export function getArtifactById(id: string): ArtifactRecord | null {
  const stmt = db.prepare('SELECT * FROM artifacts WHERE id = ?');
  return stmt.get(id) as ArtifactRecord | null;
}

// 获取 Artifact by Message ID
export function getArtifactsByMessageId(messageId: string): ArtifactRecord[] {
  const stmt = db.prepare('SELECT * FROM artifacts WHERE message_id = ? ORDER BY created_at');
  return stmt.all(messageId) as ArtifactRecord[];
}

// 获取 Artifact by Session ID
export function getArtifactsBySessionId(sessionId: string): ArtifactRecord[] {
  const stmt = db.prepare('SELECT * FROM artifacts WHERE session_id = ? ORDER BY created_at DESC');
  return stmt.all(sessionId) as ArtifactRecord[];
}

// 删除 Artifact
export function deleteArtifact(id: string): void {
  const stmt = db.prepare('DELETE FROM artifacts WHERE id = ?');
  stmt.run(id);
}

// 删除 Session 的所有 Artifacts
export function deleteArtifactsBySession(sessionId: string): void {
  const stmt = db.prepare('DELETE FROM artifacts WHERE session_id = ?');
  stmt.run(sessionId);
}

// 获取最近的 Artifacts
export function getRecentArtifacts(limit = 20): ArtifactRecord[] {
  const stmt = db.prepare('SELECT * FROM artifacts ORDER BY created_at DESC LIMIT ?');
  return stmt.all(limit) as ArtifactRecord[];
}

// 更新 Artifact 执行结果
export function updateArtifactExecution(
  id: string,
  result: { output?: string; error?: string; console?: string[] }
): void {
  const stmt = db.prepare(`
    UPDATE artifacts
    SET execution_output = ?,
        execution_error = ?,
        execution_console = ?,
        updated_at = CURRENT_TIMESTAMP
    WHERE id = ?
  `);

  stmt.run(
    result.output ?? null,
    result.error ?? null,
    result.console ? JSON.stringify(result.console) : null,
    id
  );
}

// 初始化表
initArtifactTable();
