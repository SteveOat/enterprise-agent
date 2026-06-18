import type { Metadata } from "next";

import { PrivateAiDemo } from "./private-ai-demo";
import {
  buildAccessProof,
  type PrivateAiAccessProof
} from "@/lib/private-ai/access";
import { getPrivateAiDocumentCatalog } from "@/lib/private-ai/documents";
import {
  getLocalAiConfig,
  getPrivateAiXaiConfig
} from "@/lib/private-ai/local-provider";
import {
  PRIVATE_AI_ROLES,
  type PrivateAiRole
} from "@/lib/private-ai/types";

export const metadata: Metadata = {
  title: "Private AI Document Demo",
  description: "Local-first private AI demo with role-separated documents."
};

export default function PrivateAiPage() {
  const documents = getPrivateAiDocumentCatalog();
  const accessProofByRole = Object.fromEntries(
    PRIVATE_AI_ROLES.map((role) => [role, buildAccessProof(role, documents)])
  ) as Record<PrivateAiRole, PrivateAiAccessProof>;
  const localConfig = getLocalAiConfig();
  const xaiConfig = getPrivateAiXaiConfig();

  return (
    <PrivateAiDemo
      accessProofByRole={accessProofByRole}
      documents={documents}
      providerConfig={{
        local: {
          baseURL: localConfig.baseURL,
          model: localConfig.model
        },
        xai: {
          configured: xaiConfig.configured,
          model: xaiConfig.model
        }
      }}
    />
  );
}
