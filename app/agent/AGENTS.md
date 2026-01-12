# AGENT MODULE

LangGraph-based AI engine with streaming, tools, and checkpointing.

## STRUCTURE

```
agent/
├── chatbot.ts              # Core workflow: StateGraph + ToolNode
├── index.ts                # Public exports
├── config/
│   └── unified-tools.config.ts  # Tool registry (custom/langchain/mcp)
├── tools/                  # Custom tool implementations
│   ├── calculator.tool.ts
│   ├── weather.tool.ts
│   ├── current-time.tool.ts
│   └── search.tool.ts
├── utils/
│   ├── models.ts           # Model factory (Google/OpenAI)
│   ├── tools.ts            # Tool loading logic
│   └── tools-init.ts       # Initialization helpers
└── types/
    └── tool.types.ts       # UnifiedToolConfig interface
```

## WHERE TO LOOK

| Task | File | Notes |
|------|------|-------|
| Add custom tool | `tools/*.tool.ts` + `config/unified-tools.config.ts` | Export schema + handler |
| Add LangChain tool | `config/unified-tools.config.ts` | Set `type: 'langchain'`, provide importPath |
| Add MCP tool | `config/unified-tools.config.ts` | Set `type: 'mcp'`, provide mcpConfig |
| Change model | `utils/models.ts` | Format: `provider:model` |
| Modify workflow | `chatbot.ts` | StateGraph, ToolNode, conditional edges |

## TOOL TYPES

```typescript
// 1. Custom - handler defined in code
{ type: 'custom', schema, handler }

// 2. LangChain - dynamic import
{ type: 'langchain', langChainTool: { importPath, className, options } }

// 3. MCP - external server via stdio
{ type: 'mcp', mcpServer, mcpConfig: { command, args, transport } }
```

## WORKFLOW FLOW

```
START → chatbot → [has tool_calls?]
                    ├─ yes → tools → chatbot (loop)
                    └─ no  → END
```

## CONVENTIONS

- Tool ID = kebab-case: `current_time`, `sequential-thinking`
- Model ID = `provider:model`: `google:gemini-2.5-flash`, `openai:qwen-max`
- Workflow cache key = `${modelId}-${toolIds.sort().join(',')}`
- Checkpointer = `SupabaseSaver` (per-user when client provided)

## ANTI-PATTERNS

- ❌ Hardcoding model names (use `createModel()`)
- ❌ Tool without schema (LangChain requires Zod schema)
- ❌ MCP tool without proper mcpConfig
- ❌ Direct LLM calls bypassing workflow (breaks checkpointing)

## NOTES

- System prompt injected per-request (Canvas artifact ID)
- FIFO workflow cache (max 10 entries)
- Tools bound to model only if `toolIds.length > 0`
