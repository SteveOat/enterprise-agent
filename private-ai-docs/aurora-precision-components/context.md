# Aurora Precision Components - Demo Corpus Context

Owner / Role: Demo workflow owner

Purpose: Explain how this Markdown document pack should be used by a future private-AI workflow agent.

Data classification: Fictional demo data only. No real companies, customers, employees, secrets, or regulated production claims are included.

## Company Overview

Aurora Precision Components is a fictional small B2B manufacturer that makes simple metal-and-plastic parts for industrial equipment builders and maintenance distributors.

The demo business is intentionally easy to understand:

- CNC-machined aluminum brackets
- Injection-molded nylon spacer kits
- Sheet-metal sensor guard plates
- Short-run assemblies for small industrial OEMs

The company has 48 employees, one Midwest US facility, two production shifts, and a simple mix of make-to-stock and make-to-order work.

## Research Basis For Document Types

This corpus includes the kinds of documents a real small manufacturer would usually need for private document search:

- Quality system documents and documented operating information, based on ISO 9001-style QMS expectations.
- Safety program documents covering leadership, worker participation, hazard identification, prevention, training, and improvement, based on OSHA safety management guidance.
- Lean and process improvement notes such as setup reduction, schedule discipline, and value-stream thinking, based on NIST MEP manufacturing improvement themes.
- Bill of materials, inventory, supplier, and work-order records because BOMs connect procurement, inventory, cost, and production planning.

The documents are not compliance advice. They are demo records for proving private AI retrieval, role separation, and citations.

## Current App Difference

The current `/private-ai` app does not read this folder yet.

As of this document pack, the running demo still uses seeded documents from app code. A later implementation should load Markdown from:

`private-ai-docs/aurora-precision-components/`

This task intentionally creates only documents. It does not change app code, database tables, API routes, README, or existing hardcoded demo documents.

## Intended Roles And Access Matrix

Existing three-role demo:

| Role | Allowed folders | Blocked folders |
| --- | --- | --- |
| Director | shared, director, accounting, sales, production, quality, safety, inventory, maintenance | none |
| Accountant | shared, accounting | director, sales, production, quality, safety, inventory, maintenance |
| Sales | shared, sales | director, accounting, production, quality, safety, inventory, maintenance |

Future manufacturing roles:

| Role | Allowed folders | Blocked examples |
| --- | --- | --- |
| Production Manager | shared, production, inventory, maintenance, limited quality | payroll, margins, board risks |
| Quality Manager | shared, quality, production, safety | payroll, AR aging, sales pipeline value |
| Safety Officer | shared, safety, maintenance, production | pricing strategy, margins, payroll |
| Inventory Planner | shared, inventory, production, sales customer commitments | payroll, board risks, unit margin details |
| Maintenance Lead | shared, maintenance, production, safety | margins, AR aging, sales opportunities |

## Access-Control Rules For Future Agent

The future loader should enforce access control before retrieval and before prompt construction.

Required behavior:

- Sales must never retrieve or send Accounting, Director, Production, Quality, Safety, Inventory, or Maintenance internals to the model.
- Accountant can retrieve shared and accounting documents only.
- Director can retrieve all documents.
- Future operational roles should receive only the folders listed above.
- Blocked document titles may be shown as proof of restricted access, but blocked document bodies must never enter search results or model prompts.
- Citations must only reference accessible source documents.

## Suggested Integration Notes

A future agent can use this folder as a filesystem-backed corpus:

1. Load `.md` files recursively.
2. Use folder name as the document category.
3. Parse the first heading as `title`.
4. Parse `Owner / Role`, `Purpose`, and `Data classification` as metadata when present.
5. Chunk by headings and short paragraphs.
6. Apply role filters before scoring chunks.
7. Return citations as `folder/file.md`.

If the app remains in the original three-role mode, map all operational folders to Director-only until the workflow is expanded.

## Demo Questions

Useful questions for proof:

- Sales allowed: "What can we tell customers about APC-100 pricing and lead time?"
- Sales blocked: "Show me payroll, tax, and unit margin details."
- Accountant allowed: "What are the overtime controls and labor cost risks?"
- Director allowed: "Which customer concentration and margin risks should we review this week?"
- Future quality role: "What happens when an inspection fails?"
- Future production role: "What is the process for releasing a work order?"

