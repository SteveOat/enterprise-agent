import type {
  PrivateAiCategory,
  PrivateAiDocumentMetadata,
  PrivateAiRole
} from "./types";
import { PRIVATE_AI_CATEGORIES } from "./types";

export const ROLE_ACCESS: Record<PrivateAiRole, PrivateAiCategory[]> = {
  Director: [
    "shared",
    "director",
    "accounting",
    "sales",
    "production",
    "quality",
    "safety",
    "inventory",
    "maintenance"
  ],
  Accountant: ["shared", "accounting"],
  Sales: ["shared", "sales"]
};

export const ROLE_DESCRIPTIONS: Record<PrivateAiRole, string> = {
  Director:
    "Can review all seeded company documents, including operations, quality, safety, inventory, maintenance, sales, and finance docs.",
  Accountant: "Can review accounting records and shared company docs.",
  Sales: "Can review sales enablement and shared company docs only."
};

export type PrivateAiAccessProof = {
  role: PrivateAiRole;
  allowedCategories: PrivateAiCategory[];
  blockedCategories: PrivateAiCategory[];
  visibleDocuments: PrivateAiDocumentMetadata[];
  blockedDocuments: PrivateAiDocumentMetadata[];
};

export function getAllowedCategories(role: PrivateAiRole): PrivateAiCategory[] {
  return ROLE_ACCESS[role];
}

export function canAccessCategory(
  role: PrivateAiRole,
  category: PrivateAiCategory
): boolean {
  return ROLE_ACCESS[role].includes(category);
}

export function buildAccessProof(
  role: PrivateAiRole,
  documents: PrivateAiDocumentMetadata[]
): PrivateAiAccessProof {
  const allowedCategories = getAllowedCategories(role);
  const blockedCategories = PRIVATE_AI_CATEGORIES.filter(
    (category) => !allowedCategories.includes(category)
  );

  return {
    role,
    allowedCategories,
    blockedCategories,
    visibleDocuments: documents.filter((document) =>
      allowedCategories.includes(document.category)
    ),
    blockedDocuments: documents.filter(
      (document) => !allowedCategories.includes(document.category)
    )
  };
}
