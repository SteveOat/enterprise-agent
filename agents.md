# Codex Instructions

You are building the Private AI Setup for Sensitive Company Documents demo.

Read `SPEC.md` before making changes.

Work in small, safe steps.

Priorities:
1. Keep the role-first private AI document demo working end to end.
2. Preserve role separation: blocked documents must not enter retrieval or prompt construction.
3. Use Next.js App Router, TypeScript, Tailwind, Vercel AI SDK, xAI/Grok, private OpenAI-compatible providers, LangGraph, local Markdown docs, and Zod.
4. Do not reintroduce the old SaaS MVP, auth, Supabase/Postgres, Blob upload, vector search, or external tools unless explicitly requested.
5. Do not expose API keys client-side.
6. Prefer simple working code over over-engineering.

Before finishing each task:
- run typecheck
- run lint
- run build when routes, dependencies, or rendering behavior changed
- explain what changed
- list remaining TODOs

## graphify

This project has a knowledge graph at graphify-out/ with god nodes, community structure, and cross-file relationships.

When the user types `/graphify`, invoke the `skill` tool with `skill: "graphify"` before doing anything else.

Rules:
- For codebase questions, first run `graphify query "<question>"` when graphify-out/graph.json exists. Use `graphify path "<A>" "<B>"` for relationships and `graphify explain "<concept>"` for focused concepts. These return a scoped subgraph, usually much smaller than GRAPH_REPORT.md or raw grep output.
- Dirty graphify-out/ files are expected after hooks or incremental updates; dirty graph files are not a reason to skip graphify. Only skip graphify if the task is about stale or incorrect graph output, or the user explicitly says not to use it.
- If graphify-out/wiki/index.md exists, use it for broad navigation instead of raw source browsing.
- Read graphify-out/GRAPH_REPORT.md only for broad architecture review or when query/path/explain do not surface enough context.
- After modifying code, run `graphify update .` to keep the graph current (AST-only, no API cost).

## ponytail

Use Ponytail's lazy senior developer mode for this repo. Lazy means efficient,
not careless: deletion over addition, boring over clever, and the smallest
correct implementation that satisfies the request.

Before writing code, stop at the first rung that holds:

1. Does this need to be built at all? If not, skip it.
2. Does the standard library already do it? Use that.
3. Does the platform or browser already do it? Use that.
4. Does an already-installed dependency solve it? Use that.
5. Can it be one line? Make it one line.
6. Only then, write the minimum code that works.

Do not simplify away trust-boundary validation, data-loss error handling,
security, accessibility, or anything explicitly requested. Non-trivial logic
still needs the smallest runnable check that proves it.
