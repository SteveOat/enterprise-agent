
The technical direction is good: **Next.js + Vercel AI SDK + Vercel AI Gateway + Gemini model first**, then keep sandbox, web research, connectors, billing, and advanced memory as “coming soon.” Vercel AI Gateway is a good starting layer because it gives one API key/endpoint for many models, model switching, usage monitoring, fallbacks, and budget controls. ([Vercel][1]) The AI SDK is also a good fit because it standardizes model calls and gives UI helpers for streaming chat. ([AI SDK][2]) Vercel’s docs currently show Gateway model IDs using a `creator/model-name` format and include Google/Gemini models such as `google/gemini-3-pro`. ([Vercel][3]) Gemini itself supports structured outputs, function calling, long context, and tool-style capabilities, which are useful for future agent expansion. ([Google AI for Developers][4])

---

# Copy-paste prompt for Codex

````md
You are Codex. Build an MVP SaaS product called “Entrepreneur Context Agent”.

The product is an AI business operator for entrepreneurs. It is NOT a generic Manus clone. It is focused on helping entrepreneurs store their business context, update it over time, and use that context to generate strategy, marketing, operations, and action plans.

## Core product idea

Entrepreneurs usually get generic AI answers because the AI does not know their actual business.

This product solves that by creating a persistent “Business Context” for each entrepreneur:

- business name
- industry
- country / market
- language preference
- business model
- products / services
- target customers
- pricing
- sales channels
- marketing channels
- competitors
- current bottlenecks
- quarterly goals
- brand voice
- constraints
- notes / extra context

Then the AI uses that context in every answer.

The product should feel like:

- business strategist
- marketing assistant
- operations assistant
- weekly planning assistant
- simple AI co-founder

Do not build a full autonomous Manus-style sandbox yet. For MVP, focus on business context, chat, structured planning, and artifact generation.

## Tech stack

Use:

- Next.js App Router
- TypeScript
- Tailwind CSS
- Vercel AI SDK
- Vercel AI Gateway as the primary model interface
- Gemini through Vercel AI Gateway as the first model
- PostgreSQL-compatible database via DATABASE_URL
- Drizzle ORM or Prisma; choose the simpler reliable option
- Zod for validation
- Markdown rendering for generated artifacts

Use these packages if appropriate:

- ai
- @ai-sdk/react
- @ai-sdk/gateway
- zod
- drizzle-orm or prisma
- react-markdown
- clsx
- tailwind-merge

Primary AI environment variables:

- AI_GATEWAY_API_KEY
- AI_MODEL=google/gemini-3-pro

Optional future direct Gemini variables, but do not make direct Gemini the default yet:

- GEMINI_API_KEY
- GEMINI_MODEL=gemini-3-flash-preview
- AI_PROVIDER=gateway

The first implementation should call Vercel AI Gateway through the AI SDK. Create an AI provider abstraction so I can later switch providers without rewriting the app.

## Important architecture rule

Create a clean AI provider layer:

- `lib/ai/provider.ts`
- `lib/ai/prompts.ts`
- `lib/ai/schemas.ts`

Do not hardcode model names inside API routes. Use env vars.

Example idea:

```ts
export const DEFAULT_MODEL = process.env.AI_MODEL ?? "google/gemini-3-pro";
````

Use Gateway with the AI SDK. Keep the model string centralized.

## MVP features

Build these features first.

### 1. Landing page

Route: `/`

Purpose:

* Explain the product simply.
* CTA: “Build My Business Context”
* CTA links to `/onboarding`

Hero copy:

“An AI business operator that learns your company and helps you make better weekly decisions.”

Sections:

* Build your business memory
* Get context-aware advice
* Generate weekly action plans
* Create marketing and operations assets
* Coming soon: web research, integrations, documents, team workspace

### 2. Onboarding flow

Route: `/onboarding`

Create a multi-step form that asks:

1. Business basics

   * business name
   * industry
   * country / market
   * preferred language
2. Offer

   * what do you sell?
   * main product/service
   * pricing model
3. Customers

   * target customers
   * main customer pain points
4. Growth

   * current sales channels
   * current marketing channels
   * top 3 business goals
5. Problems

   * top 3 bottlenecks
   * constraints
   * competitors
6. Brand

   * brand voice
   * things the AI should avoid

When submitted:

* Save raw onboarding answers.
* Generate a structured business context JSON using the AI.
* Save it to the database.
* Redirect to `/dashboard`.

Use a Zod schema for business context.

### 3. Dashboard

Route: `/dashboard`

Show:

* business context summary
* top goals
* bottlenecks
* recommended next actions
* quick actions

Quick action buttons:

* Generate weekly action plan
* Create marketing ideas
* Improve my sales process
* Create an SOP
* Analyze a new business idea

Also show “Coming soon” disabled cards:

* Web research agent
* File upload / business document memory
* Gmail / Slack / Notion connectors
* Team workspace
* Advanced autonomous execution

### 4. Business context editor

Route: `/context`

Allow the user to view and edit their business context.

Fields should be editable.

Include a button:

“Improve this context with AI”

This should take the current context and ask AI to clean it, organize it, and identify missing information.

Do not overwrite directly without showing a preview. Show proposed changes and allow user to accept.

### 5. Chat agent

Route: `/chat`

Create a streaming chat UI using Vercel AI SDK.

Every message should include the user’s current business context in the system prompt.

The assistant behavior:

* Give practical business advice.
* Be specific to the business context.
* Do not give generic answers unless context is missing.
* If context is missing, ask 1-3 focused questions.
* Prefer action steps, checklists, scripts, tables, and decision frameworks.
* For financial/legal/tax topics, give general analysis and recommend professional advice.

The chat should persist conversations and messages in the database.

### 6. Weekly action plan generator

Route/API: `/api/agent/weekly-plan`

Input:

* business context
* optional user goal for the week

Output:

Structured JSON and markdown:

```ts
{
  summary: string;
  priorities: Array<{
    title: string;
    why: string;
    expectedImpact: "low" | "medium" | "high";
  }>;
  tasks: Array<{
    title: string;
    description: string;
    category: "sales" | "marketing" | "operations" | "finance" | "product" | "strategy";
    estimatedTime: string;
    difficulty: "easy" | "medium" | "hard";
  }>;
  experiments: Array<{
    title: string;
    hypothesis: string;
    howToRun: string;
    successMetric: string;
  }>;
  risks: string[];
}
```

Save the result as an artifact.

### 7. Artifact system

Artifacts are generated outputs saved for the user.

Artifact types:

* weekly_plan
* marketing_plan
* sales_script
* sop
* idea_analysis
* business_context_report

Routes:

* `/artifacts`
* `/artifacts/[id]`

Artifact page should show:

* title
* type
* created date
* markdown content
* copy button

### 8. Quick generators

Build API routes and UI buttons for:

#### Marketing ideas

Generate:

* 10 content ideas
* 3 campaign angles
* 5 hooks
* 3 offers
* recommended channel strategy

#### Sales process improvement

Generate:

* lead stages
* follow-up script
* objections and responses
* CRM checklist

#### SOP creator

Input: process name, rough notes.

Output:

* purpose
* when to use
* steps
* owner
* checklist
* quality standard

#### Business idea analysis

Input: idea.

Output:

* opportunity
* customer
* risks
* validation plan
* simple scoring
* next action

## Database schema

Create tables similar to this. You may adapt names to your ORM.

### users

For MVP, auth can be simple dev-mode user. Do not build full auth unless easy. But design schema so auth can be added later.

Fields:

* id
* email nullable
* name nullable
* createdAt
* updatedAt

### workspaces

Fields:

* id
* userId
* name
* createdAt
* updatedAt

### business_contexts

Fields:

* id
* workspaceId
* rawAnswersJson
* profileJson
* summary
* version
* createdAt
* updatedAt

### conversations

Fields:

* id
* workspaceId
* title
* createdAt
* updatedAt

### messages

Fields:

* id
* conversationId
* role: user | assistant | system
* content
* metadataJson nullable
* createdAt

### artifacts

Fields:

* id
* workspaceId
* type
* title
* contentMarkdown
* contentJson nullable
* createdAt
* updatedAt

### tasks

Fields:

* id
* workspaceId
* artifactId nullable
* title
* description
* category
* status: todo | doing | done | archived
* priority: low | medium | high
* dueDate nullable
* createdAt
* updatedAt

### agent_runs

Fields:

* id
* workspaceId
* conversationId nullable
* type
* status: running | completed | failed
* inputJson
* outputJson nullable
* error nullable
* createdAt
* updatedAt

## AI prompts

Create reusable prompts in `lib/ai/prompts.ts`.

### System prompt for chat

Use this as the base:

```txt
You are an AI Business Operator for entrepreneurs.

Your job is to help the user make practical business progress using their Business Context.

You are not a generic chatbot. Always adapt your answer to the company, customers, market, goals, bottlenecks, constraints, brand voice, and current stage described in the Business Context.

Rules:
1. Be practical, specific, and action-oriented.
2. Prefer checklists, scripts, examples, plans, and decision frameworks.
3. If business context is missing, ask at most 3 focused questions.
4. Do not invent facts about the user’s business.
5. Clearly separate assumptions from known context.
6. For legal, tax, investment, medical, or regulated advice, provide general information only and recommend a qualified professional.
7. Keep recommendations realistic for a small business or entrepreneur.
8. End with a concrete next step.
```

Then inject:

```txt
Current Business Context:
{businessContext}
```

### Business context builder prompt

```txt
You are creating a structured Business Context profile from entrepreneur onboarding answers.

Turn messy answers into a clean structured profile.

Return valid JSON matching the schema.

Do not invent details. If information is missing, include it in missingInfo.

The profile should be useful for future AI advice, planning, marketing, sales, and operations.
```

### Weekly planner prompt

```txt
You are creating a practical 7-day action plan for an entrepreneur.

Use the Business Context.
Prioritize actions that are realistic, high-leverage, and specific.
Avoid generic startup advice.
Return both structured JSON and a concise markdown plan.
```

## Business context schema

Use this as a TypeScript/Zod target:

```ts
export const BusinessContextSchema = z.object({
  businessName: z.string().optional(),
  industry: z.string().optional(),
  countryOrMarket: z.string().optional(),
  preferredLanguage: z.string().optional(),
  businessModel: z.string().optional(),
  productsOrServices: z.array(z.string()).default([]),
  targetCustomers: z.array(z.string()).default([]),
  customerPainPoints: z.array(z.string()).default([]),
  pricingModel: z.string().optional(),
  salesChannels: z.array(z.string()).default([]),
  marketingChannels: z.array(z.string()).default([]),
  competitors: z.array(z.string()).default([]),
  goals: z.array(z.string()).default([]),
  bottlenecks: z.array(z.string()).default([]),
  constraints: z.array(z.string()).default([]),
  brandVoice: z.string().optional(),
  avoid: z.array(z.string()).default([]),
  strengths: z.array(z.string()).default([]),
  weaknesses: z.array(z.string()).default([]),
  missingInfo: z.array(z.string()).default([]),
  summary: z.string()
});
```

## UX requirements

Keep UI simple, clean, modern SaaS style.

Use:

* left sidebar after onboarding
* pages: Dashboard, Chat, Context, Artifacts, Tasks, Settings
* responsive layout
* clear empty states
* loading states
* error states
* no broken buttons

Tone:

* founder-friendly
* not too corporate
* practical
* calm
* trustworthy

## Suggested file structure

```txt
app/
  page.tsx
  onboarding/page.tsx
  dashboard/page.tsx
  chat/page.tsx
  context/page.tsx
  artifacts/page.tsx
  artifacts/[id]/page.tsx
  tasks/page.tsx
  settings/page.tsx
  api/
    chat/route.ts
    onboarding/route.ts
    business-context/route.ts
    agent/
      weekly-plan/route.ts
      marketing-ideas/route.ts
      sales-process/route.ts
      sop/route.ts
      idea-analysis/route.ts

components/
  app-shell.tsx
  sidebar.tsx
  chat/
    chat-window.tsx
    message-list.tsx
    message-input.tsx
  context/
    context-form.tsx
    context-summary.tsx
  dashboard/
    quick-actions.tsx
    coming-soon-card.tsx
  artifacts/
    artifact-card.tsx
    artifact-viewer.tsx

lib/
  ai/
    provider.ts
    prompts.ts
    schemas.ts
    generate.ts
  db/
    index.ts
    schema.ts
    queries.ts
  utils.ts
  demo-user.ts

types/
  business.ts
  artifacts.ts
```

## API behavior

### `/api/chat`

* Accept UI messages from AI SDK.
* Load active workspace and current business context.
* Use streaming response.
* Use system prompt with injected business context.
* Persist user and assistant messages.
* Return streaming UI message response.

### `/api/onboarding`

* Accept raw onboarding form answers.
* Validate with Zod.
* Save raw answers.
* Ask AI to generate structured business context.
* Save profile JSON.
* Return created business context.

### `/api/business-context`

GET:

* return current business context

PUT:

* validate update
* save updated context
* increment version

### `/api/agent/*`

Each route should:

* load business context
* validate input
* create agent_run status running
* call AI
* save artifact
* mark agent_run completed
* return artifact

## AI implementation details

Use `streamText` for chat.

Use structured generation for context building and weekly planning where possible.

Add a helper:

```ts
export function businessContextToPrompt(context: BusinessContext): string {
  return JSON.stringify(context, null, 2);
}
```

Add a helper:

```ts
export function createBusinessSystemPrompt(context: BusinessContext): string {
  return `${BASE_BUSINESS_OPERATOR_PROMPT}

Current Business Context:
${businessContextToPrompt(context)}
`;
}
```

## Environment variables

Create `.env.example`:

```env
DATABASE_URL="postgresql://..."
AI_GATEWAY_API_KEY=""
AI_MODEL="google/gemini-3-pro"

# Optional future direct Gemini adapter
GEMINI_API_KEY=""
GEMINI_MODEL="gemini-3-flash-preview"
AI_PROVIDER="gateway"

# MVP dev user
DEV_USER_ID="dev-user"
DEV_WORKSPACE_ID="dev-workspace"
```

## README requirements

Create a README with:

* project overview
* setup steps
* env vars
* database migration instructions
* how to run locally
* how to deploy on Vercel
* MVP scope
* coming soon roadmap

## Coming soon roadmap

Add this to README and show disabled UI cards:

### Coming soon v2

* auth and multi-user workspaces
* Stripe billing
* file upload and business document memory
* web research with citations
* vector database / RAG
* Gmail / Slack / Notion / Google Drive connectors
* calendar and task integrations
* sandboxed code execution
* advanced autonomous agent runs
* team collaboration
* audit logs
* mobile app

## Do NOT build yet

Do not build these in MVP:

* autonomous cloud computer / sandbox
* full browser automation
* email sending
* payments
* external connectors
* team permissions
* advanced vector memory
* complex multi-agent orchestration

Only add placeholders / coming soon cards.

## Security requirements

* Never expose API keys to the client.
* All AI calls must happen server-side.
* Validate user input with Zod.
* Add basic error handling.
* Add generic user-facing error messages.
* Store raw AI errors only server-side.
* Avoid dangerous tool execution.
* Do not allow the AI to perform external actions yet.
* Do not claim legal/tax/financial certainty.

## Acceptance criteria

The MVP is done when:

1. `npm run dev` works.
2. User can complete onboarding.
3. Business context is saved.
4. Dashboard displays business context and quick actions.
5. Chat streams responses using Vercel AI Gateway.
6. Chat responses use the saved business context.
7. User can edit business context.
8. User can generate a weekly action plan.
9. Weekly action plan is saved as an artifact.
10. Artifact list and artifact detail pages work.
11. Environment variables are documented.
12. README explains setup and roadmap.
13. No API keys are exposed client-side.
14. TypeScript passes.
15. Lint passes.

## Implementation order

Build in this order:

1. Create Next.js app structure and layout.
2. Add Tailwind and basic app shell.
3. Add database schema and query helpers.
4. Add AI provider abstraction.
5. Add onboarding form.
6. Add business context generation and saving.
7. Add dashboard.
8. Add context editor.
9. Add chat route and chat UI.
10. Add weekly plan generator.
11. Add artifacts pages.
12. Add remaining quick generators.
13. Add README and `.env.example`.
14. Run lint/typecheck and fix issues.

## Final instruction

Make pragmatic engineering choices. Keep the MVP simple but clean. Prefer working end-to-end functionality over over-engineering. Build a foundation that can later become a more advanced agent platform.

````

---

# My recommendation

Start with this MVP name internally:

```txt
Entrepreneur Context Agent
````

Later, you can brand it as something like:

```txt
FounderOS
Business Copilot
VentureContext
SME Operator AI
```

The most important first feature is not “agent automation.” It is:

```txt
Business Context → Context-aware advice → Weekly action plan → Saved artifacts
```

That gives entrepreneurs value immediately and creates the foundation for more Manus-like features later.

[1]: https://vercel.com/docs/ai-gateway "AI Gateway"
[2]: https://ai-sdk.dev/docs/introduction "AI SDK by Vercel"
[3]: https://vercel.com/docs/ai-gateway/models-and-providers "Models & Providers"
[4]: https://ai.google.dev/gemini-api/docs "Gemini generateContent API  |  Google AI for Developers"
