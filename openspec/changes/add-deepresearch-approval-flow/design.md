## Context
DeepResearch currently runs a linear plan→execute flow. The new requirement introduces a human approval gate and a plan revision loop, plus a redesigned UI split into plan confirmation and execution dashboard views. The design must align with `docs/requirement/deepresearch-approval-flow.md` and coexist with the active change `add-deepresearch-workflow`.

## Goals / Non-Goals

### Goals
- Add a plan approval gate that halts execution until the user confirms.
- Allow feedback-driven plan revision and re-approval.
- Rebuild the DeepResearch UI into two distinct views (plan confirmation and execution dashboard) without reusing the current page layout.
- Drive UI rendering strictly from node output snapshots (status/plan/content).
- Support refresh/resume using persisted state snapshots.

### Non-Goals
- Changing model/tool selection or tool implementations.
- Altering the research content generation strategy beyond approval gating.
- Adding new data storage systems or external dependencies.

## Decisions
- **State modeling**: Add `waiting_approval` and approval fields to the DeepResearch state to represent the gate explicitly.
- **Workflow control**: Insert a human-approval gate and a revise-plan loop in the graph; execution only starts after approval.
- **UI architecture**: Replace the existing DeepResearch page with two dedicated view components and a status-driven switch.
- **Rendering source of truth**: UI derives all display state from server-provided snapshots; no inferred execution state.
- **Resume strategy**: Use checkpointed state and an explicit approval/feedback action to resume execution.

## Risks / Trade-offs
- **Flow interruptions**: Pausing at approval introduces a multi-request lifecycle and may complicate streaming logic.
- **State compatibility**: Existing sessions created before this change may lack approval fields.
- **Concurrent sessions**: Multiple sessions require careful resume handling to avoid cross-session updates.

## Migration Plan
1. Introduce approval fields and gate in workflow and API layer.
2. Rebuild DeepResearch UI using the new view layout.
3. Ensure state snapshots include approval fields for refresh recovery.
4. Add fallback behavior for legacy sessions (see Open Questions).

## Open Questions
- How should sessions created before this change behave (auto-approve vs forced re-approval)?
- Should the approval gate be optional for power users, or always required?
- Do we need a separate route for confirmation actions, or can we reuse `/api/deepresearch`?
