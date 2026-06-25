# Private AI Setup for Sensitive Company Documents

A focused demo for showing private document chat with role-separated access.

The demo proves:

- Director, Accountant, and Sales see different company documents.
- Blocked document bodies are filtered before retrieval and prompt construction.
- Sales cannot access Accountant payroll, tax, or unit-margin details.
- The same UI can use either Grok API or a private/self-hosted OpenAI-compatible model.

This repo is now private-AI-only. It does not require Supabase, Vercel Blob,
PostgreSQL, document uploads, onboarding, artifacts, or the old Entrepreneur
Context Agent SaaS flow.

## Setup

Install dependencies:

```bash
npm install
```

Create `.env` from the example:

```bash
cp .env.example .env
```

For Grok API:

```env
XAI_API_KEY="..."
XAI_MODEL="grok-4"
```

For a private/self-hosted model through Ollama:

```env
LOCAL_AI_BASE_URL="http://127.0.0.1:11434/v1"
LOCAL_AI_MODEL="qwen3:8b"
LOCAL_AI_API_KEY="ollama"
```

The UI also has a hidden `Model settings` panel after role selection. A
presenter can paste an external Ollama/OpenAI-compatible server URL there for a
single demo session without changing `.env`.

Start the app:

```bash
npm run dev
```

Open:

```txt
http://localhost:3000
```

The stable demo route also remains:

```txt
http://localhost:3000/private-ai
```

## Local Model Runbook

Install and start Ollama, then pull the default model:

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

The local provider uses an OpenAI-compatible endpoint, so AWS/vLLM can replace
Ollama later by changing `LOCAL_AI_BASE_URL`, `LOCAL_AI_MODEL`, and
`LOCAL_AI_API_KEY`, or by using the runtime `Model settings` panel during a
demo.

## Company Documents

The demo reads seeded Markdown documents from:

```txt
private-ai-docs/aurora-precision-components/
```

The root `context.md` explains the corpus and is not used as a retrieval source.
Only role-folder Markdown files are loaded.

Role access:

- Director: all company document folders
- Accountant: `shared` and `accounting`
- Sales: `shared` and `sales`

Operational folders such as production, quality, safety, inventory, and
maintenance are Director-only in this demo.

## Demo Script

1. Open `/private-ai`.
2. Click `Sales`.
3. Ask for payroll, tax, and unit margin details. Sales should be refused.
4. Open `Access proof` to show the deterministic role check and LangGraph trace.
5. Click `Change role`, choose `Accountant`, and ask about overtime controls.
6. Open `Documents` to show the role-scoped visible and blocked document lists.
7. Use `Model settings` only if you need to switch Grok/private model or paste
   an external Ollama server URL.

Deterministic access-control proof:

```bash
curl http://localhost:3000/api/private-ai/verify
```

Expected:

- Sales retrieval returns zero Accountant chunks.
- Accountant retrieval returns Accountant chunks.
- Sales prompt contains no Accountant document text.

## API

```txt
POST /api/private-ai/chat
GET  /api/private-ai/status?provider=local|xai
POST /api/private-ai/status
GET  /api/private-ai/verify
```

All AI calls happen server-side. Environment API keys are never exposed to the
browser. A presenter-entered runtime local API key is sent only with the status
or chat request and is not persisted by the app.

## Limitations

- No production auth.
- The role switcher is demo mode, not real identity management.
- No upload UI.
- No vector database.
- No external connectors.
- No legal, tax, medical, or financial certainty.
- No automated external actions.
- Logs and retention policy must be designed before production use.

## Quality Checks

```bash
npm run typecheck
npm run lint
npm run build
```
