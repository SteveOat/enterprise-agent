import "server-only";

import { generateTextWithProvider } from "@/lib/ai/generate";

const DOCUMENT_SUMMARIZER_PROMPT = `You are summarizing a business document for an entrepreneur's AI Business Operator.

Extract the key information, decisions, data points, and action items from the document.
Focus on information that would be useful for business strategy, operations, marketing, and planning.

Return a concise summary (3-5 paragraphs) that captures:
1. What the document is about
2. Key findings or data points
3. Action items or recommendations
4. Any relevant context for the business

Be specific and practical. Avoid generic statements.`;

export async function summarizeDocument(extractedText: string): Promise<string> {
  const truncatedText = extractedText.length > 15000
    ? extractedText.slice(0, 15000) + "\n\n[Document truncated for processing...]"
    : extractedText;

  const result = await generateTextWithProvider({
    prompt: `Document content:\n${truncatedText}`,
    system: DOCUMENT_SUMMARIZER_PROMPT,
    temperature: 0.3,
    tags: ["feature:document-summarize"]
  });

  return result.text;
}
