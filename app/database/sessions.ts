import { supabase } from './supabase';
import { SupabaseClient } from '@supabase/supabase-js';

/**
 * Session 类型
 */
export type SessionType = 'chat' | 'deepresearch';

/**
 * Session 数据类型
 */
export interface SessionRow {
  id: string;
  name: string;
  created_at: string;
  user_id?: string; // 用户ID
  type: SessionType; // 会话类型：chat | deepresearch
}

/**
 * 初始化 sessions 表
 * 注意：Supabase 中需要手动创建表，此函数仅用于文档说明
 * 
 * SQL 创建语句：
 * CREATE TABLE sessions (
 *   id TEXT PRIMARY KEY,
 *   name TEXT NOT NULL,
 *   created_at TIMESTAMP DEFAULT NOW()
 * );
 */
export function initSessionTable() {
  console.log('Supabase sessions 表应该已在数据库中创建');
  // Supabase 不需要运行时初始化表，表应该在 Supabase 控制台中预先创建
}

export async function createSession(
  id: string,
  name: string,
  userId: string,
  type: SessionType,
  client?: SupabaseClient
): Promise<void> {
  const db = client || supabase;
  const { error } = await db
    .from('sessions')
    .insert({
      id,
      name,
      user_id: userId,
      type,
    });

  if (error) {
    throw new Error(`创建会话失败: ${error.message}`);
  }
}

export async function getAllSessions(
  client?: SupabaseClient,
  type?: SessionType
): Promise<SessionRow[]> {
  const db = client || supabase;
  let query = db
    .from('sessions')
    .select('*')
    .order('created_at', { ascending: false });

  if (type) {
    query = query.eq('type', type);
  }

  const { data, error } = await query;

  if (error) {
    throw new Error(`获取会话列表失败: ${error.message}`);
  }

  return data || [];
}

/**
 * 更新会话名称
 */
export async function updateSessionName(id: string, name: string): Promise<void> {
  const { error } = await supabase
    .from('sessions')
    .update({ name })
    .eq('id', id);

  if (error) {
    throw new Error(`更新会话名称失败: ${error.message}`);
  }
}

/**
 * 删除会话
 */
export async function deleteSession(id: string): Promise<void> {
  const { error } = await supabase
    .from('sessions')
    .delete()
    .eq('id', id);

  if (error) {
    throw new Error(`删除会话失败: ${error.message}`);
  }
}
