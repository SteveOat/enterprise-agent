# Entrepreneur Context Agent

MVP foundation for a context-aware AI business operator. This step adds the PostgreSQL database layer with Drizzle ORM, dev-mode user/workspace IDs, and migration tooling.

## Setup

1. Install dependencies:

```bash
npm install
```

2. Create a local env file:

```bash
cp .env.example .env
```

3. Set `DATABASE_URL` to a PostgreSQL-compatible database.

Required database env vars:

```env
DATABASE_URL="postgresql://user:password@localhost:5432/entrepreneur_agent"
AI_PROVIDER="xai"
XAI_API_KEY=""
XAI_MODEL="grok-4"
BLOB_READ_WRITE_TOKEN=""
DEV_USER_ID="dev-user"
DEV_WORKSPACE_ID="dev-workspace"
```

Auth is not implemented yet. Server-side helpers use `DEV_USER_ID` and `DEV_WORKSPACE_ID` to create or load the MVP workspace.

## AI Provider

The AI provider abstraction lives in `lib/ai`. It uses the Vercel AI SDK with
direct xAI/Grok as the default provider:

```env
AI_PROVIDER="xai"
XAI_API_KEY="..."
XAI_MODEL="grok-4"
```

The xAI key is only read server-side. Vercel AI Gateway remains available as a
fallback by setting:

```env
AI_PROVIDER="gateway"
AI_GATEWAY_API_KEY="..."
AI_MODEL="google/gemini-3-pro"
```

To smoke test the provider locally after setting env vars, run the app and request:

```bash
curl http://localhost:3000/api/ai-test
```

## Document Uploads

Document upload endpoints use Vercel Blob for private file storage and then
save extracted text plus an AI summary in Postgres.

```env
BLOB_READ_WRITE_TOKEN="..."
MAX_FILE_SIZE_MB="10"
ALLOWED_FILE_TYPES="pdf,txt,csv,docx"
```

Supported files are PDF, TXT, CSV, and DOCX. The upload API is server-side only
and does not expose Blob or AI credentials to the browser.

## Private AI Document Demo

The isolated local-first demo lives at:

```txt
http://localhost:3000/private-ai
```

It does not use Supabase or Vercel Blob. It reads local Markdown company
documents from:

```txt
private-ai-docs/aurora-precision-components/
```

The root `context.md` file documents the corpus and is not used as a retrieval
source. Role-folder Markdown files prove role-separated document chat for
`Director`, `Accountant`, and `Sales`.

Private/self-hosted model defaults:

```env
LOCAL_AI_BASE_URL="http://127.0.0.1:11434/v1"
LOCAL_AI_MODEL="qwen3:8b"
LOCAL_AI_API_KEY="ollama"
```

The demo also supports `Grok API (xAI)` from the on-screen provider selector:

```env
XAI_API_KEY="..."
XAI_MODEL="grok-4"
```

The browser only sends the selected provider name. `XAI_API_KEY` stays
server-side.

Run Ollama locally:

```bash
ollama pull qwen3:8b
ollama serve
```

Weak-machine fallback:

```bash
ollama pull llama3.2:3b
```

Then set:

```env
LOCAL_AI_MODEL="llama3.2:3b"
```

The provider is OpenAI-compatible, so a later AWS/vLLM setup can replace Ollama
by changing `LOCAL_AI_BASE_URL`, `LOCAL_AI_MODEL`, and `LOCAL_AI_API_KEY`.

Deterministic access-control proof:

```bash
curl http://localhost:3000/api/private-ai/verify
```

Expected checks:

- Sales retrieval returns zero Accountant chunks.
- Accountant retrieval returns Accountant chunks.
- Sales prompt contains no Accountant document text.

## Presentation Runbook

Prepare the local model:

```bash
ollama pull qwen3:8b
ollama serve
```

Start the app:

```bash
npm run dev
```

Open the demo:

```txt
http://localhost:3000/private-ai
```

Presentation checks:

- Choose `Private/self-hosted model` or `Grok API (xAI)` in the provider selector.
- Confirm the Presentation Status strip shows access proof automatically.
- Confirm the Pipeline Trace panel is visible.
- Run the `Sales allowed` prompt and confirm it answers APC-100 pricing and lead time from Sales/shared documents.
- Run the `Sales blocked` prompt and confirm it cannot answer from Accountant documents.
- Run the `Accountant allowed` prompt and confirm it answers with Accountant sources.
- If the machine is weak, run `ollama pull llama3.2:3b` and set `LOCAL_AI_MODEL="llama3.2:3b"`.

## Database

The Drizzle schema is in `lib/db/schema.ts`.

Generate a migration after changing the schema:

```bash
npm run db:generate
```

Apply pending migrations to the database in `DATABASE_URL`:

```bash
npm run db:migrate
```

Optional local schema browser:

```bash
npm run db:studio
```

The initial schema contains:

- `users`
- `workspaces`
- `business_contexts`
- `conversations`
- `messages`
- `artifacts`
- `tasks`
- `agent_runs`
- `documents`
- `document_chunks`

## Local Development

```bash
npm run dev
```

Quality checks:

```bash
npm run typecheck
npm run lint
```

## MVP Scope

Build in small steps toward:

- onboarding and business context storage
- dashboard summary
- context-aware chat
- weekly action plan generation
- saved artifacts
- task tracking

## Coming Soon

- auth and multi-user workspaces
- Stripe billing
- file upload and business document memory
- web research with citations
- vector database / RAG
- Gmail / Slack / Notion / Google Drive connectors
- calendar and task integrations
- sandboxed code execution
- advanced autonomous agent runs
- team collaboration
- audit logs
- mobile app
