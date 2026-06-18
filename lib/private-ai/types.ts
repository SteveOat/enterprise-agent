import { z } from "zod";

export const PRIVATE_AI_ROLES = ["Director", "Accountant", "Sales"] as const;

export const PrivateAiRoleSchema = z.enum(PRIVATE_AI_ROLES);

export type PrivateAiRole = z.infer<typeof PrivateAiRoleSchema>;

export const PRIVATE_AI_MODEL_PROVIDERS = ["local", "xai"] as const;

export const PrivateAiModelProviderSchema = z.enum(PRIVATE_AI_MODEL_PROVIDERS);

export type PrivateAiModelProvider = z.infer<
  typeof PrivateAiModelProviderSchema
>;

export const PRIVATE_AI_CATEGORIES = [
  "shared",
  "director",
  "accounting",
  "sales",
  "production",
  "quality",
  "safety",
  "inventory",
  "maintenance"
] as const;

export type PrivateAiCategory = (typeof PRIVATE_AI_CATEGORIES)[number];

export type PrivateAiDocumentMetadata = {
  id: string;
  title: string;
  fileName: string;
  category: PrivateAiCategory;
  ownerLabel: string;
  summary: string;
};

export type PrivateAiDocument = PrivateAiDocumentMetadata & {
  content: string;
};

export type PrivateAiChunk = PrivateAiDocumentMetadata & {
  chunkId: string;
  content: string;
  score: number;
  matchedTerms: string[];
};
