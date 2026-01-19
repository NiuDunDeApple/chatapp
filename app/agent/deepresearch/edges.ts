import type { DeepResearchState } from './state';

export function shouldContinueResearch(state: DeepResearchState): string {
  const { plan, generatedContent } = state;

  if (!plan?.sections?.length) {
    return 'generate_canvas';
  }

  // 确保 generatedContent 是数组
  const content = Array.isArray(generatedContent) ? generatedContent : [];
  const completedSections = content
    .map((section) => Number(section.sectionIndex))
    .filter((sectionIndex) => Number.isFinite(sectionIndex));
  const uniqueCompletedCount = new Set(completedSections).size;
  const allCompleted =
    uniqueCompletedCount >= plan.sections.length ||
    content.length >= plan.sections.length ||
    plan.sections.every((_, index) => completedSections.includes(index));

  // 如果所有章节都完成，生成最终canvas
  if (allCompleted) {
    return 'generate_canvas';
  }

  // 否则继续协调并行研究
  return 'coordinate_research';
}

export function routeAfterApproval(state: DeepResearchState): string {
  const { approvalStatus } = state;

  if (approvalStatus === 'approved') {
    // 批准后直接进入并行研究协调流程
    return 'coordinate_research';
  }

  if (approvalStatus === 'rejected') {
    return 'generate_plan';
  }

  return 'generate_plan';
}
