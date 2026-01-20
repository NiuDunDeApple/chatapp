import { Annotation } from '@langchain/langgraph';
import { BaseMessage } from '@langchain/core/messages';
import type {
  ResearchStatus,
  QuestionAnalysis,
  ContentSection,
  PlanApprovalStatus,
} from './types';
import z from 'zod';


export const planSchema = z.object({
  title: z.string().describe('研究标题'),
  description: z.string().describe('研究描述'),
  objectives: z.array(z.string().describe('研究目标')).describe('目标列表'),
  methodology: z.array(z.string().describe('研究方法')).describe('方法列表'),
  expectedOutcome: z.string().describe('预期成果'),
  sections: z
    .array(
      z.object({
        title: z.string().describe('章节标题'),
        description: z.string().describe('章节描述'),
        priority: z.number().describe('章节优先级'),
      })
    )
    .min(3)
    .describe('章节列表，至少3个'),
});


export type ResearchPlan = z.infer<typeof planSchema>;


export const DeepResearchStateAnnotation = Annotation.Root({
  // 原始研究问题
  question: Annotation<string>(),
  // 用户反馈
  userFeedback: Annotation<string>(),
  // 问题分析结果（关键词、复杂度等）
  analysis: Annotation<QuestionAnalysis | undefined>(),
  // 研究计划（包含章节列表）
  plan: Annotation<ResearchPlan | undefined>(),

  generatedContent: Annotation<ContentSection[]>({
    // 已完成章节内容，使用数组合并 reducer
    reducer: (
      last: ContentSection[],
      update: ContentSection[]
    ) => last?.concat(update!),
    default: () => [],
  }),
  status: Annotation<ResearchStatus>({
    // 当前研究状态（analyzing/planning/executing 等）
    reducer: (
      last: ResearchStatus | undefined,
      update: ResearchStatus | undefined
    ) => update ?? last ?? 'analyzing',
    default: () => 'analyzing' as ResearchStatus,
  }),
  progress: Annotation<number>({
    // 进度百分比（0-100）
    reducer: (last: number, update: number) => {
      if (update < 0) return last - update
      else return update
    },
    default: () => 0,
  }),
  error: Annotation<string | undefined>({
    // 失败时的错误信息
    reducer: (last: string | undefined, update: string | undefined) =>
      update ?? last,
    default: () => undefined,
  }),
  finalArtifact: Annotation<string | undefined>({
    // 最终产物（canvas artifact 字符串）
    reducer: (last: string | undefined, update: string | undefined) =>
      update ?? last,
    default: () => undefined,
  }),
  messages: Annotation<BaseMessage[]>({
    // 对话消息历史，用于多轮提示
    reducer: (last: BaseMessage[] | undefined, update: BaseMessage[] | undefined) =>
      update ?? last ?? [],
    default: () => [],
  }),
  approvalStatus: Annotation<PlanApprovalStatus | undefined>({
    // 计划审批状态（pending/approved/rejected）
    reducer: (
      last: PlanApprovalStatus | undefined,
      update: PlanApprovalStatus | undefined
    ) => update ?? last,
    default: () => undefined,
  }),
});

export type DeepResearchState = typeof DeepResearchStateAnnotation.State;
