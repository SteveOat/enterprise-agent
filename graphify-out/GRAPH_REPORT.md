# Graph Report - enteprenuer_agent  (2026-06-24)

## Corpus Check
- 53 files · ~20,428 words
- Verdict: corpus is large enough that graph structure adds value.

## Summary
- 555 nodes · 1012 edges · 47 communities (45 shown, 2 thin omitted)
- Extraction: 100% EXTRACTED · 0% INFERRED · 0% AMBIGUOUS · INFERRED: 1 edges (avg confidence: 0.8)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `d852e905`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- [[_COMMUNITY_Community 0|Community 0]]
- [[_COMMUNITY_Community 1|Community 1]]
- [[_COMMUNITY_Community 2|Community 2]]
- [[_COMMUNITY_Community 3|Community 3]]
- [[_COMMUNITY_Community 4|Community 4]]
- [[_COMMUNITY_Community 5|Community 5]]
- [[_COMMUNITY_Community 6|Community 6]]
- [[_COMMUNITY_Community 7|Community 7]]
- [[_COMMUNITY_Community 8|Community 8]]
- [[_COMMUNITY_Community 9|Community 9]]
- [[_COMMUNITY_Community 10|Community 10]]
- [[_COMMUNITY_Community 11|Community 11]]
- [[_COMMUNITY_Community 12|Community 12]]
- [[_COMMUNITY_Community 13|Community 13]]
- [[_COMMUNITY_Community 14|Community 14]]
- [[_COMMUNITY_Community 15|Community 15]]
- [[_COMMUNITY_Community 16|Community 16]]
- [[_COMMUNITY_Community 17|Community 17]]
- [[_COMMUNITY_Community 18|Community 18]]
- [[_COMMUNITY_Community 19|Community 19]]
- [[_COMMUNITY_Community 20|Community 20]]
- [[_COMMUNITY_Community 21|Community 21]]
- [[_COMMUNITY_Community 22|Community 22]]
- [[_COMMUNITY_Community 23|Community 23]]
- [[_COMMUNITY_Community 24|Community 24]]
- [[_COMMUNITY_Community 25|Community 25]]
- [[_COMMUNITY_Community 26|Community 26]]
- [[_COMMUNITY_Community 27|Community 27]]
- [[_COMMUNITY_Community 28|Community 28]]
- [[_COMMUNITY_Community 29|Community 29]]
- [[_COMMUNITY_Community 30|Community 30]]
- [[_COMMUNITY_Community 31|Community 31]]
- [[_COMMUNITY_Community 32|Community 32]]
- [[_COMMUNITY_Community 33|Community 33]]
- [[_COMMUNITY_Community 34|Community 34]]
- [[_COMMUNITY_Community 35|Community 35]]
- [[_COMMUNITY_Community 36|Community 36]]
- [[_COMMUNITY_Community 37|Community 37]]
- [[_COMMUNITY_Community 38|Community 38]]
- [[_COMMUNITY_Community 39|Community 39]]

## God Nodes (most connected - your core abstractions)
1. `PrivateAiRole` - 22 edges
2. `cn()` - 21 edges
3. `buildPrivateAiTruthDashboard()` - 17 edges
4. `dependencies` - 16 edges
5. `compilerOptions` - 16 edges
6. `extractBulletsFromSection()` - 13 edges
7. `createSource()` - 12 edges
8. `getPrivateAiDocuments()` - 11 edges
9. `PrivateAiDemo()` - 10 edges
10. `buildAccessProof()` - 10 edges

## Surprising Connections (you probably didn't know these)
- `cn()` --calls--> `clsx`  [INFERRED]
  lib/utils.ts → package.json
- `POST()` --calls--> `runPrivateAiChatGraph()`  [EXTRACTED]
  app/api/private-ai/chat/route.ts → lib/agents/private-ai.ts
- `PrivateAiPage()` --calls--> `getLocalAiConfig()`  [EXTRACTED]
  app/private-ai/page.tsx → lib/private-ai/local-provider.ts
- `PrivateAiDemo()` --calls--> `getRoleAgentProfile()`  [EXTRACTED]
  app/private-ai/private-ai-demo.tsx → lib/private-ai/role-agents.ts
- `PrivateAiDemo()` --calls--> `isRestrictedAccountingQuestion()`  [EXTRACTED]
  app/private-ai/private-ai-demo.tsx → lib/private-ai/policy.ts

## Communities (47 total, 2 thin omitted)

### Community 0 - "Community 0"
Cohesion: 0.06
Nodes (50): Message(), MessageContent(), MessageContentProps, MessageProps, MessageResponse, MessageResponseProps, geist, metadata (+42 more)

### Community 1 - "Community 1"
Cohesion: 0.13
Nodes (37): buildAccessProof(), canAccessCategory(), getAllowedCategories(), PrivateAiAccessProof, ROLE_ACCESS, ROLE_DESCRIPTIONS, CORPUS_ROOT, createPrivateAiDocumentFromFile() (+29 more)

### Community 2 - "Community 2"
Cohesion: 0.05
Nodes (36): dependencies, ai, @ai-sdk/openai-compatible, @ai-sdk/react, @ai-sdk/xai, clsx, @langchain/langgraph, lucide-react (+28 more)

### Community 3 - "Community 3"
Cohesion: 0.15
Nodes (29): getTextFromUiMessage(), POST(), PrivateAiChatRequestSchema, checkLocalAiStatus(), checkPrivateAiProviderStatus(), getLocalAiConfig(), getLocalAiLanguageModel(), getPrivateAiLanguageModel() (+21 more)

### Community 4 - "Community 4"
Cohesion: 0.23
Nodes (31): buildAccountingSection(), buildDirectorSection(), buildInventorySection(), buildMaintenanceSection(), buildPrivateAiTruthDashboard(), buildProductionSection(), buildQualitySection(), buildSafetySection() (+23 more)

### Community 5 - "Community 5"
Cohesion: 0.15
Nodes (21): createRoleAgentSubgraph(), createTraceStep(), privateAiGraph, PrivateAiState, PrivateAiStateValue, roleAgentSubgraphs, runPrivateAiChatGraph(), runRoleAgentSubgraph() (+13 more)

### Community 6 - "Community 6"
Cohesion: 0.09
Nodes (22): API, code:bash (npm install), code:env (LOCAL_AI_MODEL="llama3.2:3b"), code:txt (private-ai-docs/aurora-precision-components/), code:bash (curl http://localhost:3000/api/private-ai/verify), code:txt (POST /api/private-ai/chat), code:bash (npm run typecheck), code:bash (cp .env.example .env) (+14 more)

### Community 7 - "Community 7"
Cohesion: 0.1
Nodes (19): compilerOptions, allowJs, esModuleInterop, incremental, isolatedModules, jsx, lib, module (+11 more)

### Community 8 - "Community 8"
Cohesion: 0.15
Nodes (12): code:txt (private-ai-docs/aurora-precision-components/), code:env (XAI_API_KEY=""), code:bash (npm run typecheck), Documents, Environment, Goal, Out Of Scope, Private AI Document Demo Spec (+4 more)

### Community 9 - "Community 9"
Cohesion: 0.2
Nodes (8): Access-Control Rules For Future Agent, Aurora Precision Components - Demo Corpus Context, Company Overview, Current App Difference, Demo Questions, Intended Roles And Access Matrix, Research Basis For Document Types, Suggested Integration Notes

### Community 10 - "Community 10"
Cohesion: 0.2
Nodes (9): Documents, Environment, Goal, Out Of Scope, Private AI Document Demo Spec, Product, Required Checks, Routes (+1 more)

### Community 11 - "Community 11"
Cohesion: 0.22
Nodes (8): API, Company Documents, Demo Script, Limitations, Local Model Runbook, Private AI Setup for Sensitive Company Documents, Quality Checks, Setup

### Community 12 - "Community 12"
Cohesion: 0.25
Nodes (6): Accounts Receivable Aging, AR Summary, Cash Planning Note, Collection Rules, Late Account Notes, Sales Communication Boundary

### Community 13 - "Community 13"
Cohesion: 0.25
Nodes (6): Cost Risks, Labor Rate Assumptions, Overtime Controls, Payroll And Labor Costs, Payroll Summary, Role Boundary

### Community 14 - "Community 14"
Cohesion: 0.25
Nodes (6): Accounting Recommendations, Costing Method, Margin Drivers, Product Cost Snapshot, Role Boundary, Unit Economics And Margin

### Community 15 - "Community 15"
Cohesion: 0.25
Nodes (6): Access Rule, Board Risk Notes, Decisions Needed, Main Risk Themes, Risk Register, Sensitive Notes

### Community 16 - "Community 16"
Cohesion: 0.25
Nodes (6): Customer And Margin Review, Customer Concentration, Margin By Product Family, Next Review, Pricing Decision Notes, Sales Boundary

### Community 17 - "Community 17"
Cohesion: 0.25
Nodes (6): 2026 Strategy, Confidential Priorities, KPI Targets, Leadership Concerns, Role Boundary, Strategy And KPIs

### Community 18 - "Community 18"
Cohesion: 0.25
Nodes (6): Cycle Counting, Hold Material, Inventory Categories, Inventory Control Policy, Reorder Points, Role Boundary

### Community 19 - "Community 19"
Cohesion: 0.25
Nodes (6): Approved Substitutions, Procurement Watch Items, Role Boundary, Supplier Issue Escalation, Supplier List And Lead Times, Supplier Summary

### Community 20 - "Community 20"
Cohesion: 0.25
Nodes (6): Corrective Actions, Machine Downtime Log, Pattern Notes, Production Impact, Recent Downtime Events, Role Boundary

### Community 21 - "Community 21"
Cohesion: 0.25
Nodes (6): Downtime Escalation, Maintenance Goals, Monthly Tasks, Preventive Maintenance Plan, Role Boundary, Weekly Tasks

### Community 22 - "Community 22"
Cohesion: 0.25
Nodes (6): In-Process Controls, Role Boundary, Schedule Discipline, Traveler Contents, Work Order Process, Work Order Release

### Community 23 - "Community 23"
Cohesion: 0.25
Nodes (6): APC-100 Checks, APC-200 Checks, APC-300 Checks, First-Piece Inspection, Inspection Checklist, Role Boundary

### Community 24 - "Community 24"
Cohesion: 0.25
Nodes (6): Incident Follow-Up, Machine Guarding And PPE, Machine Guarding Rules, PPE By Area, Role Boundary, Stop-Work Conditions

### Community 25 - "Community 25"
Cohesion: 0.25
Nodes (6): Approved Discovery Questions, CRM Opportunities, Escalation Rules, Pipeline Snapshot, Role Boundary, Sales Priorities

### Community 26 - "Community 26"
Cohesion: 0.25
Nodes (6): Company Overview, Company Profile, Customers, Demo Note, Operating Model, Shared Priorities

### Community 27 - "Community 27"
Cohesion: 0.25
Nodes (6): Bill Of Materials, BOM - Product APC-100, Key Planning Facts, Product Definition, Role Boundary, Routing Summary

### Community 28 - "Community 28"
Cohesion: 0.25
Nodes (6): Capacity Notes, Production Schedule, Role Boundary, Rush Order Rules, Schedule Risk, Week Plan

### Community 29 - "Community 29"
Cohesion: 0.25
Nodes (6): Containment Steps, Corrective Action Triggers, Disposition Options, Nonconformance And CAPA, Nonconformance Definition, Role Boundary

### Community 30 - "Community 30"
Cohesion: 0.25
Nodes (6): Documented Information, Improvement Focus, Inspection Approach, Quality Manual Summary, Quality Policy, Role Boundary

### Community 31 - "Community 31"
Cohesion: 0.25
Nodes (6): Core Activities, Hazard Reporting, Program Principles, Role Boundary, Safety Program, Training Records

### Community 32 - "Community 32"
Cohesion: 0.25
Nodes (6): Can Aurora Handle Custom Work?, Customer FAQ, How Does Aurora Handle Quality Problems?, What Are Standard Lead Times?, What Does Aurora Make?, What Should Sales Not Say?

### Community 33 - "Community 33"
Cohesion: 0.25
Nodes (6): Approved Product Pricing, Discount Rules, Lead-Time Language, Pricing Sheet, Role Boundary, Setup And Change Fees

### Community 34 - "Community 34"
Cohesion: 0.25
Nodes (6): Change Request Rules, Communication Standards, Customer Commitments, Quality Commitments, Role Boundary, Standard Lead Times

### Community 35 - "Community 35"
Cohesion: 0.25
Nodes (6): APC-100 Adjustable Mounting Bracket Kit, APC-200 Nylon Spacer Kit, APC-300 Sensor Guard Plate, Out Of Scope, Product Catalog, Product Promise

### Community 36 - "Community 36"
Cohesion: 0.5
Nodes (3): Codex Instructions, graphify, ponytail

### Community 37 - "Community 37"
Cohesion: 0.5
Nodes (3): Codex Instructions, graphify, ponytail

## Knowledge Gaps
- **223 isolated node(s):** `nextConfig`, `graphify`, `ponytail`, `code:bash (npm install)`, `code:bash (cp .env.example .env)` (+218 more)
  These have ≤1 connection - possible missing edges or undocumented components.
- **2 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `cn()` connect `Community 0` to `Community 2`?**
  _High betweenness centrality (0.061) - this node is a cross-community bridge._
- **Why does `clsx` connect `Community 2` to `Community 0`?**
  _High betweenness centrality (0.052) - this node is a cross-community bridge._
- **What connects `nextConfig`, `graphify`, `ponytail` to the rest of the system?**
  _223 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `Community 0` be split into smaller, more focused modules?**
  _Cohesion score 0.06 - nodes in this community are weakly interconnected._
- **Should `Community 1` be split into smaller, more focused modules?**
  _Cohesion score 0.13 - nodes in this community are weakly interconnected._
- **Should `Community 2` be split into smaller, more focused modules?**
  _Cohesion score 0.05 - nodes in this community are weakly interconnected._
- **Should `Community 6` be split into smaller, more focused modules?**
  _Cohesion score 0.09 - nodes in this community are weakly interconnected._