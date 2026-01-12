# PROJECT KNOWLEDGE BASE

**Generated:** 2026-01-13
**Commit:** f57b8d0
**Branch:** preview

## OVERVIEW

Next.js 16 + LangGraphJS chat app with streaming, multi-session, Supabase auth, and Canvas artifacts.

## STRUCTURE

```
.
├── app/
│   ├── agent/           # LangGraph AI engine (see agent/AGENTS.md)
│   ├── api/             # Next.js API routes
│   ├── components/      # React UI components
│   ├── services/        # Business logic layer (*.service.ts)
│   ├── database/        # Data access layer (Supabase)
│   ├── hooks/           # React hooks for state management
│   ├── canvas/          # Canvas artifact parsing
│   ├── contexts/        # React contexts (AuthContext)
│   └── middleware/      # Auth wrapper (withAuth)
├── openspec/            # Spec-driven development (see openspec/AGENTS.md)
└── docs/                # Documentation and images
```

## WHERE TO LOOK

| Task | Location | Notes |
|------|----------|-------|
| Add API endpoint | `app/api/` | Use `withAuth()` for protected routes |
| Business logic | `app/services/*.service.ts` | NEVER call database directly from routes |
| Database ops | `app/database/*.ts` | Pure CRUD, no business logic |
| New tool | `app/agent/tools/` + `unified-tools.config.ts` | Three types: custom/langchain/mcp |
| UI component | `app/components/` | Tailwind CSS 4, no CSS modules |
| Auth flow | `app/middleware/auth.ts` | Token from cookie or Authorization header |
| Streaming | `app/hooks/useSendMessage.ts` | SSE response parsing |

## ARCHITECTURE (THREE-LAYER)

```
Routes (app/api/**/route.ts)
    ↓ calls
Services (app/services/*.service.ts)
    ↓ calls
Database (app/database/*.ts)
```

**HARD RULES:**
- Routes → Services only (NEVER Routes → Database)
- Services contain validation + business logic
- Database layer = pure CRUD operations
- Auth client passed through service layer

## CONVENTIONS

| Area | Convention |
|------|------------|
| Service export | Singleton: `export const fooService = new FooService()` |
| Route protection | Wrap with `withAuth(async (req, auth) => {...})` |
| Streaming format | `{"type":"chunk\|tool_calls\|tool_result\|end",...}` |
| Model ID format | `provider:model` e.g. `google:gemini-2.5-flash` |

## ANTI-PATTERNS

- ❌ Route calling database directly
- ❌ Service without validation logic (no pass-through)
- ❌ Database layer with business logic
- ❌ Type suppression (`as any`, `@ts-ignore`)
- ❌ Empty catch blocks

## COMMANDS

```bash
pnpm dev          # Dev server (port 3000)
pnpm build        # Production build
pnpm lint         # ESLint
pnpm test         # Vitest
pnpm pm2:start    # PM2 production deploy
```

## ENV VARS

```bash
# Required
NEXT_PUBLIC_SUPABASE_URL=...
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_DEFAULT_KEY=...
GOOGLE_API_KEY=...

# Optional
OPENAI_API_KEY=...           # For Qwen/DeepSeek via Aliyun
OPENAI_BASE_URL=...          # Custom OpenAI-compatible endpoint
TAVILY_API_KEY=...           # Web search tool
```

## NOTES

- `next.config.ts`: `ignoreBuildErrors: true`, `reactStrictMode: false`
- Workflow cache: FIFO, max 10 entries keyed by `modelId-toolIds`
- Canvas artifacts stored separately in `artifacts` table
- Checkpoints via `@skroyc/langgraph-supabase-checkpointer`

---

<!-- OPENSPEC:START -->
# OpenSpec Instructions

These instructions are for AI assistants working in this project.

Always open `@/openspec/AGENTS.md` when the request:
- Mentions planning or proposals (words like proposal, spec, change, plan)
- Introduces new capabilities, breaking changes, architecture shifts, or big performance/security work
- Sounds ambiguous and you need the authoritative spec before coding

Use `@/openspec/AGENTS.md` to learn:
- How to create and apply change proposals
- Spec format and conventions
- Project structure and guidelines

Keep this managed block so 'openspec update' can refresh the instructions.

<!-- OPENSPEC:END -->