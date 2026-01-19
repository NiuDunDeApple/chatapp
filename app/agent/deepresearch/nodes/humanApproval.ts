import { Command, interrupt } from '@langchain/langgraph';

export async function humanApprovalNode() {

  const res = await interrupt({ type: 'waiting_approval', message: '等待用户审批研究计划' });
  console.log("%c Line:16 🥥 res", "color:#ed9ec7", res);

  if (res.userFeedback)
    return new Command({
      update: {
        userFeedback: res.userFeedback
      },
      goto: 'generate_plan',
    });

  else {
    return {}
  }
}
