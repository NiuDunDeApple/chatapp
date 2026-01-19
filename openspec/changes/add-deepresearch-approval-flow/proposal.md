# Change: Add DeepResearch Plan Approval Flow

## Why
DeepResearch currently executes immediately after plan generation, which prevents users from confirming or refining the plan. The new approval gate aligns execution with user intent and the requirement doc in `docs/requirement/deepresearch-approval-flow.md`.

## What Changes
- Add a plan approval gate between plan generation and research execution.
- Add a feedback loop that regenerates the plan and returns to confirmation.
- Rebuild the DeepResearch UI into two explicit views: plan confirmation and execution dashboard.
- Ensure node outputs drive UI rendering and tool-call visibility.
- Support resume from persisted state snapshots (approval, execution, completion).

## Impact
- Affected specs: `deep-research` (new or extended capability)
- Affected code:
  - `app/agent/deepresearch/**`
  - `app/services/deepresearch.service.ts`
  - `app/api/deepresearch/route.ts`
  - `app/hooks/useDeepResearch.ts`
  - `app/deepresearch/**`
- Related docs: `docs/requirement/deepresearch-approval-flow.md`
- Dependencies: active change `add-deepresearch-workflow`
