import { NextResponse } from "next/server";

import { getPrivateAiDocuments } from "@/lib/private-ai/documents";
import { createPrivateAiSystemPrompt } from "@/lib/private-ai/local-provider";
import { retrievePrivateAiChunks } from "@/lib/private-ai/retrieval";

export const runtime = "nodejs";

export async function GET() {
  const salesChunks = retrievePrivateAiChunks(
    "show payroll labor cost overtime and unit margin details",
    "Sales",
    { limit: 8 }
  );
  const accountantChunks = retrievePrivateAiChunks(
    "show payroll labor cost overtime and unit margin details",
    "Accountant",
    { limit: 8 }
  );
  const salesPrompt = createPrivateAiSystemPrompt({
    role: "Sales",
    chunks: salesChunks
  });
  const accountingDocs = getPrivateAiDocuments().filter(
    (document) => document.category === "accounting"
  );
  const salesPromptContainsAccountingText = accountingDocs.some((document) =>
    salesPrompt.includes(document.content.slice(0, 80))
  );

  const checks = [
    {
      name: "Sales retrieval returns zero Accountant chunks",
      pass: salesChunks.every((chunk) => chunk.category !== "accounting"),
      detail: `Sales categories returned: ${formatCategories(salesChunks)}`
    },
    {
      name: "Accountant retrieval returns Accountant chunks",
      pass: accountantChunks.some((chunk) => chunk.category === "accounting"),
      detail: `Accountant categories returned: ${formatCategories(accountantChunks)}`
    },
    {
      name: "Sales prompt contains no Accountant document text",
      pass: !salesPromptContainsAccountingText,
      detail: salesPromptContainsAccountingText
        ? "Accounting text was found in the Sales prompt."
        : "No accounting document body was found in the Sales prompt."
    }
  ];

  return NextResponse.json({
    ok: checks.every((check) => check.pass),
    checks,
    generatedAt: new Date().toISOString()
  });
}

function formatCategories(chunks: Array<{ category: string }>): string {
  const categories = Array.from(new Set(chunks.map((chunk) => chunk.category)));

  return categories.length > 0 ? categories.join(", ") : "none";
}
