import {
  getAllSessions,
  createSession as dbCreateSession,
  deleteSession as dbDeleteSession,
  updateSessionName as dbUpdateSessionName,
} from '@/app/agent/supabase-db';
import { randomUUID } from 'crypto';
import type {
  Session,
  CreateSessionInput,
  CreateSessionResult,
  DeleteSessionInput,
  UpdateSessionInput,
} from './types';

/**
 * SessionService
 * 负责处理会话管理相关的业务逻辑
 */
export class SessionService {
  /**
   * 获取所有会话列表
   */
  async getAllSessions(): Promise<Session[]> {
    return await getAllSessions();
  }

  /**
   * 创建新会话
   */
  async createSession(input: CreateSessionInput): Promise<CreateSessionResult> {
    const id = randomUUID();
    const name = input.name || `新会话-${id.slice(0, 8)}`;
    await dbCreateSession(id, name);
    return { id };
  }

  /**
   * 删除会话
   */
  async deleteSession(input: DeleteSessionInput): Promise<void> {
    if (!input.id) {
      throw new Error('缺少 id');
    }
    await dbDeleteSession(input.id);
  }

  /**
   * 更新会话名称
   */
  async updateSessionName(input: UpdateSessionInput): Promise<void> {
    if (!input.id || !input.name) {
      throw new Error('缺少参数');
    }
    await dbUpdateSessionName(input.id, input.name);
  }
}

// 导出单例实例
export const sessionService = new SessionService();
