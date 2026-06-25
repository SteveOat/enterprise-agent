import "server-only";

import { createOpenAICompatible } from "@ai-sdk/openai-compatible";
import { createXai } from "@ai-sdk/xai";
import type { LanguageModel } from "ai";
import { z } from "zod";

import { createPrivateAiSourcePrompt } from "./retrieval";
import type { RoleAgentProfile } from "./role-agents";
import type {
  PrivateAiChunk,
  PrivateAiModelProvider,
  PrivateAiRole
} from "./types";

const DEFAULT_LOCAL_AI_BASE_URL = "http://127.0.0.1:11434/v1";
const DEFAULT_LOCAL_AI_MODEL = "qwen3:8b";
const DEFAULT_LOCAL_AI_API_KEY = "ollama";
const DEFAULT_PRIVATE_AI_XAI_MODEL = "grok-4";

const LocalAiEnvSchema = z.object({
  LOCAL_AI_BASE_URL: z.string().trim().url().optional(),
  LOCAL_AI_MODEL: z.string().trim().optional(),
  LOCAL_AI_API_KEY: z.string().trim().optional()
});

const PrivateAiXaiEnvSchema = z.object({
  XAI_API_KEY: z.string().trim().optional(),
  XAI_MODEL: z.string().trim().optional()
});

export const LocalAiRuntimeConfigSchema = z
  .object({
    baseURL: z.string().trim().min(1).optional(),
    model: z.string().trim().min(1).max(120).optional(),
    apiKey: z.string().trim().max(500).optional()
  })
  .strict();

export type LocalAiRuntimeConfig = z.infer<typeof LocalAiRuntimeConfigSchema>;

export type LocalAiConfig = {
  baseURL: string;
  model: string;
  configured: true;
};

type ResolvedLocalAiConfig = LocalAiConfig & {
  apiKey: string;
};

export type LocalAiStatus = LocalAiConfig & {
  provider: "local";
  ok: boolean;
  message: string;
  checkedAt: string;
};

export type PrivateAiXaiConfig = {
  provider: "xai";
  model: string;
  configured: boolean;
  apiKey?: string;
};

export type PrivateAiXaiStatus = {
  provider: "xai";
  ok: boolean;
  model: string;
  message: string;
  checkedAt: string;
};

export type PrivateAiProviderStatus = LocalAiStatus | PrivateAiXaiStatus;

export class PrivateAiProviderConfigurationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "PrivateAiProviderConfigurationError";
  }
}

export function getLocalAiConfig(
  env: NodeJS.ProcessEnv = process.env
): LocalAiConfig {
  const parsed = LocalAiEnvSchema.safeParse({
    LOCAL_AI_BASE_URL: env.LOCAL_AI_BASE_URL,
    LOCAL_AI_MODEL: env.LOCAL_AI_MODEL,
    LOCAL_AI_API_KEY: env.LOCAL_AI_API_KEY
  });

  if (!parsed.success) {
    throw new Error(
      parsed.error.issues.map((issue) => issue.message).join(" ") ||
        "Local AI environment is invalid."
    );
  }

  return {
    baseURL: trimTrailingSlash(
      normalizeLocalAiBaseUrl(
        parsed.data.LOCAL_AI_BASE_URL || DEFAULT_LOCAL_AI_BASE_URL
      )
    ),
    model: parsed.data.LOCAL_AI_MODEL || DEFAULT_LOCAL_AI_MODEL,
    configured: true
  };
}

export function getLocalAiLanguageModel(
  config: ResolvedLocalAiConfig = resolveLocalAiConfig()
): LanguageModel {
  const localProvider = createOpenAICompatible({
    name: "local-ai",
    baseURL: config.baseURL,
    apiKey: config.apiKey,
    includeUsage: true
  });

  return localProvider(config.model);
}

export function getPrivateAiXaiConfig(
  env: NodeJS.ProcessEnv = process.env
): PrivateAiXaiConfig {
  const parsed = PrivateAiXaiEnvSchema.safeParse({
    XAI_API_KEY: env.XAI_API_KEY,
    XAI_MODEL: env.XAI_MODEL
  });

  if (!parsed.success) {
    throw new PrivateAiProviderConfigurationError(
      parsed.error.issues.map((issue) => issue.message).join(" ") ||
        "xAI environment is invalid."
    );
  }

  return {
    provider: "xai",
    model: parsed.data.XAI_MODEL || DEFAULT_PRIVATE_AI_XAI_MODEL,
    configured: Boolean(parsed.data.XAI_API_KEY),
    apiKey: parsed.data.XAI_API_KEY
  };
}

export function getPrivateAiLanguageModel(input: {
  provider: PrivateAiModelProvider;
  localConfig?: LocalAiRuntimeConfig;
}): LanguageModel {
  if (input.provider === "local") {
    return getLocalAiLanguageModel(resolveLocalAiConfig(input.localConfig));
  }

  const config = getPrivateAiXaiConfig();

  if (!config.apiKey) {
    throw new PrivateAiProviderConfigurationError(
      "XAI_API_KEY is required when using Grok API for the private AI demo."
    );
  }

  return createXai({ apiKey: config.apiKey })(config.model);
}

export async function checkPrivateAiProviderStatus(
  provider: PrivateAiModelProvider,
  localConfig?: LocalAiRuntimeConfig
): Promise<PrivateAiProviderStatus> {
  if (provider === "local") {
    return checkLocalAiStatus(localConfig);
  }

  const config = getPrivateAiXaiConfig();

  return {
    provider: "xai",
    ok: config.configured,
    model: config.model,
    message: config.configured
      ? "Grok API is configured for live chat."
      : "XAI_API_KEY is missing. Add it to .env and restart the dev server.",
    checkedAt: new Date().toISOString()
  };
}

export async function checkLocalAiStatus(
  runtimeConfig?: LocalAiRuntimeConfig
): Promise<LocalAiStatus> {
  const config = resolveLocalAiConfig(runtimeConfig);

  try {
    const response = await fetch(`${config.baseURL}/models`, {
      cache: "no-store",
      headers: {
        Authorization: `Bearer ${config.apiKey}`
      },
      signal: AbortSignal.timeout(2500)
    });

    if (!response.ok) {
      return {
        provider: "local",
        baseURL: config.baseURL,
        model: config.model,
        configured: true,
        ok: false,
        message: `Local AI endpoint responded with HTTP ${response.status}.`,
        checkedAt: new Date().toISOString()
      };
    }

    const body = (await response.json()) as {
      data?: Array<{ id?: string }> | null;
      models?: Array<{ name?: string }> | null;
    };
    const availableModelIds = [
      ...(body.data?.map((model) => model.id).filter(Boolean) ?? []),
      ...(body.models?.map((model) => model.name).filter(Boolean) ?? [])
    ];
    const hasConfiguredModel = availableModelIds.includes(config.model);

    return {
      provider: "local",
      baseURL: config.baseURL,
      model: config.model,
      configured: true,
      ok: hasConfiguredModel,
      message:
        availableModelIds.length === 0
          ? `Local AI is reachable, but no models are installed. Run "ollama pull ${config.model}".`
          : hasConfiguredModel
            ? "Local AI is ready for live chat."
            : `Local AI is reachable, but ${config.model} was not listed. Run "ollama pull ${config.model}".`,
      checkedAt: new Date().toISOString()
    };
  } catch (error) {
    const isTimeout =
      error instanceof Error &&
      (error.name === "TimeoutError" || error.name === "AbortError");

    return {
      provider: "local",
      baseURL: config.baseURL,
      model: config.model,
      configured: true,
      ok: false,
      message: isTimeout
        ? `Ollama did not respond at ${config.baseURL}. Start Ollama with "ollama serve".`
        : `Ollama is not reachable at ${config.baseURL}. Start Ollama with "ollama serve".`,
      checkedAt: new Date().toISOString()
    };
  }
}

export function validateLocalAiRuntimeConfig(
  runtimeConfig?: LocalAiRuntimeConfig
): void {
  if (runtimeConfig?.baseURL) {
    normalizeLocalAiBaseUrl(runtimeConfig.baseURL);
  }
}

function resolveLocalAiConfig(
  runtimeConfig?: LocalAiRuntimeConfig,
  env: NodeJS.ProcessEnv = process.env
): ResolvedLocalAiConfig {
  const envConfig = getLocalAiConfig(env);

  if (!runtimeConfig) {
    return {
      ...envConfig,
      apiKey: env.LOCAL_AI_API_KEY || DEFAULT_LOCAL_AI_API_KEY
    };
  }

  const parsed = LocalAiRuntimeConfigSchema.safeParse(runtimeConfig);

  if (!parsed.success) {
    throw new PrivateAiProviderConfigurationError(
      parsed.error.issues.map((issue) => issue.message).join(" ") ||
        "Local AI runtime configuration is invalid."
    );
  }

  return {
    baseURL: normalizeLocalAiBaseUrl(parsed.data.baseURL || envConfig.baseURL),
    model: parsed.data.model || envConfig.model,
    configured: true,
    apiKey:
      parsed.data.apiKey || env.LOCAL_AI_API_KEY || DEFAULT_LOCAL_AI_API_KEY
  };
}

export function createPrivateAiSystemPrompt(input: {
  role: PrivateAiRole;
  agentProfile: RoleAgentProfile;
  chunks: PrivateAiChunk[];
  policyDenied?: boolean;
}): string {
  return `You are a private AI document assistant for a sensitive-company-documents demo.

The selected user role is: ${input.role}.
The selected role agent is: ${input.agentProfile.name}.
Agent mission: ${input.agentProfile.mission}
Agent personality: ${input.agentProfile.personality}
Agent answer style: ${input.agentProfile.answerStyle}
Policy gate result: ${input.policyDenied ? "denied" : "allowed"}.

Access rules:
1. For greetings, thanks, questions about who you are, or questions about how to use the demo, answer briefly as ${input.agentProfile.name} without citations.
2. For company, customer, finance, operations, policy, or document questions, answer only from the accessible source excerpts below.
3. Do not use the greeting/help exception to answer factual business questions that need document support.
4. Do not mention, infer, summarize, or invent restricted document details.
5. If the source excerpts do not contain the answer, say: "I cannot answer that from documents available to the ${input.role} role."
6. Keep the answer simple enough for a non-technical business client.
7. End document-grounded answers with a "Sources" section that lists only source titles provided below.
8. If the policy gate result is denied, refuse using the exact sentence in rule 5 and do not add source titles.
9. Preserve the ${input.agentProfile.name} tone, but never let persona override access rules.

Accessible source excerpts:
${createPrivateAiSourcePrompt(input.chunks)}
`;
}

function trimTrailingSlash(value: string): string {
  return value.replace(/\/+$/, "");
}

function normalizeLocalAiBaseUrl(value: string): string {
  let url: URL;

  try {
    url = new URL(value);
  } catch {
    throw new PrivateAiProviderConfigurationError(
      "Local AI base URL must be a valid http or https URL."
    );
  }

  if (url.protocol !== "http:" && url.protocol !== "https:") {
    throw new PrivateAiProviderConfigurationError(
      "Local AI base URL must use http or https."
    );
  }

  if (url.username || url.password) {
    throw new PrivateAiProviderConfigurationError(
      "Local AI base URL must not include credentials."
    );
  }

  if (url.search || url.hash) {
    throw new PrivateAiProviderConfigurationError(
      "Local AI base URL must not include query strings or fragments."
    );
  }

  if (isBlockedLocalAiHost(url.hostname)) {
    throw new PrivateAiProviderConfigurationError(
      "Local AI base URL points to a blocked metadata or link-local host."
    );
  }

  const normalizedPath = url.pathname.replace(/\/+$/, "");

  if (!normalizedPath) {
    url.pathname = "/v1";
  } else if (normalizedPath === "/v1") {
    url.pathname = "/v1";
  } else {
    throw new PrivateAiProviderConfigurationError(
      "Local AI base URL must point to the server root or /v1."
    );
  }

  return trimTrailingSlash(url.toString());
}

function isBlockedLocalAiHost(hostname: string): boolean {
  const host = hostname.toLowerCase().replace(/^\[|\]$/g, "");

  return (
    host === "0.0.0.0" ||
    host === "::" ||
    host === "169.254.169.254" ||
    host.startsWith("169.254.") ||
    host.startsWith("fe80:") ||
    host === "metadata.google.internal" ||
    host === "metadata" ||
    host === "instance-data" ||
    host === "100.100.100.200" ||
    host === "fd00:ec2::254"
  );
}
