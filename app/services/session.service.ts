import {
  getAllSessions,
  createSession as dbCreateSession,
  deleteSession as dbDeleteSession,
  updateSessionName as dbUpdateSessionName,
} from '@/app/database/sessions';
import type { SessionType } from '@/app/database/sessions';
import { randomUUID } from 'crypto';
import type { SupabaseClient } from '@supabase/supabase-js';
import type {
  Session,
  CreateSessionInput,
  CreateSessionResult,
  DeleteSessionInput,
  UpdateSessionInput,
} from './types';

export class SessionService {
  async getAllSessions(client?: SupabaseClient, type?: SessionType): Promise<Session[]> {
    const sessions = await getAllSessions(client, type);
    return sessions.map(session => ({
      id: session.id,
      name: session.name,
      type: session.type,
      createdAt: new Date(session.created_at).getTime(),
      updatedAt: new Date(session.created_at).getTime(),
    }));
  }

  async createSession(
    input: CreateSessionInput,
    userId: string,
    client?: SupabaseClient
  ): Promise<CreateSessionResult> {
    if (!input.type) {
      throw new Error('缺少 type 参数');
    }
    const id = randomUUID();
    const name = input.name || `新会话-${id.slice(0, 8)}`;
    await dbCreateSession(id, name, userId, input.type, client);
    return { id };
  }

  async deleteSession(input: DeleteSessionInput): Promise<void> {
    if (!input.id) {
      throw new Error('缺少 id');
    }
    await dbDeleteSession(input.id);
  }

  async updateSessionName(input: UpdateSessionInput): Promise<void> {
    if (!input.id || !input.name) {
      throw new Error('缺少参数');
    }
    await dbUpdateSessionName(input.id, input.name);
  }
}

// 导出单例实例
export const sessionService = new SessionService();
