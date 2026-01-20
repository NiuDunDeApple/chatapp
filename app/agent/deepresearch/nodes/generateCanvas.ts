import { HumanMessage, SystemMessage } from '@langchain/core/messages';
import type { RunnableConfig } from '@langchain/core/runnables';
import { createModel } from '@/app/agent/utils/models';
import { generateArtifactId, getCanvasSystemPrompt } from '@/app/canvas/canvas-prompt';
import type { DeepResearchState } from '../state';

export async function generateCanvasNode(
  state: DeepResearchState,
  config?: RunnableConfig
): Promise<Partial<DeepResearchState>> {
  const { generatedContent, question } = state;
  const messages = Array.isArray(state.messages) ? state.messages : [];
  const artifactId = generateArtifactId();
  const systemPrompt = getCanvasSystemPrompt(artifactId);

  const sortedContent = [...generatedContent].sort(
    (a, b) => a.sectionIndex - b.sectionIndex
  );

  const reportPrompt = `请基于以下研究问题和章节内容，生成一个可视化的 React 组件，用于展示研究结果。

研究问题：${question}

章节内容：
${sortedContent
      .map(
        (section) => `## ${section.title}
${section.content}`
      )
      .join('\n\n')}

要求：
1. 必须输出 canvasArtifact 标签，使用系统提供的 artifactId
2. 组件应清晰展示研究结构（标题、章节、要点）
3. 包含章节内容的所有内容不要遗漏
4. 使用 TailwindCSS 完成布局与样式，根据内容合适的排版
5. 不要引用外部库（除 lucide-react）
6. 输出代码后必须添加简短的功能总结
`;

  const modelId = config?.configurable?.modelId as string | undefined;
  const llm = createModel(modelId);
  const response = await llm.invoke([
    new SystemMessage(systemPrompt),
    new HumanMessage(reportPrompt),
  ]);

  return {
    finalArtifact: String(response.content),
    status: 'completed',
    progress: 100,
    messages: [...messages, new SystemMessage(systemPrompt), new HumanMessage(reportPrompt), response],
  };
}
