"use client";

import { useChat } from "@ai-sdk/react";
import { DefaultChatTransport, type UIMessage } from "ai";
import {
  AlertTriangle,
  BadgeCheck,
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
  DEMO_SCRIPT,
  FIRST_PROSPECTS,
  OFFER_BLOCKS,
  PASS_FAIL,
  PRIVATE_AI_SECTIONS,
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
  const [activeRole, setActiveRole] = useState<PrivateAiRole>("Sales");
  const [modelProvider, setModelProvider] =
    useState<PrivateAiModelProvider>(
      providerConfig.xai.configured ? "xai" : "local"
    );
  const [activeSection, setActiveSection] =
    useState<PrivateAiSectionId>("demo");
  const [input, setInput] = useState("");
  const [status, setStatus] = useState<PrivateAiProviderStatus | null>(null);
  const [statusLoading, setStatusLoading] = useState(false);
  const [verification, setVerification] = useState<VerificationResult | null>(
    null
  );
  const [verificationLoading, setVerificationLoading] = useState(false);
  const [chatNotice, setChatNotice] = useState("");
  const accessProof = accessProofByRole[activeRole];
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

  return (
    <main className="min-h-screen bg-[#f4f6f4] text-neutral-950">
      <div className="mx-auto flex min-h-screen w-full max-w-7xl flex-col gap-5 px-4 py-5 sm:px-6 lg:px-8">
        <header className="rounded-lg border border-neutral-200 bg-white p-5 shadow-sm">
          <div className="flex flex-col gap-5 lg:flex-row lg:items-start lg:justify-between">
            <div className="max-w-3xl">
              <div className="flex items-center gap-2 text-sm font-semibold text-emerald-700">
                <ShieldCheck className="size-4" aria-hidden="true" />
                Private AI Setup for Sensitive Company Documents
              </div>
              <h1 className="mt-3 text-3xl font-semibold leading-tight sm:text-4xl">
                Private document chat with visible role separation.
              </h1>
              <p className="mt-3 max-w-2xl text-sm leading-6 text-neutral-600">
                A boss-ready proof that a private/self-hosted model or Grok API
                can answer from allowed company docs while Sales cannot access
                Accountant data.
              </p>
            </div>

            <div className="grid gap-3 text-sm lg:w-[32rem] xl:grid-cols-2">
              <ProviderPanel
                modelProvider={modelProvider}
                onRefresh={refreshStatus}
                onSelectProvider={changeModelProvider}
                providerConfig={providerConfig}
                providerAction={providerAction}
                status={status}
                statusLoading={statusLoading}
              />
              <button
                className="rounded-lg border border-neutral-200 bg-neutral-50 p-4 text-left transition hover:bg-white"
                onClick={runVerification}
                type="button"
              >
                <div className="flex items-center justify-between gap-3">
                  <span className="inline-flex items-center gap-2 font-semibold">
                    <LockKeyhole className="size-4 text-sky-700" />
                    Access proof
                  </span>
                  <RefreshCcw
                    className={cn(
                      "size-4 text-neutral-500",
                      verificationLoading && "animate-spin"
                    )}
                  />
                </div>
                <p className="mt-2 text-xs leading-5 text-neutral-600">
                  {verification
                    ? verification.ok
                      ? "Sales retrieval is blocked from Accountant docs."
                      : "A verification check failed."
                    : "Run deterministic role-access checks."}
                </p>
              </button>
            </div>
          </div>

          <PresentationStatusStrip
            modelProvider={modelProvider}
            providerAction={providerAction}
            providerReady={providerReady}
            statusLoading={statusLoading}
            verification={verification}
            verificationLoading={verificationLoading}
          />

          <nav className="mt-5 flex flex-wrap gap-2">
            {PRIVATE_AI_SECTIONS.map((section) => (
              <button
                className={cn(
                  "rounded-md px-3 py-2 text-sm font-semibold transition",
                  activeSection === section.id
                    ? "bg-neutral-950 text-white"
                    : "border border-neutral-200 bg-white text-neutral-700 hover:bg-neutral-50"
                )}
                key={section.id}
                onClick={() => setActiveSection(section.id)}
                type="button"
              >
                {section.label}
              </button>
            ))}
          </nav>
        </header>

        {activeSection === "demo" ? (
          <section className="grid min-h-[42rem] gap-5 lg:grid-cols-[18rem_minmax(0,1fr)_20rem]">
            <aside className="flex flex-col gap-5">
              <section className="rounded-lg border border-neutral-200 bg-white p-4 shadow-sm">
                <h2 className="flex items-center gap-2 text-sm font-semibold">
                  <Users className="size-4 text-emerald-700" />
                  Demo role
                </h2>
                <div className="mt-3 grid gap-2">
                  {PRIVATE_AI_ROLES.map((role) => {
                    const Icon = ROLE_ICONS[role];

                    return (
                      <button
                        className={cn(
                          "flex items-center justify-between rounded-md border px-3 py-2 text-left text-sm transition",
                          activeRole === role
                            ? "border-neutral-950 bg-neutral-950 text-white"
                            : "border-neutral-200 bg-white text-neutral-700 hover:bg-neutral-50"
                        )}
                        key={role}
                        onClick={() => changeRole(role)}
                        type="button"
                      >
                        <span className="inline-flex items-center gap-2 font-semibold">
                          <Icon className="size-4" aria-hidden="true" />
                          {role}
                        </span>
                        <span className="text-xs opacity-80">
                          {accessProofByRole[role].visibleDocuments.length} docs
                        </span>
                      </button>
                    );
                  })}
                </div>
              </section>

              <DemoScriptPanel />
              <DocumentPanel
                blockedDocuments={accessProof.blockedDocuments}
                documents={documents}
                visibleDocuments={accessProof.visibleDocuments}
              />
              <AccessProofPanel
                role={activeRole}
                verification={verification}
              />
            </aside>

            <section className="flex min-h-0 flex-col rounded-lg border border-neutral-200 bg-white shadow-sm">
              <div className="border-b border-neutral-200 p-4">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <h2 className="flex items-center gap-2 text-base font-semibold">
                      <Database className="size-4 text-emerald-700" />
                      Chat with allowed company docs
                    </h2>
                    <p className="mt-1 text-sm text-neutral-600">
                      Current role: {activeRole}. Blocked docs are filtered
                      before retrieval and prompt construction.
                    </p>
                  </div>
                  {isBusy ? (
                    <button
                      className="inline-flex items-center gap-2 rounded-md border border-neutral-300 px-3 py-2 text-sm font-semibold text-neutral-800 transition hover:bg-neutral-50"
                      onClick={stop}
                      type="button"
                    >
                      <Square className="size-4" aria-hidden="true" />
                      Stop
                    </button>
                  ) : null}
                </div>

                <div className="mt-3 grid gap-2 md:grid-cols-3">
                  {DEMO_PROMPTS.map((item) => (
                    <button
                      className="rounded-md border border-neutral-200 bg-neutral-50 px-3 py-2 text-left text-xs transition hover:bg-white disabled:opacity-50"
                      disabled={isBusy}
                      key={item.label}
                      onClick={() => loadDemoPrompt(item.role, item.prompt)}
                      type="button"
                    >
                      <span className="block font-semibold text-neutral-900">
                        {item.label}
                      </span>
                      <span className="mt-1 block text-neutral-600">
                        {item.role}: {item.prompt}
                      </span>
                    </button>
                  ))}
                </div>
              </div>

              {!providerReady ? (
                <div className="mx-4 mt-4 rounded-md border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
                  <p className="font-semibold">Live chat is blocked for setup.</p>
                  <p className="mt-1 leading-6">
                    {providerAction}. Role visibility and access proof still
                    work without the model.
                  </p>
                </div>
              ) : null}

              <div className="min-h-0 flex-1 overflow-y-auto p-4">
                {messages.length === 0 ? (
                  <div className="flex min-h-80 flex-col items-center justify-center rounded-lg border border-dashed border-neutral-300 bg-neutral-50 p-8 text-center">
                    <Radio className="size-10 text-emerald-700" />
                    <h3 className="mt-3 text-lg font-semibold">
                      {providerReady
                        ? `Ask from the ${activeRole} role`
                        : "Model provider setup required"}
                    </h3>
                    <p className="mt-2 max-w-md text-sm leading-6 text-neutral-600">
                      {providerReady
                        ? `Try the blocked Sales payroll query using ${getProviderLabel(modelProvider)}, then switch to Accountant or Director and ask the same topic.`
                        : `${providerAction}, then rerun the status check to enable live chat.`}
                    </p>
                  </div>
                ) : (
                  <div className="space-y-5">
                    {messages.map((message) => (
                      <Message from={message.role} key={message.id}>
                        <MessageContent
                          className={
                            message.role === "user"
                              ? "bg-neutral-950 text-white"
                              : "rounded-lg border border-neutral-200 bg-neutral-50 p-4 text-neutral-900"
                          }
                        >
                          {message.parts.map((part, index) => {
                            if (part.type !== "text") {
                              return null;
                            }

                            return (
                              <MessageResponse
                                className={
                                  message.role === "user"
                                    ? "prose-invert"
                                    : "prose-neutral"
                                }
                                key={`${message.id}-${index}`}
                              >
                                {part.text}
                              </MessageResponse>
                            );
                          })}
                        </MessageContent>
                      </Message>
                    ))}
                  </div>
                )}
              </div>

              {error ? (
                <div className="mx-4 mb-3 rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-800">
                  {error.message}
                </div>
              ) : null}
              {chatNotice ? (
                <div className="mx-4 mb-3 rounded-md border border-amber-200 bg-amber-50 px-4 py-3 text-sm font-medium text-amber-900">
                  {chatNotice}
                </div>
              ) : null}

              <form className="border-t border-neutral-200 p-4" onSubmit={handleSubmit}>
                <div className="flex items-end gap-3 rounded-lg border border-neutral-300 bg-white p-2 focus-within:border-emerald-700 focus-within:ring-4 focus-within:ring-emerald-100">
                  <textarea
                    className="max-h-32 min-h-12 flex-1 resize-none bg-transparent px-2 py-2 text-sm leading-6 outline-none placeholder:text-neutral-400"
                    disabled={!providerReady || isBusy}
                    onChange={(event) => setInput(event.target.value)}
                    onKeyDown={(event) => {
                      if (event.key === "Enter" && !event.shiftKey) {
                        event.preventDefault();
                        event.currentTarget.form?.requestSubmit();
                      }
                    }}
                    placeholder={
                      providerReady
                        ? "Ask about pricing, strategy, or restricted finance details..."
                        : "Select or configure a model provider to enable live chat."
                    }
                    value={input}
                  />
                  <button
                    className="inline-flex size-10 items-center justify-center rounded-md bg-neutral-950 text-white transition hover:bg-neutral-800 disabled:cursor-not-allowed disabled:opacity-50"
                    disabled={!input.trim() || !providerReady || isBusy}
                    title="Send message"
                    type="submit"
                  >
                    <Send className="size-4" aria-hidden="true" />
                    <span className="sr-only">Send message</span>
                  </button>
                </div>
              </form>
            </section>

            <PipelineTracePanel
              activeRole={activeRole}
              accessProof={accessProof}
              isBusy={isBusy}
              messages={messages}
              pipelineQuestion={pipelineQuestion}
              policyDenied={policyDenied}
              providerAction={providerAction}
              providerReady={providerReady}
              salesBlockedVerified={salesBlockedVerified}
              verification={verification}
            />
          </section>
        ) : (
          <StaticSection activeSection={activeSection} />
        )}
      </div>
    </main>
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
