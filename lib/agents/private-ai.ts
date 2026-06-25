import "server-only";

import { Annotation, END, START, StateGraph } from "@langchain/langgraph";

import {
  buildAccessProof,
  type PrivateAiAccessProof
} from "@/lib/private-ai/access";
import { getPrivateAiDocumentCatalog } from "@/lib/private-ai/documents";
import { createPrivateAiSystemPrompt } from "@/lib/private-ai/local-provider";
import { isRestrictedAccountingQuestion } from "@/lib/private-ai/policy";
import { retrievePrivateAiChunks } from "@/lib/private-ai/retrieval";
import {
  getRoleAgentProfile,
  type RoleAgentProfile
} from "@/lib/private-ai/role-agents";
import type {
  PrivateAiChunk,
  PrivateAiRole
} from "@/lib/private-ai/types";

import type { AgentGraphTraceStep, PrivateAiGraphResult } from "./types";

const PrivateAiState = Annotation.Root({
  role: Annotation<PrivateAiRole>(),
  question: Annotation<string>(),
  accessProof: Annotation<PrivateAiAccessProof | null>(),
  policyDecision: Annotation<"allowed" | "denied">(),
  chunks: Annotation<PrivateAiChunk[]>(),
  agentProfile: Annotation<RoleAgentProfile | null>(),
  systemPrompt: Annotation<string>(),
  trace: Annotation<AgentGraphTraceStep[]>({
    reducer: (left, right) => left.concat(right),
    default: () => []
  })
});

type PrivateAiStateValue = typeof PrivateAiState.State;

const privateAiGraph = new StateGraph(PrivateAiState)
  .addNode("role_check", (state) => {
    const documents = getPrivateAiDocumentCatalog();
    const accessProof = buildAccessProof(state.role, documents);

    return {
      accessProof,
      trace: [
        createTraceStep({
          nodeId: "role_check",
          label: "Role Check",
          status: "completed",
          detail: `${state.role} can see ${accessProof.visibleDocuments.length} docs; ${accessProof.blockedDocuments.length} docs are blocked.`
        })
      ]
    };
  })
  .addNode("policy_gate", (state) => {
    const denied =
      state.role === "Sales" && isRestrictedAccountingQuestion(state.question);

    return {
      policyDecision: denied ? ("denied" as const) : ("allowed" as const),
      chunks: denied ? [] : state.chunks,
      trace: [
        createTraceStep({
          nodeId: "policy_gate",
          label: "Policy Gate",
          status: denied ? "blocked" : "completed",
          detail: denied
            ? "Restricted accounting scope detected for Sales."
            : "Question is allowed for role-scoped retrieval."
        })
      ]
    };
  })
  .addNode("retrieval", (state) => {
    const chunks = retrievePrivateAiChunks(state.question, state.role, {
      limit: 5
    });

    return {
      chunks,
      trace: [
        createTraceStep({
          nodeId: "retrieval",
          label: "Retrieval",
          status: "completed",
          detail: `${chunks.length} allowed source chunks selected.`
        })
      ]
    };
  })
  .addNode("route_agent", (state) => {
    const agentProfile = getRoleAgentProfile(state.role);

    return {
      agentProfile,
      trace: [
        createTraceStep({
          nodeId: "route_agent",
          label: "Route To Role Agent",
          status: "completed",
          detail: `${agentProfile.name} selected after centralized policy and retrieval checks.`
        })
      ]
    };
  })
  .addNode("director_agent", (state) =>
    runRoleAgentSubgraph("Director", state)
  )
  .addNode("accountant_agent", (state) =>
    runRoleAgentSubgraph("Accountant", state)
  )
  .addNode("sales_agent", (state) => runRoleAgentSubgraph("Sales", state))
  .addNode("output_guardrail", (state) => ({
    trace: [
      createTraceStep({
        nodeId: "output_guardrail",
        label: "Output Guardrail + Citation",
        status: "completed",
        detail:
          state.policyDecision === "denied"
            ? "Final answer must refuse and cite no restricted source."
            : "Final answer must cite accessible source titles only."
      })
    ]
  }))
  .addEdge(START, "role_check")
  .addEdge("role_check", "policy_gate")
  .addConditionalEdges("policy_gate", (state) =>
    state.policyDecision === "denied" ? "route_agent" : "retrieval"
  )
  .addEdge("retrieval", "route_agent")
  .addConditionalEdges("route_agent", (state) => {
    if (state.role === "Director") {
      return "director_agent";
    }

    if (state.role === "Accountant") {
      return "accountant_agent";
    }

    return "sales_agent";
  })
  .addEdge("director_agent", "output_guardrail")
  .addEdge("accountant_agent", "output_guardrail")
  .addEdge("sales_agent", "output_guardrail")
  .addEdge("output_guardrail", END)
  .compile();

const roleAgentSubgraphs: Record<
  PrivateAiRole,
  ReturnType<typeof createRoleAgentSubgraph>
> = {
  Director: createRoleAgentSubgraph("Director"),
  Accountant: createRoleAgentSubgraph("Accountant"),
  Sales: createRoleAgentSubgraph("Sales")
};

export async function runPrivateAiChatGraph(input: {
  role: PrivateAiRole;
  question: string;
}): Promise<PrivateAiGraphResult> {
  const result = await privateAiGraph.invoke({
    role: input.role,
    question: input.question,
    accessProof: null,
    policyDecision: "allowed",
    chunks: [],
    agentProfile: null,
    systemPrompt: "",
    trace: []
  });
  const agentProfile = result.agentProfile ?? getRoleAgentProfile(result.role);

  return {
    role: result.role,
    agentProfile,
    policyDecision: result.policyDecision,
    chunks: result.chunks,
    systemPrompt: result.systemPrompt,
    trace: result.trace
  };
}

async function runRoleAgentSubgraph(
  role: PrivateAiRole,
  state: PrivateAiStateValue
) {
  const result = await roleAgentSubgraphs[role].invoke({
    ...state,
    trace: []
  });

  return {
    agentProfile: result.agentProfile,
    systemPrompt: result.systemPrompt,
    trace: result.trace
  };
}

function createRoleAgentSubgraph(role: PrivateAiRole) {
  const agentProfile = getRoleAgentProfile(role);

  return new StateGraph(PrivateAiState)
    .addNode(`${agentProfile.id}_prompt`, (state) => ({
      agentProfile,
      systemPrompt: createPrivateAiSystemPrompt({
        role: state.role,
        agentProfile,
        chunks: state.chunks,
        policyDenied: state.policyDecision === "denied"
      }),
      trace: [
        createTraceStep({
          nodeId: `${agentProfile.id}_prompt`,
          label: agentProfile.name,
          status: "completed",
          detail:
            state.policyDecision === "denied"
              ? `${agentProfile.name} assembled a safe refusal prompt with no source excerpts.`
              : `${agentProfile.name} assembled persona instructions from allowed source excerpts only.`
        })
      ]
    }))
    .addEdge(START, `${agentProfile.id}_prompt`)
    .addEdge(`${agentProfile.id}_prompt`, END)
    .compile();
}

function createTraceStep(input: {
  nodeId: string;
  label: string;
  status: AgentGraphTraceStep["status"];
  detail?: string;
}): AgentGraphTraceStep {
  const timestamp = new Date().toISOString();

  return {
    ...input,
    startedAt: timestamp,
    completedAt: timestamp
  };
}
