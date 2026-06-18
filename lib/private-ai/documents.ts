import "server-only";

import {
  existsSync,
  readdirSync,
  readFileSync,
  statSync
} from "node:fs";
import path from "node:path";

import { canAccessCategory } from "./access";
import {
  PRIVATE_AI_CATEGORIES,
  type PrivateAiCategory,
  type PrivateAiDocument,
  type PrivateAiDocumentMetadata,
  type PrivateAiRole
} from "./types";

const CORPUS_ROOT = path.join(
  process.cwd(),
  "private-ai-docs",
  "aurora-precision-components"
);

const OWNER_LABEL_BY_CATEGORY: Record<PrivateAiCategory, string> = {
  shared: "Shared",
  director: "Director",
  accounting: "Accountant",
  sales: "Sales",
  production: "Production",
  quality: "Quality",
  safety: "Safety",
  inventory: "Inventory",
  maintenance: "Maintenance"
};

let cachedPrivateAiDocuments: PrivateAiDocument[] | null = null;

export function getPrivateAiDocuments(): PrivateAiDocument[] {
  cachedPrivateAiDocuments ??= loadPrivateAiDocuments();

  return cachedPrivateAiDocuments;
}

export function getPrivateAiDocumentCatalog(): PrivateAiDocumentMetadata[] {
  return getPrivateAiDocuments().map((document) => ({
    id: document.id,
    title: document.title,
    fileName: document.fileName,
    category: document.category,
    ownerLabel: document.ownerLabel,
    summary: document.summary
  }));
}

export function getPrivateAiDocumentsForRole(
  role: PrivateAiRole
): PrivateAiDocument[] {
  return getPrivateAiDocuments().filter((document) =>
    canAccessCategory(role, document.category)
  );
}

function loadPrivateAiDocuments(): PrivateAiDocument[] {
  if (!existsSync(CORPUS_ROOT)) {
    throw new Error(
      `Private AI corpus directory was not found: ${CORPUS_ROOT}`
    );
  }

  return listMarkdownFiles(CORPUS_ROOT)
    .map(createPrivateAiDocumentFromFile)
    .filter((document): document is PrivateAiDocument => Boolean(document))
    .sort(
      (a, b) =>
        PRIVATE_AI_CATEGORIES.indexOf(a.category) -
          PRIVATE_AI_CATEGORIES.indexOf(b.category) ||
        a.title.localeCompare(b.title)
    );
}

function listMarkdownFiles(directory: string): string[] {
  return readdirSync(directory)
    .flatMap((entry) => {
      const entryPath = path.join(directory, entry);
      const stats = statSync(entryPath);

      if (stats.isDirectory()) {
        return listMarkdownFiles(entryPath);
      }

      return stats.isFile() && entry.endsWith(".md") ? [entryPath] : [];
    })
    .sort((a, b) => a.localeCompare(b));
}

function createPrivateAiDocumentFromFile(
  filePath: string
): PrivateAiDocument | null {
  const relativePath = path.relative(CORPUS_ROOT, filePath);
  const category = getCategoryFromRelativePath(relativePath);

  if (!category) {
    return null;
  }

  const content = readFileSync(filePath, "utf8").trim();
  const title = getMarkdownTitle(content) || humanizeFileName(filePath);
  const summary = getMetadataValue(content, "Purpose") || getFirstParagraph(content);
  const normalizedFileName = relativePath.split(path.sep).join("/");

  return {
    id: slugify(relativePath.replace(/\.md$/i, "")),
    title,
    fileName: normalizedFileName,
    category,
    ownerLabel: OWNER_LABEL_BY_CATEGORY[category],
    summary,
    content
  };
}

function getCategoryFromRelativePath(
  relativePath: string
): PrivateAiCategory | null {
  const [folder] = relativePath.split(path.sep);

  if (!folder || folder === relativePath) {
    return null;
  }

  return isPrivateAiCategory(folder) ? folder : null;
}

function isPrivateAiCategory(value: string): value is PrivateAiCategory {
  return PRIVATE_AI_CATEGORIES.includes(value as PrivateAiCategory);
}

function getMarkdownTitle(content: string): string | null {
  return content.match(/^#\s+(.+)$/m)?.[1]?.trim() || null;
}

function getMetadataValue(content: string, key: string): string | null {
  const escapedKey = key.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const match = content.match(new RegExp(`^${escapedKey}:\\s*(.+)$`, "im"));

  return match?.[1]?.trim() || null;
}

function getFirstParagraph(content: string): string {
  const paragraph =
    content
      .replace(/^#\s+.+$/m, "")
      .split(/\n\s*\n/)
      .map((part) => part.trim())
      .find(
        (part) =>
          part &&
          !part.startsWith("Owner / Role:") &&
          !part.startsWith("Purpose:") &&
          !part.startsWith("Data classification:")
      ) || "Demo company document.";

  return paragraph.replace(/\s+/g, " ");
}

function humanizeFileName(filePath: string): string {
  return path
    .basename(filePath, ".md")
    .split(/[-_]+/g)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");
}

function slugify(value: string): string {
  return value
    .toLowerCase()
    .replace(/\\/g, "/")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}
