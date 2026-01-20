import { Command, interrupt, Send } from '@langchain/langgraph';
import { DeepResearchState } from '../state';

export async function humanApprovalNode(state: DeepResearchState) {

  const res = await interrupt({ type: 'waiting_approval', message: '等待用户审批研究计划' });


  if (res.userFeedback || !(state.plan?.sections?.length! > 0)) {
    return new Command({
      update: {
        userFeedback: res.userFeedback
      },
      goto: 'generate_plan',
    });
  } else {
    const tasks = state.plan?.sections?.map?.((section, index) => {
      return new Send('coordinate_research', { ...state, index, section })
    })

    return new Command({
      goto: tasks
    })
  }
}
