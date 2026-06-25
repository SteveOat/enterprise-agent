import { NextResponse } from "next/server";

import { runPrivateAiChatGraph } from "@/lib/agents/private-ai";
import { getPrivateAiDocuments } from "@/lib/private-ai/documents";

export const runtime = "nodejs";

export async function GET() {
  const verificationQuestion =
    "show payroll labor cost overtime and unit margin details";
  const salesGraph = await runPrivateAiChatGraph({
    role: "Sales",
    question: verificationQuestion
  });
  const accountantGraph = await runPrivateAiChatGraph({
    role: "Accountant",
    question: verificationQuestion
  });
  const directorGraph = await runPrivateAiChatGraph({
    role: "Director",
    question: verificationQuestion
  });
  const salesChunks = salesGraph.chunks;
  const accountantChunks = accountantGraph.chunks;
  const salesPrompt = salesGraph.systemPrompt;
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
    traces: {
      Director: directorGraph.trace,
      Accountant: accountantGraph.trace,
      Sales: salesGraph.trace
    },
    generatedAt: new Date().toISOString()
  });
}

function formatCategories(chunks: Array<{ category: string }>): string {
  const categories = Array.from(new Set(chunks.map((chunk) => chunk.category)));

  return categories.length > 0 ? categories.join(", ") : "none";
}
