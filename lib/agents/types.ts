import type { RoleAgentProfile } from "@/lib/private-ai/role-agents";
import type { PrivateAiRole } from "@/lib/private-ai/types";

export type AgentGraphTraceStep = {
  nodeId: string;
  label: string;
  status: "completed" | "skipped" | "blocked" | "failed";
  detail?: string;
  startedAt?: string;
  completedAt?: string;
};

export type RoleAgentGraphResult = {
  role: PrivateAiRole;
  agentProfile: RoleAgentProfile;
  systemPrompt: string;
  trace: AgentGraphTraceStep[];
};

export type PrivateAiGraphResult = {
  role: PrivateAiRole;
  agentProfile: RoleAgentProfile;
  policyDecision: "allowed" | "denied";
  chunks: Array<{
    chunkId: string;
    title: string;
    category: string;
    content: string;
  }>;
  systemPrompt: string;
  trace: AgentGraphTraceStep[];
};
