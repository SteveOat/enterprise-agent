"use client";

import { useChat } from "@ai-sdk/react";
import { DefaultChatTransport, type UIMessage } from "ai";
import {
  AlertTriangle,
  ArrowLeft,
  Bot,
  BriefcaseBusiness,
  Calculator,
  CheckCircle2,
  Handshake,
  Send,
  ShieldCheck,
  Square,
  UserCog
} from "lucide-react";
import {
  useEffect,
  useMemo,
  useState,
  type FormEvent,
  type ReactNode
} from "react";

import {
  Message,
  MessageContent,
  MessageResponse
} from "@/components/ai-elements/message";
import type { AgentGraphTraceStep } from "@/lib/agents/types";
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
import { getRoleAgentProfile } from "@/lib/private-ai/role-agents";
import {
  PRIVATE_AI_ROLES,
  type PrivateAiModelProvider,
  type PrivateAiRole
} from "@/lib/private-ai/types";
import { cn } from "@/lib/utils";

type PrivateAiDemoProps = {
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
  traces?: Record<PrivateAiRole, AgentGraphTraceStep[]>;
  generatedAt: string;
};

type LocalRuntimeConfig = {
  baseURL: string;
  model: string;
  apiKey: string;
};

const ROLE_ICONS: Record<PrivateAiRole, typeof UserCog> = {
  Director: UserCog,
  Accountant: Calculator,
  Sales: Handshake
};

const LOCAL_CONFIG_STORAGE_KEY = "private-ai-local-runtime";

function getAgentToneClasses(role: PrivateAiRole) {
  if (role === "Director") {
    return {
      card: "border-neutral-200 hover:border-neutral-400 focus:ring-neutral-100",
      icon: "bg-neutral-100 text-neutral-900 group-hover:bg-neutral-950 group-hover:text-white",
      iconText: "text-neutral-800",
      pill: "bg-neutral-950 text-white"
    };
  }

  if (role === "Accountant") {
    return {
      card: "border-sky-100 hover:border-sky-300 focus:ring-sky-100",
      icon: "bg-sky-50 text-sky-800 group-hover:bg-sky-100",
      iconText: "text-sky-700",
      pill: "bg-sky-950 text-white"
    };
  }

  return {
    card: "border-emerald-100 hover:border-emerald-300 focus:ring-emerald-100",
    icon: "bg-emerald-50 text-emerald-800 group-hover:bg-emerald-100",
    iconText: "text-emerald-700",
    pill: "bg-emerald-950 text-white"
  };
}

export function PrivateAiDemo({
  accessProofByRole,
  providerConfig
}: PrivateAiDemoProps) {
  const [selectedRole, setSelectedRole] = useState<PrivateAiRole | null>(null);
  const [activeRole, setActiveRole] = useState<PrivateAiRole>("Sales");
  const [modelProvider, setModelProvider] =
    useState<PrivateAiModelProvider>(
      providerConfig.xai.configured ? "xai" : "local"
    );
  const [input, setInput] = useState("");
  const [status, setStatus] = useState<PrivateAiProviderStatus | null>(null);
  const [verification, setVerification] = useState<VerificationResult | null>(
    null
  );
  const [activeDrawer, setActiveDrawer] = useState<
    "documents" | "proof" | "kit" | "settings" | null
  >(null);
  const [activeSection, setActiveSection] =
    useState<PrivateAiSectionId>("offer");
  const [localConfig, setLocalConfig] = useState<LocalRuntimeConfig>({
    baseURL: providerConfig.local.baseURL,
    model: providerConfig.local.model,
    apiKey: ""
  });
  const [settingsDraft, setSettingsDraft] = useState<LocalRuntimeConfig>({
    baseURL: providerConfig.local.baseURL,
    model: providerConfig.local.model,
    apiKey: ""
  });

  const accessProof = accessProofByRole[activeRole];
  const activeAgentProfile = getRoleAgentProfile(activeRole);
  const activeAgentTone = getAgentToneClasses(activeRole);
  const providerReady = status?.ok === true;
  const providerAction = getProviderAction(status, providerConfig);

  const transport = useMemo(
    () =>
      new DefaultChatTransport<UIMessage>({
        api: "/api/private-ai/chat",
        prepareSendMessagesRequest: ({ messages }) => {
          const body: {
            role: PrivateAiRole;
            provider: PrivateAiModelProvider;
            messages: UIMessage[];
            localConfig?: LocalRuntimeConfig;
          } = {
            role: activeRole,
            provider: modelProvider,
            messages
          };

          if (modelProvider === "local") {
            body.localConfig = localConfig;
          }

          return { body };
        }
      }),
    [activeRole, localConfig, modelProvider]
  );

  const {
    clearError,
    messages,
    sendMessage,
    setMessages,
    status: chatStatus,
    stop
  } = useChat({
    id: `private-ai-${activeRole}-${modelProvider}`,
    messages: [],
    transport
  });

  const isBusy = chatStatus === "submitted" || chatStatus === "streaming";

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(LOCAL_CONFIG_STORAGE_KEY);

      if (!saved) {
        return;
      }

      const parsed = JSON.parse(saved) as Partial<LocalRuntimeConfig>;
      const savedConfig = {
        baseURL:
          typeof parsed.baseURL === "string"
            ? parsed.baseURL
            : providerConfig.local.baseURL,
        model:
          typeof parsed.model === "string"
            ? parsed.model
            : providerConfig.local.model,
        apiKey: ""
      };

      setLocalConfig(savedConfig);
      setSettingsDraft(savedConfig);
    } catch {
      window.localStorage.removeItem(LOCAL_CONFIG_STORAGE_KEY);
    }
  }, [providerConfig.local.baseURL, providerConfig.local.model]);

  useEffect(() => {
    void refreshStatus();
  }, [localConfig, modelProvider]);

  useEffect(() => {
    void runVerification();
  }, []);

  async function refreshStatus(runtimeConfig = localConfig) {
    try {
      const response =
        modelProvider === "local"
          ? await fetch("/api/private-ai/status", {
              body: JSON.stringify({
                provider: modelProvider,
                localConfig: runtimeConfig
              }),
              cache: "no-store",
              headers: {
                "Content-Type": "application/json"
              },
              method: "POST"
            })
          : await fetch(`/api/private-ai/status?provider=${modelProvider}`, {
              cache: "no-store"
            });
      const body = (await response.json()) as
        | PrivateAiProviderStatus
        | { error?: string };

      if (!response.ok || !("ok" in body)) {
        setStatus(
          createProviderErrorStatus({
            localConfig: runtimeConfig,
            message:
              "error" in body && body.error
                ? body.error
                : "Could not check the selected model provider.",
            modelProvider,
            providerConfig
          })
        );
        return;
      }

      setStatus(body);
    } catch {
      setStatus(
        createProviderErrorStatus({
          localConfig: runtimeConfig,
          message: "Could not reach the private AI status route.",
          modelProvider,
          providerConfig
        })
      );
    }
  }

  async function runVerification() {
    try {
      const response = await fetch("/api/private-ai/verify", {
        cache: "no-store"
      });
      const body = (await response.json()) as VerificationResult;

      setVerification(body);
    } catch {
      setVerification(null);
    }
  }

  function selectRole(role: PrivateAiRole) {
    setSelectedRole(role);
    setActiveRole(role);
    setMessages([]);
    setInput("");
    clearError();
  }

  function returnToRoleSelection() {
    if (isBusy) {
      stop();
    }

    setSelectedRole(null);
    setMessages([]);
    setInput("");
    clearError();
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
    setInput("");
    clearError();
  }

  function applyLocalSettings(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const nextConfig = {
      baseURL: settingsDraft.baseURL.trim(),
      model: settingsDraft.model.trim(),
      apiKey: settingsDraft.apiKey.trim()
    };

    setLocalConfig(nextConfig);
    setStatus(null);
    setActiveDrawer(null);

    try {
      window.localStorage.setItem(
        LOCAL_CONFIG_STORAGE_KEY,
        JSON.stringify({
          baseURL: nextConfig.baseURL,
          model: nextConfig.model
        })
      );
    } catch {
      // Runtime API keys intentionally stay in memory only.
    }

    void refreshStatus(nextConfig);
  }

  function submitPrompt(text: string) {
    const prompt = text.trim();

    if (!prompt || isBusy) {
      return;
    }

    if (!providerReady) {
      setActiveDrawer("settings");
      return;
    }

    clearError();
    sendMessage({ text: prompt });
    setInput("");
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    submitPrompt(input);
  }

  if (!selectedRole) {
    return (
      <main className="private-ai-fade-in flex min-h-screen items-center justify-center bg-[#f4f6f4] px-6">
        <div className="w-full max-w-3xl text-center">
          <div className="mb-8">
            <div className="mx-auto mb-3 inline-flex items-center gap-2 rounded-full bg-white px-4 py-1 text-xs font-semibold text-neutral-600 ring-1 ring-neutral-200">
              Private AI Document Demo
            </div>
            <h1 className="text-3xl font-semibold tracking-tight">
              Choose your role
            </h1>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            {PRIVATE_AI_ROLES.map((role) => {
              const Icon = ROLE_ICONS[role];
              const profile = getRoleAgentProfile(role);
              const tone = getAgentToneClasses(role);

              return (
                <button
                  className={cn(
                    "group flex min-h-48 flex-col items-start rounded-lg border bg-white p-6 text-left transition focus:outline-none focus:ring-2 focus:ring-offset-2",
                    tone.card
                  )}
                  key={role}
                  onClick={() => selectRole(role)}
                  type="button"
                >
                  <div className={cn("mb-4 rounded-full p-3", tone.icon)}>
                    <Icon className="size-6" />
                  </div>
                  <div className="text-xl font-semibold">{profile.name}</div>
                  <div className="mt-1 text-sm text-neutral-600">
                    {profile.title}
                  </div>
                  <div className="mt-auto pt-8 text-xs font-medium text-neutral-500 group-hover:text-neutral-700">
                    Enter chat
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
    <main className="private-ai-fade-in min-h-screen bg-[#f4f6f4] text-neutral-950">
      <header className="sticky top-0 z-30 border-b bg-white/95 backdrop-blur">
        <div className="mx-auto flex min-h-14 max-w-5xl flex-wrap items-center justify-between gap-3 px-4 py-2">
          <div className="flex items-center gap-3">
            <button
              className="inline-flex items-center gap-1.5 rounded-md border border-neutral-200 bg-white px-2.5 py-1 text-xs font-medium text-neutral-700 hover:bg-neutral-50"
              onClick={returnToRoleSelection}
              type="button"
            >
              <ArrowLeft className="size-3.5" />
              Change role
            </button>
            <div
              className={cn(
                "inline-flex items-center gap-2 rounded-full px-3 py-1 text-xs font-semibold",
                activeAgentTone.pill
              )}
            >
              {(() => {
                const Icon = ROLE_ICONS[activeRole];
                return <Icon className="size-3.5" />;
              })()}
              {activeAgentProfile.name}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              className="rounded-md border border-neutral-300 bg-white px-2 py-1 text-xs font-medium outline-none"
              onChange={(event) =>
                changeModelProvider(event.target.value as PrivateAiModelProvider)
              }
              value={modelProvider}
            >
              <option value="xai">Grok ({providerConfig.xai.model})</option>
              <option value="local">Ollama / External</option>
            </select>
            <TopBarButton onClick={() => setActiveDrawer("documents")}>
              Documents
            </TopBarButton>
            <TopBarButton onClick={() => setActiveDrawer("proof")}>
              Access proof
            </TopBarButton>
            <TopBarButton onClick={() => setActiveDrawer("kit")}>
              Demo kit
            </TopBarButton>
            <TopBarButton onClick={() => setActiveDrawer("settings")}>
              Model settings
            </TopBarButton>
          </div>
        </div>
      </header>

      <div className="mx-auto w-full max-w-3xl px-4 pt-6">
        <section className="flex h-[calc(100vh-5rem)] flex-col rounded-lg border border-neutral-200 bg-white shadow-sm">
          <div className="flex items-center justify-between border-b px-4 py-3 text-sm font-semibold">
            <div className="flex items-center gap-2">
              <Bot className={cn("size-4", activeAgentTone.iconText)} />
              {activeAgentProfile.name}
            </div>
            {isBusy ? (
              <button
                className="rounded-md border px-2 py-0.5 text-xs"
                onClick={stop}
                type="button"
              >
                <Square className="inline size-3.5" /> Stop
              </button>
            ) : null}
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
                      {message.parts.map((part, index) =>
                        part.type === "text" ? (
                          <MessageResponse key={index}>
                            {part.text}
                          </MessageResponse>
                        ) : null
                      )}
                    </MessageContent>
                  </Message>
                ))}
              </div>
            )}
          </div>

          {!providerReady ? (
            <div className="border-t border-amber-100 bg-amber-50 px-4 py-2 text-xs font-medium text-amber-900">
              {status?.message || providerAction}
            </div>
          ) : null}

          <form className="border-t p-3" onSubmit={handleSubmit}>
            <div className="flex items-end gap-2 rounded-lg border border-neutral-300 bg-white p-2">
              <textarea
                className="max-h-36 min-h-11 flex-1 resize-none bg-transparent px-2 py-2 text-sm outline-none"
                disabled={!providerReady || isBusy}
                onChange={(event) => setInput(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === "Enter" && !event.shiftKey) {
                    event.preventDefault();
                    event.currentTarget.form?.requestSubmit();
                  }
                }}
                placeholder={
                  providerReady ? "Type a message..." : "Configure model first..."
                }
                value={input}
              />
              <button
                className="inline-flex size-9 items-center justify-center rounded-md bg-neutral-950 text-white disabled:bg-neutral-300"
                disabled={!input.trim() || !providerReady || isBusy}
                type="submit"
              >
                <Send className="size-4" />
              </button>
            </div>
          </form>
        </section>
      </div>

      <Drawer
        onClose={() => setActiveDrawer(null)}
        open={activeDrawer !== null}
        title={activeDrawer ? DRAWER_LABELS[activeDrawer] : ""}
        widthClassName={activeDrawer === "kit" ? "max-w-2xl" : "max-w-xl"}
      >
        {activeDrawer === "documents" ? (
          <div className="space-y-5 text-sm">
            <div>
              <div className="font-semibold">Visible to {activeRole}</div>
              <ul className="mt-2 list-disc space-y-1 pl-5">
                {accessProof.visibleDocuments.map((document) => (
                  <li key={document.id}>{document.title}</li>
                ))}
              </ul>
            </div>
            <div>
              <div className="font-semibold text-amber-700">Blocked</div>
              <ul className="mt-2 list-disc space-y-1 pl-5 text-neutral-600">
                {accessProof.blockedDocuments.map((document) => (
                  <li key={document.id}>{document.title}</li>
                ))}
              </ul>
            </div>
          </div>
        ) : null}

        {activeDrawer === "proof" ? (
          <AccessProofDrawer
            activeRole={activeRole}
            verification={verification}
          />
        ) : null}

        {activeDrawer === "kit" ? (
          <DemoKitDrawer
            activeSection={activeSection}
            onSelectSection={setActiveSection}
          />
        ) : null}

        {activeDrawer === "settings" ? (
          <form className="space-y-4 text-sm" onSubmit={applyLocalSettings}>
            <div>
              <label className="block text-xs font-medium text-neutral-500">
                Provider
              </label>
              <select
                className="mt-1 w-full rounded border p-2 text-sm"
                onChange={(event) =>
                  changeModelProvider(
                    event.target.value as PrivateAiModelProvider
                  )
                }
                value={modelProvider}
              >
                <option value="xai">Grok API (xAI)</option>
                <option value="local">Ollama / External</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-neutral-500">
                Base URL
              </label>
              <input
                className="mt-1 w-full rounded border p-2 text-sm"
                onChange={(event) =>
                  setSettingsDraft({
                    ...settingsDraft,
                    baseURL: event.target.value
                  })
                }
                value={settingsDraft.baseURL}
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-neutral-500">
                Model
              </label>
              <input
                className="mt-1 w-full rounded border p-2 text-sm"
                onChange={(event) =>
                  setSettingsDraft({
                    ...settingsDraft,
                    model: event.target.value
                  })
                }
                value={settingsDraft.model}
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-neutral-500">
                API key
              </label>
              <input
                className="mt-1 w-full rounded border p-2 text-sm"
                onChange={(event) =>
                  setSettingsDraft({
                    ...settingsDraft,
                    apiKey: event.target.value
                  })
                }
                placeholder="Optional; kept in browser memory"
                type="password"
                value={settingsDraft.apiKey}
              />
            </div>
            <p className="rounded border border-neutral-200 bg-neutral-50 p-2 text-xs text-neutral-600">
              {status?.message || "Provider status has not been checked yet."}
            </p>
            <button
              className="w-full rounded bg-neutral-950 py-2 text-sm text-white"
              type="submit"
            >
              Apply &amp; Check
            </button>
          </form>
        ) : null}
      </Drawer>
    </main>
  );
}

const DRAWER_LABELS = {
  documents: "Documents",
  proof: "Access proof",
  kit: "Demo kit",
  settings: "Model settings"
} as const;

function AccessProofDrawer({
  activeRole,
  verification
}: {
  activeRole: PrivateAiRole;
  verification: VerificationResult | null;
}) {
  const trace = verification?.traces?.[activeRole] ?? [];

  return (
    <div className="space-y-5 text-sm">
      <section className="rounded-lg border border-neutral-200 bg-white p-4">
        <div className="flex items-center gap-2 font-semibold">
          <ShieldCheck className="size-4 text-emerald-700" />
          Server access proof
        </div>
        <p className="mt-2 text-neutral-600">
          Role separation is enforced server-side before retrieval and before
          prompt construction. Blocked document text is not sent to the model.
        </p>
      </section>

      <section className="space-y-2">
        {verification ? (
          verification.checks.map((check) => (
            <div
              className="rounded-lg border border-neutral-200 bg-neutral-50 p-3"
              key={check.name}
            >
              <p className="flex items-center gap-2 font-semibold text-neutral-950">
                {check.pass ? (
                  <CheckCircle2 className="size-4 text-emerald-700" />
                ) : (
                  <AlertTriangle className="size-4 text-amber-700" />
                )}
                {check.name}
              </p>
              <p className="mt-1 text-xs leading-5 text-neutral-600">
                {check.detail}
              </p>
            </div>
          ))
        ) : (
          <p className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
            Verification is not available yet.
          </p>
        )}
      </section>

      <section className="rounded-lg border border-neutral-200 bg-white p-4">
        <div className="flex items-center gap-2 font-semibold">
          <BriefcaseBusiness className="size-4 text-sky-700" />
          LangGraph pipeline trace
        </div>
        <p className="mt-2 text-xs leading-5 text-neutral-600">
          This is the trace emitted by the server graph for the selected role.
        </p>
        <div className="mt-4 space-y-2">
          {trace.length > 0 ? (
            trace.map((step, index) => (
              <PipelineTraceStep
                isLast={index === trace.length - 1}
                key={`${step.nodeId}-${index}`}
                step={step}
              />
            ))
          ) : (
            <p className="rounded border border-neutral-200 bg-neutral-50 p-3 text-xs text-neutral-600">
              No trace has been returned yet.
            </p>
          )}
        </div>
      </section>
    </div>
  );
}

function PipelineTraceStep({
  isLast,
  step
}: {
  isLast: boolean;
  step: AgentGraphTraceStep;
}) {
  return (
    <div className="grid grid-cols-[1.5rem_1fr] gap-3">
      <div className="flex flex-col items-center">
        <div
          className={cn(
            "flex size-6 items-center justify-center rounded-full border bg-white",
            step.status === "completed" && "border-emerald-200 text-emerald-700",
            step.status === "blocked" && "border-amber-200 text-amber-700",
            step.status === "failed" && "border-red-200 text-red-700",
            step.status === "skipped" && "border-neutral-200 text-neutral-400"
          )}
        >
          {step.status === "completed" ? (
            <CheckCircle2 className="size-3.5" />
          ) : (
            <AlertTriangle className="size-3.5" />
          )}
        </div>
        {!isLast ? <div className="h-7 w-px bg-neutral-200" /> : null}
      </div>
      <div className="rounded-lg border border-neutral-200 bg-neutral-50 p-3">
        <p className="text-xs font-semibold text-neutral-950">{step.label}</p>
        {step.detail ? (
          <p className="mt-1 text-xs leading-5 text-neutral-600">
            {step.detail}
          </p>
        ) : null}
      </div>
    </div>
  );
}

function DemoKitDrawer({
  activeSection,
  onSelectSection
}: {
  activeSection: PrivateAiSectionId;
  onSelectSection: (section: PrivateAiSectionId) => void;
}) {
  return (
    <div className="space-y-4 text-sm">
      <div className="flex flex-wrap gap-2">
        {DEMO_KIT_SECTIONS.map((section) => (
          <button
            className={cn(
              "rounded-md border px-3 py-1.5 text-xs font-semibold",
              activeSection === section.id
                ? "border-neutral-950 bg-neutral-950 text-white"
                : "border-neutral-200 bg-white text-neutral-700 hover:bg-neutral-50"
            )}
            key={section.id}
            onClick={() => onSelectSection(section.id)}
            type="button"
          >
            {section.label}
          </button>
        ))}
      </div>
      <DemoKitSection activeSection={activeSection} />
    </div>
  );
}

function DemoKitSection({
  activeSection
}: {
  activeSection: PrivateAiSectionId;
}) {
  if (activeSection === "offer") {
    return (
      <KitPanel title="One-page offer">
        <div className="grid gap-3 sm:grid-cols-2">
          {OFFER_BLOCKS.map((block) => (
            <InfoBlock body={block.body} key={block.title} title={block.title} />
          ))}
        </div>
      </KitPanel>
    );
  }

  if (activeSection === "script") {
    return (
      <KitPanel title="Client demo script">
        <div className="space-y-3">
          {DEMO_SCRIPT.map((step) => (
            <InfoBlock body={step.body} key={step.title} title={step.title} />
          ))}
        </div>
      </KitPanel>
    );
  }

  if (activeSection === "stack") {
    return (
      <KitPanel title="Technical stack">
        <div className="grid gap-3 sm:grid-cols-2">
          {TECH_STACK.map((item) => (
            <InfoBlock body={item.body} key={item.title} title={item.title} />
          ))}
        </div>
      </KitPanel>
    );
  }

  if (activeSection === "risks") {
    return (
      <KitPanel title="Risk list">
        <ul className="space-y-2">
          {RISK_LIST.map((risk) => (
            <li
              className="rounded-lg border border-neutral-200 bg-neutral-50 p-3 text-neutral-700"
              key={risk}
            >
              {risk}
            </li>
          ))}
        </ul>
      </KitPanel>
    );
  }

  if (activeSection === "prospects") {
    return (
      <KitPanel title="First 10 prospects">
        <div className="grid gap-3 sm:grid-cols-2">
          {FIRST_PROSPECTS.map((prospect, index) => (
            <InfoBlock
              body={prospect.reason}
              key={prospect.buyer}
              title={`${index + 1}. ${prospect.buyer}`}
            />
          ))}
        </div>
      </KitPanel>
    );
  }

  return (
    <KitPanel title="Pass/fail criteria">
      <div className="grid gap-4 sm:grid-cols-2">
        <CriteriaBlock items={PASS_FAIL.mustHave} title="Must-have" />
        <CriteriaBlock items={PASS_FAIL.fail} title="Fail" tone="fail" />
      </div>
      <div className="mt-4 rounded-lg border border-neutral-200 bg-neutral-50 p-4 text-sm leading-6 text-neutral-700">
        {PASS_FAIL.briefing}
      </div>
    </KitPanel>
  );
}

function KitPanel({
  children,
  title
}: {
  children: ReactNode;
  title: string;
}) {
  return (
    <section className="rounded-lg border border-neutral-200 bg-white p-4">
      <h2 className="text-base font-semibold text-neutral-950">{title}</h2>
      <div className="mt-4">{children}</div>
    </section>
  );
}

function InfoBlock({
  body,
  title
}: {
  body: string;
  title: string;
}) {
  return (
    <article className="rounded-lg border border-neutral-200 bg-neutral-50 p-3">
      <h3 className="text-xs font-semibold text-neutral-950">{title}</h3>
      <p className="mt-2 text-xs leading-5 text-neutral-600">{body}</p>
    </article>
  );
}

function CriteriaBlock({
  items,
  title,
  tone = "pass"
}: {
  items: string[];
  title: string;
  tone?: "pass" | "fail";
}) {
  return (
    <section className="rounded-lg border border-neutral-200 bg-neutral-50 p-3">
      <h3 className="text-xs font-semibold text-neutral-950">{title}</h3>
      <ul className="mt-3 space-y-2">
        {items.map((item) => (
          <li className="flex items-start gap-2 text-xs text-neutral-700" key={item}>
            {tone === "pass" ? (
              <CheckCircle2 className="mt-0.5 size-3.5 shrink-0 text-emerald-700" />
            ) : (
              <AlertTriangle className="mt-0.5 size-3.5 shrink-0 text-amber-700" />
            )}
            <span>{item}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}

function TopBarButton({
  children,
  onClick
}: {
  children: ReactNode;
  onClick: () => void;
}) {
  return (
    <button
      className="rounded-md border border-neutral-200 bg-white px-3 py-1 text-xs font-medium hover:bg-neutral-50"
      onClick={onClick}
      type="button"
    >
      {children}
    </button>
  );
}

function Drawer({
  children,
  onClose,
  open,
  title,
  widthClassName = "max-w-xl"
}: {
  children: ReactNode;
  onClose: () => void;
  open: boolean;
  title: string;
  widthClassName?: string;
}) {
  if (!open) {
    return null;
  }

  return (
    <div className="fixed inset-0 z-50 flex">
      <button
        aria-label="Close drawer"
        className="absolute inset-0 bg-black/30"
        onClick={onClose}
        type="button"
      />
      <div
        className={`relative ml-auto h-full w-full overflow-y-auto bg-white shadow-xl ${widthClassName}`}
      >
        <div className="flex items-center justify-between border-b p-4">
          <div className="text-sm font-semibold">{title}</div>
          <button
            className="text-sm text-neutral-500 hover:text-neutral-800"
            onClick={onClose}
            type="button"
          >
            Close
          </button>
        </div>
        <div className="p-4">{children}</div>
      </div>
    </div>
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

function createProviderErrorStatus({
  localConfig,
  message,
  modelProvider,
  providerConfig
}: {
  localConfig: LocalRuntimeConfig;
  message: string;
  modelProvider: PrivateAiModelProvider;
  providerConfig: PrivateAiDemoProps["providerConfig"];
}): PrivateAiProviderStatus {
  if (modelProvider === "local") {
    return {
      ok: false,
      provider: "local",
      baseURL: localConfig.baseURL || providerConfig.local.baseURL,
      model: localConfig.model || providerConfig.local.model,
      message,
      checkedAt: new Date().toISOString()
    };
  }

  return {
    ok: false,
    provider: "xai",
    model: providerConfig.xai.model,
    message,
    checkedAt: new Date().toISOString()
  };
}
