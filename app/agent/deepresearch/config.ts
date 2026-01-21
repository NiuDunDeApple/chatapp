export const ENABLE_SEQUENTIAL_THINKING = false;

const BASE_TOOL_IDS = ['tavily', 'google_image_generation'] as const;

export function getDeepResearchToolIds(): string[] {
  if (ENABLE_SEQUENTIAL_THINKING) {
    return [...BASE_TOOL_IDS, 'sequential-thinking'];
  }
  return [...BASE_TOOL_IDS];
}
