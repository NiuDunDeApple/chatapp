import type { RunnableConfig } from '@langchain/core/runnables';
import type { StructuredTool } from '@langchain/core/tools';
import { createReactAgent } from '@langchain/langgraph/prebuilt';
import { createModel } from '@/app/agent/utils/models';
import { createLangChainTools } from '@/app/agent/utils/tools';
import { getDeepResearchToolIds } from '../config';
import type { DeepResearchState, ResearchPlan } from '../state';
import type { ContentSection } from '../types';
import { messageContentToString } from './utils';

/**
 * 协调查研究节点
 * 并行执行多个章节的研究，最多5个同时进行
 */
export async function coordinateResearchNode(
  // plan: ResearchPlan & { index: number, section: ResearchPlan['sections'][number], originState: DeepResearchState },
  state: DeepResearchState & Partial<{ plan: ResearchPlan & { index: number, section: ResearchPlan['sections'][number] } }>,
  config?: RunnableConfig
): Promise<Partial<DeepResearchState>> {

  const plan = state.plan
  const { section } = plan ?? {};

  const modelId = config?.configurable?.modelId as string | undefined;
  const llm = createModel(modelId);

  const toolsFromConfig = Array.isArray(config?.configurable?.tools)
    ? (config?.configurable?.tools as StructuredTool[])
    : [];
  const tools = toolsFromConfig.length
    ? toolsFromConfig
    : await createLangChainTools(getDeepResearchToolIds());

  const researchPrompt = `你是一个专业的研究专家。请按照以下指示完成章节研究：

重要说明：
- 这是一个单一任务，请一次性完成，不要分步骤或循环
- 直接使用可用的工具完成搜索和内容生成
- 生成完整的章节内容作为最终结果

研究任务：
请完成对指定主题的全面研究，包括：
1. 搜索相关信息和数据
2. 分析和整理内容
3. 生成结构化的章节内容

输出要求：
- 使用 Markdown 格式
- 包含清晰的标题结构
- 提供具体的数据和事实
- 确保内容逻辑连贯、论证充分
- 每个章节应该在合理范围内完整（避免过长或过短）

请直接提供最终的研究成果，不需要额外解释。`;

  // 并行执行所有选中的章节研究
  // const researchPromises = sectionsToResearch.map(async (sectionIndex) => {
  //   const section = plan.sections[sectionIndex];

  const researchAgent = createReactAgent({
    llm,
    tools,
    prompt: researchPrompt,
  });

  const researchInput = {
    messages: [
      {
        role: 'user',
        content: `**原始研究问题**：${state.question}

**当前章节**：
- 标题：${section?.title}
- 描述：${section?.description}
- 优先级：${section?.priority}

**研究要求**：
1. 请围绕原始研究问题"${state.question}"来展开本章内容
2. 首先搜索相关信息，获取最新和准确的数据
3. 分析信息并生成结构化的内容，确保与原始问题高度相关
4. 使用Markdown格式，包含适当的标题和子标题
5. 确保内容专业、准确、有价值，直接回应原始研究问题
6. 长度适中（通常500-1500字）

**重要提醒**：
- 不要偏离原始研究问题
- 所有内容都必须围绕"${state.question}"展开
- 提供具体的数据和事实来支持论点

请直接返回完整的章节内容（Markdown格式）。`,
      },
    ],
  };
  let res
  try {
    const result = await researchAgent.invoke(researchInput, {
      recursionLimit: 200,
    });

    const lastMessage = result.messages[result.messages.length - 1];
    const sectionContent = messageContentToString(lastMessage.content);

    res = {
      sectionIndex: plan?.index,
      title: section?.title,
      content: sectionContent,
      timestamp: new Date(),
    } as ContentSection;


  } catch (error: unknown) {
    res = {
      sectionIndex: plan?.index,
      title: section?.title,
      content: `**研究失败**：${error instanceof Error ? error.message : String(error)}`,
      timestamp: new Date(),
    } as ContentSection;
  }

  const totalSections = plan?.sections?.length || 0;
  const progress = - (1 / totalSections) * 40;

  // 返回所有新完成的章节
  return {
    generatedContent: [res],
    progress,
    status: 'executing',
  };
}
