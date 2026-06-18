import "server-only";

import { createOpenAICompatible } from "@ai-sdk/openai-compatible";
import { createXai } from "@ai-sdk/xai";
import type { LanguageModel } from "ai";
import { z } from "zod";

import { createPrivateAiSourcePrompt } from "./retrieval";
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

export type LocalAiConfig = {
  baseURL: string;
  model: string;
  configured: true;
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
      parsed.data.LOCAL_AI_BASE_URL || DEFAULT_LOCAL_AI_BASE_URL
    ),
    model: parsed.data.LOCAL_AI_MODEL || DEFAULT_LOCAL_AI_MODEL,
    configured: true
  };
}

export function getLocalAiLanguageModel(
  config: LocalAiConfig = getLocalAiConfig()
): LanguageModel {
  const localProvider = createOpenAICompatible({
    name: "local-ai",
    baseURL: config.baseURL,
    apiKey: process.env.LOCAL_AI_API_KEY || DEFAULT_LOCAL_AI_API_KEY,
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
}): LanguageModel {
  if (input.provider === "local") {
    return getLocalAiLanguageModel();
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
  provider: PrivateAiModelProvider
): Promise<PrivateAiProviderStatus> {
  if (provider === "local") {
    return checkLocalAiStatus();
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

export async function checkLocalAiStatus(): Promise<LocalAiStatus> {
  const config = getLocalAiConfig();

  try {
    const response = await fetch(`${config.baseURL}/models`, {
      cache: "no-store",
      headers: {
        Authorization: `Bearer ${process.env.LOCAL_AI_API_KEY || DEFAULT_LOCAL_AI_API_KEY}`
      },
      signal: AbortSignal.timeout(2500)
    });

    if (!response.ok) {
      return {
        ...config,
        provider: "local",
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
      ...config,
      provider: "local",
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
      ...config,
      provider: "local",
      ok: false,
      message: isTimeout
        ? `Ollama did not respond at ${config.baseURL}. Start Ollama with "ollama serve".`
        : `Ollama is not reachable at ${config.baseURL}. Start Ollama with "ollama serve".`,
      checkedAt: new Date().toISOString()
    };
  }
}

export function createPrivateAiSystemPrompt(input: {
  role: PrivateAiRole;
  chunks: PrivateAiChunk[];
}): string {
  return `You are a private AI document assistant for a sensitive-company-documents demo.

The selected user role is: ${input.role}.

Access rules:
1. Answer only from the accessible source excerpts below.
2. Do not mention, infer, summarize, or invent restricted document details.
3. If the source excerpts do not contain the answer, say: "I cannot answer that from documents available to the ${input.role} role."
4. Keep the answer simple enough for a non-technical business client.
5. End with a "Sources" section that lists only source titles provided below.

Accessible source excerpts:
${createPrivateAiSourcePrompt(input.chunks)}
`;
}

function trimTrailingSlash(value: string): string {
  return value.replace(/\/+$/, "");
}
