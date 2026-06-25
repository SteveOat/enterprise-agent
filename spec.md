# Private AI Document Demo Spec

## Product

Private AI Setup for Sensitive Company Documents.

This is a focused demo for sensitive company document chat with visible role
separation. It now uses a vendored OpenManus MIT Python base for the locked-down
agent backend while keeping the existing role-first Next.js UI.

## Goal

Show a working, presentation-ready proof that:

- a user can select Director, Accountant, or Sales demo role;
- each role sees only allowed company documents;
- blocked documents are filtered before retrieval and prompt construction;
- Sales cannot access Accountant payroll, tax, or unit-margin details;
- Accountant and Director can answer from Accountant documents;
- live chat can use Grok API or a private/self-hosted OpenAI-compatible model;
- the default OpenManus path exposes no browser, Python execution, shell, file
  editing, or MCP tools.

## Stack

- Next.js App Router for the user-facing role-first UI
- TypeScript
- Tailwind CSS
- OpenManus vendored under `openmanus/` as the Python agent base
- Locked-down Python private-AI bridge at `openmanus/app/private_ai/`
- Grok API through xAI's OpenAI-compatible endpoint
- Private/self-hosted model through OpenAI-compatible endpoint
- Local filesystem Markdown corpus
- Zod validation

## Routes

Pages:

- `/`
- `/private-ai`

APIs:

- `POST /api/private-ai/chat`
- `GET /api/private-ai/roles`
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
PYTHON_BIN="python"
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
- production OpenManus tool execution
- browser automation, Python execution, shell, file editing, or MCP in the
  default private-AI mode

## Required Checks

Before finishing changes:

```bash
npm run typecheck
npm run lint
npm run build
python openmanus/private_ai_cli.py verify
```

Runtime proof:

- `/api/private-ai/verify` returns `ok: true`
- Sales blocked query refuses
- Accountant allowed query answers with Accountant sources
- streamed responses do not expose reasoning events
