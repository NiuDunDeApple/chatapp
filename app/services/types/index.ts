import type {
  QuestionAnalysis,
  ResearchPlan,
  ContentSection,
} from '@/app/agent/deepresearch/types';

import type { SessionType } from '@/app/database/sessions';

export type { SessionType };

// 聊天相关类型
export interface ChatMessageInput {
  message: string | any[] | Record<string, any>;
  thread_id?: string;
  tools?: string[];
  model?: string;
  userId?: string; // 用户 ID,用于创建会话
  authenticatedClient?: any; // 带认证的 Supabase 客户端
}

export interface ChatHistoryQuery {
  thread_id: string;
  userId?: string;
  authenticatedClient?: any;
}

export interface ChatHistoryResult {
  thread_id: string;
  history: any[];
}

export interface DeepResearchRequestInput {
  question?: string;
  action?: 'start' | 'approve' | 'feedback';
  feedback?: string;
  thread_id?: string;
  model?: string;
  userId?: string;
  authenticatedClient?: any;
}

export interface DeepResearchStateSnapshot {
  question?: string;
  status: string;
  progress: number;
  analysis?: QuestionAnalysis;
  plan?: ResearchPlan;
  generatedContent?: ContentSection[];
  finalArtifact?: string;
  error?: string;
  approvalStatus?: string;
}

export interface Session {
  id: string;
  name: string;
  type: SessionType;
  createdAt: number;
  updatedAt: number;
}

export interface CreateSessionInput {
  name?: string;
  type: SessionType;
}

export interface CreateSessionResult {
  id: string;
}

export interface DeleteSessionInput {
  id: string;
}

export interface UpdateSessionInput {
  id: string;
  name: string;
}

export interface ServiceResult<T = any> {
  success: boolean;
  data?: T;
  error?: string;
  message?: string;
}
