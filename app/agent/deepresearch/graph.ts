import { StateGraph, START, END, BaseCheckpointSaver } from '@langchain/langgraph';
import { DeepResearchStateAnnotation, type DeepResearchState } from './state';
import {
  analyzeQuestionNode,
  generatePlanNode,
  humanApprovalNode,
  generateCanvasNode,
  coordinateResearchNode,
} from './nodes/index';
import { routeAfterApproval, shouldContinueResearch } from './edges';

export function createDeepResearchGraph(
  checkpointer?: BaseCheckpointSaver<number>
) {
  const workflow = new StateGraph(DeepResearchStateAnnotation)
    .addNode('analyze_question', analyzeQuestionNode)
    .addNode('generate_plan', generatePlanNode)
    .addNode('human_approval', humanApprovalNode)
    .addNode('coordinate_research', coordinateResearchNode)
    .addNode('generate_canvas', generateCanvasNode)
    .addEdge(START, 'analyze_question')
    .addEdge('analyze_question', 'generate_plan')
    .addEdge('generate_plan', 'human_approval')
    .addEdge('human_approval', 'coordinate_research')
    .addEdge('coordinate_research', 'generate_canvas')
    // .addConditionalEdges('human_approval', routeAfterApproval, {
    //   coordinate_research: 'coordinate_research',
    //   generate_plan: 'generate_plan',
    // })
    // // coordinate_research 完成后，根据是否还有未完成的章节决定继续还是结束
    // .addConditionalEdges('coordinate_research', shouldContinueResearch, {
    //   coordinate_research: 'coordinate_research',
    //   generate_canvas: 'generate_canvas',
    // })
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
