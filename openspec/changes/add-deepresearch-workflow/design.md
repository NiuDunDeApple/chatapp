## Context
DeepResearch introduces a new LangGraph workflow and a separate UI/HTTP surface while reusing the existing Canvas publishing pipeline.

## Goals / Non-Goals
- Goals: dedicated research flow, canvas output, auto-publish
- Non-Goals: modifying existing chat workflow, changing artifact schema

## Decisions
- Decision: Use a dedicated StateGraph instead of modifying `chatbot.ts`
- Decision: Replace report generation with Canvas artifact node
- Decision: Fixed tool set (tavily + google_image_generation), optional sequential-thinking

## Risks / Trade-offs
- Risk: Larger token usage for full research flows → Mitigation: enforce section loop limits

## Migration Plan
- Add new workflow and endpoints without touching `deepresearchOld`
- Add new page and document usage

## Open Questions
- None
