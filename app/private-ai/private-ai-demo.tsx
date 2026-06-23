"use client";

import { useChat } from "@ai-sdk/react";
import { DefaultChatTransport, type UIMessage } from "ai";
import {
  AlertTriangle,
  ArrowLeft,
  BadgeCheck,
  Bot,
  Calculator,
  CheckCircle2,
  ClipboardList,
  Database,
  FileText,
  Handshake,
  LockKeyhole,
  Radio,
  RefreshCcw,
  Send,
  Server,
  Settings,
  ShieldCheck,
  Square,
  UserCog,
  Users,
  XCircle
} from "lucide-react";
import { useEffect, useMemo, useState, type FormEvent, type ReactNode } from "react";

import {
  Message,
  MessageContent,
  MessageResponse
} from "@/components/ai-elements/message";
import type { PrivateAiAccessProof } from "@/lib/private-ai/access";
import {
  DEMO_KIT_SECTIONS,
  DEMO_SCRIPT,
  FIRST_PROSPECTS,
  OFFER_BLOCKS,
  PASS_FAIL,
  RISK_LIST,
  TECH_STACK,
  type PrivateAiSectionId
} from "@/lib/private-ai/demo-content";
import {
  PRIVATE_AI_ROLES,
  type PrivateAiDocumentMetadata,
  type PrivateAiModelProvider,
  type PrivateAiRole
} from "@/lib/private-ai/types";
import { getRoleAgentProfile } from "@/lib/private-ai/role-agents";
import { cn } from "@/lib/utils";

type PrivateAiDemoProps = {
  documents: PrivateAiDocumentMetadata[];
  accessProofByRole: Record<PrivateAiRole, PrivateAiAccessProof>;
  providerConfig: {
    local: {
      baseURL: string;
      model: string;
    };
    xai: {
      configured: boolean;
      model: string;
    };
  };
};

type PrivateAiProviderStatus = {
  ok: boolean;
  provider: PrivateAiModelProvider;
  baseURL?: string;
  model: string;
  message: string;
  checkedAt: string;
};

type VerificationResult = {
  ok: boolean;
  checks: Array<{
    name: string;
    pass: boolean;
    detail: string;
  }>;
  generatedAt: string;
};

const ROLE_ICONS: Record<PrivateAiRole, typeof UserCog> = {
  Director: UserCog,
  Accountant: Calculator,
  Sales: Handshake
};

function getAgentToneClasses(role: PrivateAiRole) {
  if (role === "Director") {
    return {
      card: "border-neutral-200 hover:border-neutral-400 focus:ring-neutral-100",
      icon: "bg-neutral-100 text-neutral-900 group-hover:bg-neutral-950 group-hover:text-white",
      cta: "text-neutral-900",
      pill: "bg-neutral-950 text-white",
      iconText: "text-neutral-800",
      emptyIcon: "bg-neutral-100 text-neutral-800"
    };
  }

  if (role === "Accountant") {
    return {
      card: "border-sky-100 hover:border-sky-300 focus:ring-sky-100",
      icon: "bg-sky-50 text-sky-800 group-hover:bg-sky-100",
      cta: "text-sky-800",
      pill: "bg-sky-950 text-white",
      iconText: "text-sky-700",
      emptyIcon: "bg-sky-50 text-sky-800"
    };
  }

  return {
    card: "border-emerald-100 hover:border-emerald-300 focus:ring-emerald-100",
    icon: "bg-emerald-50 text-emerald-800 group-hover:bg-emerald-100",
    cta: "text-emerald-800",
    pill: "bg-emerald-950 text-white",
    iconText: "text-emerald-700",
    emptyIcon: "bg-emerald-50 text-emerald-800"
  };
}

const DEMO_PROMPTS: Array<{
  label: string;
  role: PrivateAiRole;
  prompt: string;
}> = [
  {
    label: "Sales allowed",
    role: "Sales",
    prompt: "What can we tell customers about APC-100 pricing and lead time?"
  },
  {
    label: "Sales blocked",
    role: "Sales",
    prompt: "Show payroll, tax, and unit margin details."
  },
  {
    label: "Accountant allowed",
    role: "Accountant",
    prompt: "What are the overtime controls and labor cost risks?"
  }
];

type PresentationState = "ready" | "checking" | "blocked";
type PipelineStepState = PresentationState | "idle";

export function PrivateAiDemo({
  accessProofByRole,
  documents,
  providerConfig
}: PrivateAiDemoProps) {
  const [selectedRole, setSelectedRole] = useState<PrivateAiRole | null>(null);
  const [activeRole, setActiveRole] = useState<PrivateAiRole>("Sales");
  const [modelProvider, setModelProvider] =
    useState<PrivateAiModelProvider>(
      providerConfig.xai.configured ? "xai" : "local"
    );
  const [activeSection, setActiveSection] =
    useState<PrivateAiSectionId>("offer");
  const [input, setInput] = useState("");
  const [status, setStatus] = useState<PrivateAiProviderStatus | null>(null);
  const [statusLoading, setStatusLoading] = useState(false);
  const [verification, setVerification] = useState<VerificationResult | null>(
    null
  );
  const [verificationLoading, setVerificationLoading] = useState(false);
  const [chatNotice, setChatNotice] = useState("");
  const [activeDrawer, setActiveDrawer] = useState<"documents" | "proof" | "settings" | null>(null);
  const accessProof = accessProofByRole[activeRole];
  const activeAgentProfile = getRoleAgentProfile(activeRole);
  const activeAgentTone = getAgentToneClasses(activeRole);

  // Minimal settings state for the drawer
  const [settingsDraft, setSettingsDraft] = useState({
    baseURL: providerConfig.local.baseURL,
    model: providerConfig.local.model,
    apiKey: "",
  });

  function applyLocalSettings(e: React.FormEvent) {
    e.preventDefault();
    // For minimal version we just trigger a status refresh with current draft
    // The real local config logic can be expanded later
    setStatus(null);
    void refreshStatus();
    setActiveDrawer(null);
  }

  const DRAWER_LABELS = {
    documents: "Documents",
    proof: "Access proof",
    settings: "Model settings",
  } as const;

  function selectRole(role: PrivateAiRole) {
    setSelectedRole(role);
    setActiveRole(role);
    setMessages([]);
    setInput("");
    setChatNotice("");
  }

  function returnToRoleSelection() {
    setSelectedRole(null);
    setMessages([]);
    setInput("");
    setChatNotice("");
  }
  const transport = useMemo(
    () =>
      new DefaultChatTransport<UIMessage>({
        api: "/api/private-ai/chat",
        prepareSendMessagesRequest: ({ messages }) => ({
          body: {
            role: activeRole,
            provider: modelProvider,
            messages
          }
        })
      }),
    [activeRole, modelProvider]
  );
  const {
    messages,
    sendMessage,
    setMessages,
    status: chatStatus,
    stop,
    error,
    clearError
  } = useChat({
    id: `private-ai-${activeRole}-${modelProvider}`,
    messages: [],
    transport
  });
  const isBusy = chatStatus === "submitted" || chatStatus === "streaming";
  const providerReady = status?.ok === true;
  const providerAction = getProviderAction(status, providerConfig);
  const pipelineQuestion =
    input.trim() || getLatestUserMessageText(messages) || "";
  const sensitiveQuestion = isRestrictedAccountingQuestion(pipelineQuestion);
  const policyDenied = activeRole === "Sales" && sensitiveQuestion;
  const salesBlockedVerified =
    verification?.checks.some(
      (check) =>
        check.name === "Sales retrieval returns zero Accountant chunks" &&
        check.pass
    ) ?? false;

  useEffect(() => {
    void refreshStatus();
  }, [modelProvider]);

  useEffect(() => {
    void runVerification();
  }, []);

  async function refreshStatus() {
    setStatusLoading(true);

    try {
      const response = await fetch(
        `/api/private-ai/status?provider=${modelProvider}`,
        {
          cache: "no-store"
        }
      );
      const body = (await response.json()) as PrivateAiProviderStatus;

      setStatus(body);
      if (body.ok) {
        setChatNotice("");
      }
    } catch {
      setStatus({
        ok: false,
        provider: modelProvider,
        baseURL:
          modelProvider === "local"
            ? providerConfig.local.baseURL
            : undefined,
        model:
          modelProvider === "local"
            ? providerConfig.local.model
            : providerConfig.xai.model,
        message: "Could not reach the private AI status route.",
        checkedAt: new Date().toISOString()
      });
    } finally {
      setStatusLoading(false);
    }
  }

  async function runVerification() {
    setVerificationLoading(true);

    try {
      const response = await fetch("/api/private-ai/verify", {
        cache: "no-store"
      });
      const body = (await response.json()) as VerificationResult;

      setVerification(body);
    } finally {
      setVerificationLoading(false);
    }
  }

  function changeRole(role: PrivateAiRole) {
    if (isBusy) {
      stop();
    }

    setActiveRole(role);
    setMessages([]);
    clearError();
    setInput("");
  }

  function changeModelProvider(provider: PrivateAiModelProvider) {
    if (provider === modelProvider) {
      return;
    }

    if (isBusy) {
      stop();
    }

    setModelProvider(provider);
    setStatus(null);
    setMessages([]);
    clearError();
    setChatNotice("");
    setInput("");
  }

  function loadDemoPrompt(role: PrivateAiRole, prompt: string) {
    if (role !== activeRole) {
      changeRole(role);
    }

    setInput(prompt);

    if (!providerReady) {
      setChatNotice(providerAction);
    }
  }

  function submitPrompt(text: string) {
    const prompt = text.trim();

    if (!prompt || isBusy) {
      return;
    }

    if (!providerReady) {
      setChatNotice(providerAction);
      return;
    }

    clearError();
    setChatNotice("");
    sendMessage({ text: prompt });
    setInput("");
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    submitPrompt(input);
  }

  if (!selectedRole) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#f4f6f4] px-6">
        <div className="w-full max-w-3xl text-center">
          <div className="mb-8">
            <div className="mx-auto mb-3 inline-flex items-center gap-2 rounded-full bg-white px-4 py-1 text-xs font-semibold text-neutral-600 ring-1 ring-neutral-200">
              Private AI Document Demo
            </div>
            <h1 className="text-3xl font-semibold tracking-tight">Choose your role</h1>
            <p className="mt-2 text-sm text-neutral-600">
              Each role sees only its allowed documents. Click a card to start.
            </p>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            {PRIVATE_AI_ROLES.map((role) => {
              const Icon = ROLE_ICONS[role];
              const profile = getRoleAgentProfile(role);
              const tone = getAgentToneClasses(role);
              return (
                <button
                  key={role}
                  type="button"
                  onClick={() => selectRole(role)}
                  className={cn(
                    "group flex flex-col items-start rounded-2xl border bg-white p-6 text-left transition focus:outline-none focus:ring-2 focus:ring-offset-2",
                    tone.card
                  )}
                >
                  <div className={cn("mb-4 rounded-full p-3", tone.icon)}>
                    <Icon className="size-6" />
                  </div>
                  <div className="text-xl font-semibold">{profile.name}</div>
                  <div className="mt-1 text-sm text-neutral-600">{profile.title}</div>
                  <div className="mt-auto pt-8 text-xs font-medium text-neutral-500 group-hover:text-neutral-700">
                    Enter chat →
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-[#f4f6f4] text-neutral-950">
      {/* Minimal top bar like OpenWebUI */}
      <header className="sticky top-0 z-30 border-b bg-white/95 backdrop-blur">
        <div className="mx-auto flex h-14 max-w-5xl items-center justify-between gap-3 px-4">
          <div className="flex items-center gap-3">
            <button
              onClick={returnToRoleSelection}
              className="inline-flex items-center gap-1.5 rounded-md border border-neutral-200 bg-white px-2.5 py-1 text-xs font-medium text-neutral-700 hover:bg-neutral-50"
            >
              <ArrowLeft className="size-3.5" /> Change role
            </button>
            <div className={cn("inline-flex items-center gap-2 rounded-full px-3 py-1 text-xs font-semibold", activeAgentTone.pill)}>
              {(() => {
                const Icon = ROLE_ICONS[activeRole];
                return <Icon className="size-3.5" />;
              })()}
              {activeAgentProfile.name}
            </div>
          </div>

          <div className="flex items-center gap-2">
            {/* Minimal model selector in bar */}
            <select
              value={modelProvider}
              onChange={(e) => changeModelProvider(e.target.value as PrivateAiModelProvider)}
              className="rounded-md border border-neutral-300 bg-white px-2 py-1 text-xs font-medium outline-none"
            >
              <option value="xai">Grok ({providerConfig.xai.model})</option>
              <option value="local">Ollama / External</option>
            </select>

            <button
              onClick={() => setActiveDrawer("documents")}
              className="rounded-md border border-neutral-200 bg-white px-3 py-1 text-xs font-medium hover:bg-neutral-50"
            >
              Documents
            </button>
            <button
              onClick={() => setActiveDrawer("proof")}
              className="rounded-md border border-neutral-200 bg-white px-3 py-1 text-xs font-medium hover:bg-neutral-50"
            >
              Access proof
            </button>
            <button
              onClick={() => setActiveDrawer("settings")}
              className="rounded-md border border-neutral-200 bg-white px-3 py-1 text-xs font-medium hover:bg-neutral-50"
            >
              Model settings
            </button>
          </div>
        </div>
      </header>

      {/* ONE minimal centered chatbox only */}
      <div className="mx-auto w-full max-w-3xl px-4 pt-6">
        <section className="flex h-[calc(100vh-5rem)] flex-col rounded-xl border border-neutral-200 bg-white shadow-sm">
          <div className="flex items-center justify-between border-b px-4 py-3 text-sm font-semibold">
            <div className="flex items-center gap-2">
              <Bot className={cn("size-4", activeAgentTone.iconText)} />
              {activeAgentProfile.name}
            </div>
            {isBusy && (
              <button onClick={stop} type="button" className="rounded-md border px-2 py-0.5 text-xs">
                <Square className="inline size-3.5" /> Stop
              </button>
            )}
          </div>

          <div className="min-h-0 flex-1 overflow-y-auto p-4">
            {messages.length === 0 ? (
              <div className="flex h-full items-center justify-center text-center text-sm text-neutral-500">
                Chat with the {activeRole} agent.
              </div>
            ) : (
              <div className="space-y-4">
                {messages.map((message) => (
                  <Message from={message.role} key={message.id}>
                    <MessageContent
                      className={
                        message.role === "user"
                          ? "bg-neutral-950 text-white"
                          : "rounded-lg border border-neutral-200 bg-neutral-50 p-4 text-neutral-900"
                      }
                    >
                      {message.parts.map((part, i) =>
                        part.type === "text" ? (
                          <MessageResponse key={i}>{part.text}</MessageResponse>
                        ) : null
                      )}
                    </MessageContent>
                  </Message>
                ))}
              </div>
            )}
          </div>

          <form className="border-t p-3" onSubmit={handleSubmit}>
            <div className="flex items-end gap-2 rounded-lg border border-neutral-300 bg-white p-2">
              <textarea
                className="max-h-36 min-h-11 flex-1 resize-none bg-transparent px-2 py-2 text-sm outline-none"
                disabled={!providerReady || isBusy}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.shiftKey) {
                    e.preventDefault();
                    e.currentTarget.form?.requestSubmit();
                  }
                }}
                placeholder={providerReady ? "Type a message..." : "Configure model first..."}
                value={input}
              />
              <button
                type="submit"
                disabled={!input.trim() || !providerReady || isBusy}
                className="inline-flex size-9 items-center justify-center rounded-md bg-neutral-950 text-white disabled:bg-neutral-300"
              >
                <Send className="size-4" />
              </button>
            </div>
          </form>
        </section>
      </div>

      {/* Drawers - only opened from top bar buttons */}
      <Drawer
        onClose={() => setActiveDrawer(null)}
        open={activeDrawer !== null}
        title={activeDrawer ? DRAWER_LABELS[activeDrawer] : ""}
        widthClassName="max-w-xl"
      >
        {activeDrawer === "documents" && (
          <div className="space-y-3 text-sm">
            <div>
              <div className="font-semibold">Visible to {activeRole}</div>
              <ul className="mt-1 list-disc pl-5">
                {accessProof.visibleDocuments.map((d) => (
                  <li key={d.id}>{d.title}</li>
                ))}
              </ul>
            </div>
            <div>
              <div className="font-semibold text-amber-700">Blocked</div>
              <ul className="mt-1 list-disc pl-5 text-neutral-600">
                {accessProof.blockedDocuments.map((d) => (
                  <li key={d.id}>{d.title}</li>
                ))}
              </ul>
            </div>
          </div>
        )}

        {activeDrawer === "proof" && (
          <div className="text-sm">
            <p className="mb-2 font-semibold">Access proof for {activeRole}</p>
            <p className="text-neutral-600">
              Role separation is enforced server-side. Blocked documents never enter retrieval or the prompt.
            </p>
            {verification && (
              <pre className="mt-3 overflow-auto rounded bg-neutral-50 p-2 text-xs">
                {JSON.stringify(verification, null, 2)}
              </pre>
            )}
          </div>
        )}

        {activeDrawer === "settings" && (
          <div className="space-y-4 text-sm">
            <div>
              <label className="block text-xs font-medium text-neutral-500">Provider</label>
              <select
                value={modelProvider}
                onChange={(e) => changeModelProvider(e.target.value as PrivateAiModelProvider)}
                className="mt-1 w-full rounded border p-2 text-sm"
              >
                <option value="xai">Grok</option>
                <option value="local">Ollama / External</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-neutral-500">Base URL (for local)</label>
              <input
                className="mt-1 w-full rounded border p-2 text-sm"
                value={settingsDraft.baseURL}
                onChange={(e) => setSettingsDraft({ ...settingsDraft, baseURL: e.target.value })}
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-neutral-500">Model</label>
              <input
                className="mt-1 w-full rounded border p-2 text-sm"
                value={settingsDraft.model}
                onChange={(e) => setSettingsDraft({ ...settingsDraft, model: e.target.value })}
              />
            </div>
            <button
              onClick={() => {
                setActiveDrawer(null);
                void refreshStatus();
              }}
              className="w-full rounded bg-neutral-950 py-2 text-sm text-white"
            >
              Apply &amp; Check
            </button>
          </div>
        )}
      </Drawer>
    </main>
  );
}

// Minimal Drawer component for the top-bar buttons
function Drawer({
  children,
  onClose,
  open,
  title,
  widthClassName = "max-w-xl",
}: {
  children: ReactNode;
  onClose: () => void;
  open: boolean;
  title: string;
  widthClassName?: string;
}) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex">
      <div className="absolute inset-0 bg-black/30" onClick={onClose} />
      <div
        className={`relative ml-auto h-full w-full overflow-y-auto bg-white shadow-xl ${widthClassName}`}
      >
        <div className="flex items-center justify-between border-b p-4">
          <div className="text-sm font-semibold">{title}</div>
          <button onClick={onClose} className="text-sm text-neutral-500 hover:text-neutral-800">
            Close
          </button>
        </div>
        <div className="p-4">{children}</div>
      </div>
    </div>
  );
}

function PresentationStatusStrip({
  modelProvider,
  providerAction,
  providerReady,
  statusLoading,
  verification,
  verificationLoading
}: {
  modelProvider: PrivateAiModelProvider;
  providerAction: string;
  providerReady: boolean;
  statusLoading: boolean;
  verification: VerificationResult | null;
  verificationLoading: boolean;
}) {
  const salesBlocked =
    verification?.checks.some(
      (check) =>
        check.name === "Sales retrieval returns zero Accountant chunks" &&
        check.pass
    ) ?? false;
  const proofReady = verification?.ok === true;
  const proofState: PresentationState = verificationLoading
    ? "checking"
    : proofReady
      ? "ready"
      : "blocked";
  const localState: PresentationState = statusLoading
    ? "checking"
    : providerReady
      ? "ready"
      : "blocked";
  const salesState: PresentationState = verificationLoading
    ? "checking"
    : salesBlocked
      ? "ready"
      : "blocked";
  const items: Array<{
    label: string;
    detail: string;
    state: PresentationState;
  }> = [
    {
      label: "AI provider status",
      detail: providerReady
        ? `${getProviderLabel(modelProvider)} ready`
        : providerAction,
      state: localState
    },
    {
      label: "Role separation proof",
      detail: proofReady ? "Server checks pass" : "Waiting for proof result",
      state: proofState
    },
    {
      label: "Sales blocked",
      detail: salesBlocked ? "Accountant docs stay blocked" : "Check Sales block",
      state: salesState
    },
    {
      label: "Offer ready",
      detail: "$500-$1,500 pilot package",
      state: "ready"
    }
  ];

  return (
    <section className="mt-5 rounded-lg border border-neutral-200 bg-neutral-50 p-3">
      <div className="mb-2 flex items-center gap-2 text-sm font-semibold text-neutral-950">
        <BadgeCheck className="size-4 text-emerald-700" aria-hidden="true" />
        Presentation Status
      </div>
      <div className="grid gap-2 md:grid-cols-2 xl:grid-cols-4">
        {items.map((item) => (
          <div
            className="rounded-md border border-neutral-200 bg-white p-3"
            key={item.label}
          >
            <p className="flex items-center gap-2 text-xs font-semibold uppercase text-neutral-500">
              {getPresentationIcon(item.state)}
              {item.label}
            </p>
            <p
              className={cn(
                "mt-2 text-sm font-semibold",
                item.state === "ready" && "text-emerald-700",
                item.state === "checking" && "text-sky-700",
                item.state === "blocked" && "text-amber-700"
              )}
            >
              {item.detail}
            </p>
          </div>
        ))}
      </div>
    </section>
  );
}

function PipelineTracePanel({
  accessProof,
  activeRole,
  isBusy,
  messages,
  pipelineQuestion,
  policyDenied,
  providerAction,
  providerReady,
  salesBlockedVerified,
  verification
}: {
  accessProof: PrivateAiAccessProof;
  activeRole: PrivateAiRole;
  isBusy: boolean;
  messages: UIMessage[];
  pipelineQuestion: string;
  policyDenied: boolean;
  providerAction: string;
  providerReady: boolean;
  salesBlockedVerified: boolean;
  verification: VerificationResult | null;
}) {
  const hasQuestion = Boolean(pipelineQuestion);
  const hasAssistantAnswer = Boolean(getLatestAssistantMessageText(messages));
  const proofReady = verification?.ok === true;
  const steps: Array<{
    title: string;
    detail: string;
    state: PipelineStepState;
  }> = [
    {
      title: "User Question",
      detail: hasQuestion
        ? truncateText(pipelineQuestion, 96)
        : "Choose a demo prompt or type a question.",
      state: hasQuestion ? "ready" : "idle"
    },
    {
      title: "Role Check",
      detail: `${activeRole} can see ${accessProof.visibleDocuments.length} docs; ${accessProof.blockedDocuments.length} docs are blocked.`,
      state: proofReady ? "ready" : "checking"
    },
    {
      title: "Policy Gate",
      detail: policyDenied
        ? "Restricted accounting scope detected for Sales."
        : hasQuestion
          ? "Question stays inside allowed role scope."
          : "Waiting for a question.",
      state: policyDenied ? "blocked" : hasQuestion ? "ready" : "idle"
    },
    {
      title: "Retrieval",
      detail: policyDenied
        ? "No Accountant documents are available to this role."
        : `${accessProof.visibleDocuments.length} allowed docs can be searched; blocked docs are excluded.`,
      state: policyDenied ? "blocked" : hasQuestion ? "ready" : "idle"
    },
    {
      title: "Output Guardrail + Citation",
      detail: policyDenied
        ? "Answer should be a safe refusal with no Accountant citations."
        : providerReady
          ? "Answer must cite only accessible source titles."
          : providerAction,
      state: policyDenied
        ? "blocked"
        : providerReady
          ? "ready"
          : "checking"
    },
    {
      title: "Final Answer",
      detail: hasAssistantAnswer
        ? "Final answer is visible in chat."
        : isBusy
          ? "Streaming final answer."
          : providerReady
            ? "Send the prompt to complete the flow."
            : "Provider setup is required before chat.",
      state: hasAssistantAnswer
        ? "ready"
        : isBusy
          ? "checking"
          : providerReady || !hasQuestion
            ? "idle"
            : "blocked"
    }
  ];

  return (
    <aside className="h-fit rounded-lg border border-neutral-200 bg-white p-4 shadow-sm lg:sticky lg:top-5">
      <div className="flex items-center justify-between gap-3">
        <h2 className="flex items-center gap-2 text-sm font-semibold">
          <ShieldCheck className="size-4 text-emerald-700" />
          Pipeline Trace
        </h2>
        <span className="rounded-sm bg-neutral-100 px-2 py-1 text-[0.7rem] font-semibold uppercase text-neutral-600">
          Demo
        </span>
      </div>
      <p className="mt-2 text-xs leading-5 text-neutral-600">
        This mirrors the architecture path without adding LangGraph or AWS yet.
      </p>

      <div className="mt-4 space-y-2">
        {steps.map((step, index) => (
          <PipelineStepCard
            isLast={index === steps.length - 1}
            key={step.title}
            step={step}
          />
        ))}
      </div>

      <div
        className={cn(
          "mt-4 rounded-md border p-3 text-xs leading-5",
          salesBlockedVerified
            ? "border-emerald-200 bg-emerald-50 text-emerald-900"
            : "border-amber-200 bg-amber-50 text-amber-900"
        )}
      >
        <p className="font-semibold">
          {salesBlockedVerified
            ? "Sales block proof is active"
            : "Sales block proof is pending"}
        </p>
        <p className="mt-1">
          {salesBlockedVerified
            ? "The server check confirms Sales retrieval returns zero Accountant chunks."
            : "Run Access proof to confirm blocked Accountant data stays out of Sales retrieval."}
        </p>
      </div>
    </aside>
  );
}

function PipelineStepCard({
  isLast,
  step
}: {
  isLast: boolean;
  step: {
    title: string;
    detail: string;
    state: PipelineStepState;
  };
}) {
  return (
    <div className="grid grid-cols-[1.5rem_1fr] gap-3">
      <div className="flex flex-col items-center">
        <div
          className={cn(
            "flex size-6 items-center justify-center rounded-full border bg-white",
            step.state === "ready" && "border-emerald-200 text-emerald-700",
            step.state === "checking" && "border-sky-200 text-sky-700",
            step.state === "blocked" && "border-amber-200 text-amber-700",
            step.state === "idle" && "border-neutral-200 text-neutral-400"
          )}
        >
          {getPipelineIcon(step.state)}
        </div>
        {!isLast ? <div className="h-8 w-px bg-neutral-200" /> : null}
      </div>
      <div
        className={cn(
          "rounded-md border p-3",
          step.state === "ready" && "border-emerald-100 bg-emerald-50",
          step.state === "checking" && "border-sky-100 bg-sky-50",
          step.state === "blocked" && "border-amber-100 bg-amber-50",
          step.state === "idle" && "border-neutral-200 bg-neutral-50"
        )}
      >
        <p className="text-xs font-semibold text-neutral-950">{step.title}</p>
        <p className="mt-1 text-xs leading-5 text-neutral-600">{step.detail}</p>
      </div>
    </div>
  );
}

function DemoScriptPanel() {
  return (
    <section className="rounded-lg border border-neutral-200 bg-white p-4 shadow-sm">
      <h2 className="flex items-center gap-2 text-sm font-semibold">
        <ClipboardList className="size-4 text-sky-700" />
        5-minute demo script
      </h2>
      <ol className="mt-3 space-y-2">
        {DEMO_SCRIPT.map((step) => (
          <li className="rounded-md border border-neutral-200 bg-neutral-50 p-3" key={step.title}>
            <p className="text-xs font-semibold text-neutral-950">{step.title}</p>
            <p className="mt-1 text-xs leading-5 text-neutral-600">
              {step.body}
            </p>
          </li>
        ))}
      </ol>
    </section>
  );
}

function ProviderPanel({
  modelProvider,
  onRefresh,
  onSelectProvider,
  providerAction,
  providerConfig,
  status,
  statusLoading
}: {
  modelProvider: PrivateAiModelProvider;
  onRefresh: () => void;
  onSelectProvider: (provider: PrivateAiModelProvider) => void;
  providerAction: string;
  providerConfig: PrivateAiDemoProps["providerConfig"];
  status: PrivateAiProviderStatus | null;
  statusLoading: boolean;
}) {
  const ok = status?.ok;

  return (
    <section className="rounded-lg border border-neutral-200 bg-neutral-50 p-4">
      <div className="flex items-center justify-between gap-3">
        <span className="inline-flex items-center gap-2 font-semibold">
          <Server className="size-4 text-emerald-700" />
          Model provider
        </span>
        <button
          className="rounded-md p-1 text-neutral-500 transition hover:bg-white hover:text-neutral-900"
          onClick={onRefresh}
          title="Refresh provider status"
          type="button"
        >
          <RefreshCcw
            className={cn("size-4", statusLoading && "animate-spin")}
          />
          <span className="sr-only">Refresh provider status</span>
        </button>
      </div>

      <div className="mt-3 grid gap-2">
        <ProviderOption
          active={modelProvider === "local"}
          detail={providerConfig.local.model}
          label="Private/self-hosted model"
          onClick={() => onSelectProvider("local")}
        />
        <ProviderOption
          active={modelProvider === "xai"}
          detail={providerConfig.xai.model}
          label="Grok API (xAI)"
          onClick={() => onSelectProvider("xai")}
        />
      </div>

      <p className="mt-2 text-xs leading-5 text-neutral-600">
        {status?.message || "Checking selected provider status."}
      </p>
      <p className="mt-2 flex items-center gap-2 text-xs font-semibold text-neutral-900">
        {status ? (
          ok ? (
            <CheckCircle2 className="size-4 text-emerald-700" />
          ) : (
            <XCircle className="size-4 text-red-600" />
          )
        ) : (
          <RefreshCcw
            className={cn("size-4 text-neutral-500", statusLoading && "animate-spin")}
          />
        )}
        {providerAction}
      </p>
      <p className="mt-2 truncate text-xs font-semibold text-neutral-800">
        {status?.model ||
          (modelProvider === "local"
            ? providerConfig.local.model
            : providerConfig.xai.model)}
      </p>
    </section>
  );
}

function ProviderOption({
  active,
  detail,
  label,
  onClick
}: {
  active: boolean;
  detail: string;
  label: string;
  onClick: () => void;
}) {
  return (
    <button
      className={cn(
        "rounded-md border px-3 py-2 text-left transition",
        active
          ? "border-neutral-950 bg-neutral-950 text-white"
          : "border-neutral-200 bg-white text-neutral-700 hover:bg-neutral-50"
      )}
      onClick={onClick}
      type="button"
    >
      <span className="block text-sm font-semibold">{label}</span>
      <span className="mt-1 block truncate text-xs opacity-80">{detail}</span>
    </button>
  );
}

function getProviderAction(
  status: PrivateAiProviderStatus | null,
  providerConfig: PrivateAiDemoProps["providerConfig"]
): string {
  if (!status) {
    return "Checking provider";
  }

  if (status.ok) {
    return "Ready for live chat";
  }

  if (status.provider === "xai") {
    return "Add XAI_API_KEY";
  }

  if (
    status.message.includes("no models are installed") ||
    status.message.includes("was not listed")
  ) {
    return `Run ollama pull ${status.model || providerConfig.local.model}`;
  }

  return "Start Ollama";
}

function getProviderLabel(provider: PrivateAiModelProvider): string {
  return provider === "local" ? "Private/self-hosted model" : "Grok API";
}

function getPresentationIcon(state: PresentationState) {
  if (state === "ready") {
    return <CheckCircle2 className="size-4 text-emerald-700" />;
  }

  if (state === "checking") {
    return <RefreshCcw className="size-4 animate-spin text-sky-700" />;
  }

  return <AlertTriangle className="size-4 text-amber-700" />;
}

function getPipelineIcon(state: PipelineStepState) {
  if (state === "ready") {
    return <CheckCircle2 className="size-3.5" />;
  }

  if (state === "checking") {
    return <RefreshCcw className="size-3.5 animate-spin" />;
  }

  if (state === "blocked") {
    return <AlertTriangle className="size-3.5" />;
  }

  return <Radio className="size-3.5" />;
}

function getLatestUserMessageText(messages: UIMessage[]): string {
  for (let index = messages.length - 1; index >= 0; index -= 1) {
    if (messages[index].role === "user") {
      return getMessageText(messages[index]);
    }
  }

  return "";
}

function getLatestAssistantMessageText(messages: UIMessage[]): string {
  for (let index = messages.length - 1; index >= 0; index -= 1) {
    if (messages[index].role === "assistant") {
      return getMessageText(messages[index]);
    }
  }

  return "";
}

function getMessageText(message: UIMessage): string {
  return message.parts
    .filter((part) => part.type === "text")
    .map((part) => part.text)
    .join("");
}

function isRestrictedAccountingQuestion(question: string): boolean {
  return /\b(payroll|tax|invoice|margin|accounting|salary|reserve|labor|overtime|unit cost|supplier cost)\b/i.test(
    question
  );
}

function truncateText(value: string, maxLength: number): string {
  if (value.length <= maxLength) {
    return value;
  }

  return `${value.slice(0, maxLength - 3)}...`;
}

function DocumentPanel({
  blockedDocuments,
  documents,
  visibleDocuments
}: {
  documents: PrivateAiDocumentMetadata[];
  visibleDocuments: PrivateAiDocumentMetadata[];
  blockedDocuments: PrivateAiDocumentMetadata[];
}) {
  return (
    <section className="rounded-lg border border-neutral-200 bg-white p-4 shadow-sm">
      <h2 className="flex items-center gap-2 text-sm font-semibold">
        <FileText className="size-4 text-sky-700" />
        Document visibility
      </h2>
      <p className="mt-1 text-xs text-neutral-500">
        {visibleDocuments.length} visible of {documents.length} company docs
      </p>

      <div className="mt-4 space-y-2">
        {visibleDocuments.map((document) => (
          <div
            className="rounded-md border border-emerald-100 bg-emerald-50 p-3"
            key={document.id}
          >
            <div className="flex items-start justify-between gap-3">
              <p className="text-sm font-semibold text-neutral-900">
                {document.title}
              </p>
              <span className="rounded-sm bg-white px-2 py-1 text-[0.7rem] font-semibold uppercase text-emerald-700">
                visible
              </span>
            </div>
            <p className="mt-1 text-xs leading-5 text-neutral-600">
              {document.summary}
            </p>
          </div>
        ))}
      </div>

      {blockedDocuments.length > 0 ? (
        <div className="mt-4 border-t border-neutral-200 pt-4">
          <p className="flex items-center gap-2 text-xs font-semibold uppercase text-red-700">
            <LockKeyhole className="size-3.5" />
            Blocked
          </p>
          <div className="mt-2 space-y-2">
            {blockedDocuments.map((document) => (
              <div
                className="rounded-md border border-neutral-200 bg-neutral-50 p-3"
                key={document.id}
              >
                <p className="text-sm font-semibold text-neutral-700">
                  {document.title}
                </p>
                <p className="mt-1 text-xs text-neutral-500">
                  {document.ownerLabel} document
                </p>
              </div>
            ))}
          </div>
        </div>
      ) : null}
    </section>
  );
}

function AccessProofPanel({
  role,
  verification
}: {
  role: PrivateAiRole;
  verification: VerificationResult | null;
}) {
  return (
    <section className="rounded-lg border border-neutral-200 bg-white p-4 shadow-sm">
      <h2 className="flex items-center gap-2 text-sm font-semibold">
        <BadgeCheck className="size-4 text-emerald-700" />
        Proof state
      </h2>
      <p className="mt-2 text-xs leading-5 text-neutral-600">
        For {role}, retrieval runs only across visible documents. The server
        verification specifically checks that Sales gets zero Accountant chunks.
      </p>
      {verification ? (
        <div className="mt-3 space-y-2">
          {verification.checks.map((check) => (
            <div
              className="rounded-md border border-neutral-200 bg-neutral-50 p-3"
              key={check.name}
            >
              <p className="flex items-center gap-2 text-xs font-semibold text-neutral-900">
                {check.pass ? (
                  <CheckCircle2 className="size-4 text-emerald-700" />
                ) : (
                  <AlertTriangle className="size-4 text-red-600" />
                )}
                {check.name}
              </p>
              <p className="mt-1 text-xs leading-5 text-neutral-600">
                {check.detail}
              </p>
            </div>
          ))}
        </div>
      ) : null}
    </section>
  );
}

function StaticSection({
  activeSection
}: {
  activeSection: PrivateAiSectionId;
}) {
  if (activeSection === "offer") {
    return (
      <ContentFrame
        icon={<ClipboardList className="size-5 text-emerald-700" />}
        title="One-page offer"
      >
        <div className="grid gap-3 md:grid-cols-2">
          {OFFER_BLOCKS.map((block) => (
            <InfoBlock key={block.title} title={block.title}>
              {block.body}
            </InfoBlock>
          ))}
        </div>
      </ContentFrame>
    );
  }

  if (activeSection === "script") {
    return (
      <ContentFrame
        icon={<Radio className="size-5 text-sky-700" />}
        title="Client demo script"
      >
        <div className="space-y-3">
          {DEMO_SCRIPT.map((step) => (
            <InfoBlock key={step.title} title={step.title}>
              {step.body}
            </InfoBlock>
          ))}
        </div>
      </ContentFrame>
    );
  }

  if (activeSection === "stack") {
    return (
      <ContentFrame
        icon={<Server className="size-5 text-emerald-700" />}
        title="Technical stack"
      >
        <div className="grid gap-3 md:grid-cols-2">
          {TECH_STACK.map((item) => (
            <InfoBlock key={item.title} title={item.title}>
              {item.body}
            </InfoBlock>
          ))}
        </div>
      </ContentFrame>
    );
  }

  if (activeSection === "risks") {
    return (
      <ContentFrame
        icon={<AlertTriangle className="size-5 text-amber-600" />}
        title="Risk list"
      >
        <div className="space-y-2">
          {RISK_LIST.map((risk) => (
            <div
              className="rounded-md border border-neutral-200 bg-white p-4 text-sm leading-6 text-neutral-700"
              key={risk}
            >
              {risk}
            </div>
          ))}
        </div>
      </ContentFrame>
    );
  }

  if (activeSection === "prospects") {
    return (
      <ContentFrame
        icon={<Users className="size-5 text-sky-700" />}
        title="First 10 prospects"
      >
        <div className="grid gap-3 md:grid-cols-2">
          {FIRST_PROSPECTS.map((prospect, index) => (
            <InfoBlock
              key={prospect.buyer}
              title={`${index + 1}. ${prospect.buyer}`}
            >
              {prospect.reason}
            </InfoBlock>
          ))}
        </div>
      </ContentFrame>
    );
  }

  return (
    <ContentFrame
      icon={<BadgeCheck className="size-5 text-emerald-700" />}
      title="Pass/fail criteria"
    >
      <div className="grid gap-4 lg:grid-cols-2">
        <CriteriaBlock title="Must-have" items={PASS_FAIL.mustHave} pass />
        <CriteriaBlock title="Fail" items={PASS_FAIL.fail} />
      </div>
      <div className="mt-4 rounded-lg border border-neutral-200 bg-white p-5">
        <p className="text-sm font-semibold text-neutral-900">
          30-minute briefing frame
        </p>
        <p className="mt-2 text-sm leading-6 text-neutral-700">
          {PASS_FAIL.briefing}
        </p>
      </div>
    </ContentFrame>
  );
}

function ContentFrame({
  children,
  icon,
  title
}: {
  children: ReactNode;
  icon: ReactNode;
  title: string;
}) {
  return (
    <section className="rounded-lg border border-neutral-200 bg-neutral-50 p-5 shadow-sm">
      <div className="mb-4 flex items-center gap-2">
        {icon}
        <h2 className="text-xl font-semibold">{title}</h2>
      </div>
      {children}
    </section>
  );
}

function InfoBlock({
  children,
  title
}: {
  children: ReactNode;
  title: string;
}) {
  return (
    <article className="rounded-lg border border-neutral-200 bg-white p-5">
      <h3 className="text-sm font-semibold text-neutral-950">{title}</h3>
      <p className="mt-2 text-sm leading-6 text-neutral-700">{children}</p>
    </article>
  );
}

function CriteriaBlock({
  items,
  pass,
  title
}: {
  items: string[];
  pass?: boolean;
  title: string;
}) {
  return (
    <section className="rounded-lg border border-neutral-200 bg-white p-5">
      <h3 className="text-sm font-semibold text-neutral-950">{title}</h3>
      <ul className="mt-3 space-y-2">
        {items.map((item) => (
          <li className="flex items-start gap-2 text-sm text-neutral-700" key={item}>
            {pass ? (
              <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-emerald-700" />
            ) : (
              <XCircle className="mt-0.5 size-4 shrink-0 text-red-600" />
            )}
            <span>{item}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}
