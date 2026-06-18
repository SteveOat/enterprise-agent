import "server-only";

import { getPrivateAiDocumentsForRole } from "./documents";
import type { PrivateAiChunk, PrivateAiDocument, PrivateAiRole } from "./types";

const STOP_WORDS = new Set([
  "about",
  "after",
  "again",
  "also",
  "and",
  "are",
  "can",
  "cannot",
  "could",
  "details",
  "for",
  "from",
  "give",
  "how",
  "into",
  "our",
  "please",
  "show",
  "that",
  "the",
  "this",
  "what",
  "when",
  "with",
  "would",
  "you"
]);

export function retrievePrivateAiChunks(
  query: string,
  role: PrivateAiRole,
  options: { limit?: number } = {}
): PrivateAiChunk[] {
  const terms = tokenize(query);

  if (terms.length === 0) {
    return [];
  }

  const chunks = getPrivateAiDocumentsForRole(role).flatMap(chunkDocument);

  return chunks
    .map((chunk) => scoreChunk(chunk, terms))
    .filter((chunk) => chunk.score > 0)
    .sort((a, b) => b.score - a.score || a.title.localeCompare(b.title))
    .slice(0, options.limit ?? 5);
}

export function createPrivateAiSourcePrompt(chunks: PrivateAiChunk[]): string {
  if (chunks.length === 0) {
    return "No accessible source excerpts matched the user question.";
  }

  return chunks
    .map(
      (chunk, index) => `[${index + 1}] ${chunk.title} (${chunk.category})
${chunk.content.trim()}`
    )
    .join("\n\n");
}

function chunkDocument(document: PrivateAiDocument): PrivateAiChunk[] {
  const sections = document.content
    .replace(/\r\n/g, "\n")
    .trim()
    .split(/\n(?=##\s)/g)
    .map((section) => section.trim())
    .filter(Boolean);

  return sections.map((section, index) => ({
    ...document,
    chunkId: `${document.id}-${index + 1}`,
    content: section,
    score: 0,
    matchedTerms: []
  }));
}

function scoreChunk(chunk: PrivateAiChunk, terms: string[]): PrivateAiChunk {
  const haystack = `${chunk.title}\n${chunk.summary}\n${chunk.content}`.toLowerCase();
  const title = chunk.title.toLowerCase();
  const matchedTerms = terms.filter((term) => haystack.includes(term));
  const score = matchedTerms.reduce((total, term) => {
    const occurrences = haystack.split(term).length - 1;
    const titleBoost = title.includes(term) ? 3 : 0;

    return total + occurrences + titleBoost;
  }, 0);

  return {
    ...chunk,
    score,
    matchedTerms
  };
}

function tokenize(input: string): string[] {
  const terms = input
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .split(" ")
    .map((term) => term.trim())
    .filter((term) => term.length > 2 && !STOP_WORDS.has(term));

  return Array.from(new Set(terms));
}
