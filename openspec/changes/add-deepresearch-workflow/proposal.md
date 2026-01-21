# Change: Add DeepResearch Workflow

## Why
需要新增独立深度研究流程，用于结构化研究并生成可发布的 Canvas Artifact。

## What Changes
- 新增 DeepResearch LangGraph 工作流（分析→计划→研究→Canvas 生成）
- 新增独立 API `/api/deepresearch` 与独立研究页 `/deepresearch`
- 研究输出改为 Canvas artifact 并自动发布至 `/artifact/[id]`
- 工具固定：`tavily` + `google_image_generation`，`sequential-thinking` 代码常量可选开关
- 模型统一使用 `createModel(modelId)`，检查点统一 SupabaseSaver

## Impact
- Affected specs: deep-research (new capability)
- Affected code:
  - `app/agent/deepresearch/**` (new)
  - `app/services/deepresearch.service.ts` (new)
  - `app/api/deepresearch/route.ts` (new)
  - `app/deepresearch/page.tsx` (new)
  - `app/canvas/**` (integration reuse)
