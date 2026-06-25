export type PrivateAiSectionId =
  | "offer"
  | "script"
  | "stack"
  | "risks"
  | "prospects"
  | "criteria";

export const DEMO_KIT_SECTIONS: Array<{
  id: PrivateAiSectionId;
  label: string;
}> = [
  { id: "offer", label: "Offer" },
  { id: "script", label: "Script" },
  { id: "stack", label: "Stack" },
  { id: "risks", label: "Risks" },
  { id: "prospects", label: "Prospects" },
  { id: "criteria", label: "Pass/Fail" }
];

export const OFFER_BLOCKS = [
  {
    title: "Problem We Solve",
    body: "Sensitive companies have internal documents that staff need to ask about, but they cannot safely paste them into public chatbots. They also need role separation so each team sees only the documents they should see."
  },
  {
    title: "Who Buys",
    body: "Accounting firms, legal firms, visa agencies, compliance consultants, clinics, and financial brokers that handle sensitive documents and repeated staff questions."
  },
  {
    title: "Pilot Price",
    body: "$500-$1,500 for a small proof-of-value setup."
  },
  {
    title: "Included",
    body: "Local AI setup, three roles, seeded document chat, offline-mode demo, access-control proof, training, and a clear support limit."
  },
  {
    title: "Not Included",
    body: "Unlimited support, external connectors, custom enterprise platform work, legal/tax/medical certainty, or automated external actions."
  }
];

export const DEMO_SCRIPT = [
  {
    title: "0:00 - Set The Problem",
    body: "Your team has sensitive documents. Staff need answers, but you do not want private files pasted into a public chatbot."
  },
  {
    title: "1:00 - Show The Roles",
    body: "This demo has Director, Accountant, and Sales. Each role sees a different document list before any question reaches the AI."
  },
  {
    title: "2:00 - Ask An Allowed Question",
    body: "Ask Sales about pricing. The answer cites Sales documents only. Then ask Accountant about internal accounting notes."
  },
  {
    title: "3:00 - Prove The Block",
    body: "Switch to Sales and ask for payroll or tax details. The system has no accessible source to answer from, so it refuses instead of leaking the restricted material."
  },
  {
    title: "4:00 - Explain The Offer",
    body: "We are not selling a giant AI platform. We are selling a private AI setup for sensitive company documents: local setup, three roles, document chat, training, and a support limit."
  }
];

export const TECH_STACK = [
  {
    title: "Model",
    body: "Selectable local Ollama with qwen3:8b by default or Grok API through xAI. Weak hardware can use llama3.2:3b locally. AWS later can use vLLM through the same OpenAI-compatible shape."
  },
  {
    title: "UI",
    body: "Next.js App Router, TypeScript, Tailwind, and AI SDK streaming chat."
  },
  {
    title: "Agent Workflow",
    body: "LangGraph runs the role check, policy gate, retrieval, prompt assembly, and output guardrail nodes inside the Next.js API route."
  },
  {
    title: "Storage",
    body: "Filesystem-backed Markdown documents under private-ai-docs/aurora-precision-components. No Supabase or Blob is required for this proof."
  },
  {
    title: "Role Access Logic",
    body: "The server filters documents by role before retrieval and before prompt construction. Blocked document bodies are never sent to the model."
  },
  {
    title: "Offline Mode",
    body: "The demo can work without internet when Private/self-hosted model is selected and the Next.js app plus local model are already running on the machine. Grok API requires internet access."
  },
  {
    title: "Limitations",
    body: "No upload UI, no vector database, no external connectors, no production auth, and no legal/tax/medical certainty."
  }
];

export const RISK_LIST = [
  "Privacy: client files must stay on approved machines and should not be copied into public tools.",
  "Logs: prompts, responses, and server logs need a clear retention policy before production use.",
  "Hallucinations: the assistant must refuse when accessible documents do not contain the answer.",
  "Weak hardware: smaller models may be slower or lower quality on old machines.",
  "Support burden: clients may expect unlimited tuning unless the support limit is clear.",
  "Cannot solve yet: messy production document ingestion, advanced permissions, external integrations, and regulated professional advice."
];

export const FIRST_PROSPECTS = [
  {
    buyer: "Accounting Firms",
    reason: "They manage sensitive client records and repeat internal process questions."
  },
  {
    buyer: "Legal Firms",
    reason: "They need confidential matter knowledge without exposing files to public chatbots."
  },
  {
    buyer: "Visa/Immigration Agencies",
    reason: "They handle private client documents and repeated case-process questions."
  },
  {
    buyer: "Compliance Consultants",
    reason: "They maintain policy libraries and must keep advice grounded in approved documents."
  },
  {
    buyer: "Clinics",
    reason: "They have sensitive operating procedures and staff training needs."
  },
  {
    buyer: "Financial Brokers",
    reason: "They work with confidential client files and need controlled staff access."
  },
  {
    buyer: "HR/Payroll Firms",
    reason: "They need strict role separation around employee and compensation records."
  },
  {
    buyer: "Insurance Brokers",
    reason: "They handle client policy documents and recurring eligibility questions."
  },
  {
    buyer: "Dental Clinics",
    reason: "They need staff SOP help while keeping patient and business records private."
  },
  {
    buyer: "Boutique Audit Firms",
    reason: "They have structured document sets and a clear reason to control access by role."
  }
];

export const PASS_FAIL = {
  mustHave: [
    "working demo, not theory",
    "role separation works",
    "clear offer",
    "simple sales explanation",
    "he understands support risk",
    "he can explain it to a non-technical client"
  ],
  fail: [
    "only talks about models",
    'only says "we can build"',
    "no demo",
    "no access control",
    "no pricing",
    "no client list",
    "needs you to explain every business step"
  ],
  briefing:
    "You own this test. I need to see whether you can carry 70% of this without me. If yes, we may turn it into a business line. If not, we keep it as internal R&D."
};
