
export type ResearchStatus =
  | 'analyzing'
  | 'planning'
  | 'waiting_approval'
  | 'executing'
  | 'generating'
  | 'completed'
  | 'error';

export type PlanApprovalStatus = 'pending' | 'approved' | 'rejected';

export interface QuestionAnalysis {
  coreTheme: string;
  keywords: string[];
  complexity: 'simple' | 'medium' | 'complex';
  estimatedTime: number;
  researchDirections: string[];
  sourceTypes: string[];
}


export interface ContentSection {
  sectionIndex: number;
  title: string;
  content: string;
  timestamp: Date;
}
