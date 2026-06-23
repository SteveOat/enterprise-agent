# Private AI Document Demo Spec

## Product

Private AI Setup for Sensitive Company Documents.

This is a focused demo for sensitive company document chat with visible role
separation. It is not the old Entrepreneur Context Agent SaaS app.

## Goal

Show a working, presentation-ready proof that:

- a user can select Director, Accountant, or Sales demo role;
- each role sees only allowed company documents;
- blocked documents are filtered before retrieval and prompt construction;
- Sales cannot access Accountant payroll, tax, or unit-margin details;
- Accountant and Director can answer from Accountant documents;
- live chat can use Grok API or a private/self-hosted OpenAI-compatible model.

## Stack

- Next.js App Router
- TypeScript
- Tailwind CSS
- Vercel AI SDK
- Grok API through `@ai-sdk/xai`
- Private/self-hosted model through OpenAI-compatible endpoint
- LangGraph for role check, policy gate, retrieval, prompt assembly, and output guardrail flow
- Local filesystem Markdown corpus
- Zod validation

## Routes

Pages:

- `/`
- `/private-ai`

APIs:

- `POST /api/private-ai/chat`
- `GET /api/private-ai/status?provider=local|xai`
- `POST /api/private-ai/status`
- `GET /api/private-ai/verify`

## Documents

Seeded corpus lives at:

```txt
private-ai-docs/aurora-precision-components/
```

The root `context.md` explains the corpus and is not used for retrieval.

## Environment

```env
XAI_API_KEY=""
XAI_MODEL="grok-4"
LOCAL_AI_BASE_URL="http://127.0.0.1:11434/v1"
LOCAL_AI_MODEL="qwen3:8b"
LOCAL_AI_API_KEY="ollama"
```

The UI may override the local provider URL and model from the hidden
`Model settings` panel after role selection. Runtime local settings are
validated server-side and do not change `.env`.

Do not expose API keys client-side.

## Out Of Scope

- old Entrepreneur Context Agent onboarding/dashboard/context/artifact flows
- Supabase/Postgres
- Vercel Blob
- document upload
- production auth
- vector database
- external connectors
- MCP/tool execution
- LangGraph Platform/AWS deployment

## Required Checks

Before finishing changes:

```bash
npm run typecheck
npm run lint
npm run build
```

Runtime proof:

- `/api/private-ai/verify` returns `ok: true`
- Sales blocked query refuses
- Accountant allowed query answers with Accountant sources
- streamed responses do not expose reasoning events
