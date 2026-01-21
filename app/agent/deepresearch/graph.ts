import { StateGraph, START, END, BaseCheckpointSaver } from '@langchain/langgraph';
import type { RunnableConfig } from '@langchain/core/runnables';
import { DeepResearchStateAnnotation, type DeepResearchState } from './state';
import {
  analyzeQuestionNode,
  generatePlanNode,
  humanApprovalNode,
  generateCanvasNode,
  coordinateResearchNode,
} from './nodes/index';

type NodeFunction = (
  state: DeepResearchState,
  config?: RunnableConfig
) => Promise<Partial<DeepResearchState>> | Partial<DeepResearchState>;

function withLogging(nodeName: string, nodeFunc: NodeFunction): NodeFunction {
  return async (state: DeepResearchState, config?: RunnableConfig) => {
    console.log(`\n========== [${nodeName}] INPUT ==========`);
    console.log(JSON.stringify({
      question: state.question,
      status: state.status,
      progress: state.progress,
      analysisExists: !!state.analysis,
      planExists: !!state.plan,
      generatedContentCount: state.generatedContent?.length ?? 0,
      approvalStatus: state.approvalStatus,
      userFeedback: state.userFeedback,
      error: state.error,
    }, null, 2));

    const result = await nodeFunc(state, config);

    console.log(`\n========== [${nodeName}] OUTPUT ==========`);
    console.log(JSON.stringify({
      status: result.status,
      progress: result.progress,
      analysisExists: !!result.analysis,
      planExists: !!result.plan,
      generatedContentCount: result.generatedContent?.length,
      approvalStatus: result.approvalStatus,
      userFeedback: result.userFeedback,
      error: result.error,
      finalArtifactExists: !!result.finalArtifact,
    }, null, 2));
    console.log(`========== [${nodeName}] END ==========\n`);

    return result;
  };
}

export function createDeepResearchGraph(
  checkpointer?: BaseCheckpointSaver<number>
) {
  const workflow = new StateGraph(DeepResearchStateAnnotation)
    .addNode('analyze_question', withLogging('analyze_question', analyzeQuestionNode))
    .addNode('generate_plan', withLogging('generate_plan', generatePlanNode))
    .addNode('human_approval', humanApprovalNode, { ends: ['generate_plan', 'coordinate_research'] })
    .addNode('coordinate_research', withLogging('coordinate_research', coordinateResearchNode))
    .addNode('generate_canvas', withLogging('generate_canvas', generateCanvasNode))
    .addEdge(START, 'analyze_question')
    .addEdge('analyze_question', 'generate_plan')
    .addEdge('generate_plan', 'human_approval')
    .addEdge('coordinate_research', 'generate_canvas')
    .addEdge('generate_canvas', END);

  return workflow.compile({ checkpointer });
}

export function createInitialState(
  question: string
): Partial<DeepResearchState> {
  return {
    question,
    generatedContent: [],
    status: 'analyzing',
    progress: 0,
    messages: [],
  };
}

export function validateState(state: Partial<DeepResearchState>): boolean {
  return !!(
    state.question &&
    state.status &&
    typeof state.progress === 'number'
  );
}


export const graph = createDeepResearchGraph();
