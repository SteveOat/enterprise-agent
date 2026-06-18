import "server-only";

import { createXai } from "@ai-sdk/xai";
import type { LanguageModel, ProviderMetadata } from "ai";
import { z } from "zod";

export const DEFAULT_AI_PROVIDER = "xai";
export const DEFAULT_GATEWAY_MODEL = "google/gemini-3-pro";
export const DEFAULT_XAI_MODEL = "grok-4";

const AiProviderEnvSchema = z.object({
  AI_PROVIDER: z.enum(["gateway", "xai"]).default(DEFAULT_AI_PROVIDER),
  AI_GATEWAY_API_KEY: z.string().trim().optional(),
  AI_MODEL: z
    .string()
    .trim()
    .optional(),
  XAI_API_KEY: z.string().trim().optional(),
  XAI_MODEL: z.string().trim().optional()
});

export class AiProviderConfigurationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "AiProviderConfigurationError";
  }
}

export type AiProviderName = "gateway" | "xai";

export type AiProviderConfig =
  | {
      provider: "gateway";
      model: string;
      apiKey: string;
    }
  | {
      provider: "xai";
      model: string;
      apiKey: string;
    };

export type AiProviderTracking = {
  userId?: string;
  tags?: string[];
};

export function getAiProviderConfig(
  env: NodeJS.ProcessEnv = process.env
): AiProviderConfig {
  const parsed = AiProviderEnvSchema.safeParse({
    AI_PROVIDER: env.AI_PROVIDER || DEFAULT_AI_PROVIDER,
    AI_GATEWAY_API_KEY: env.AI_GATEWAY_API_KEY,
    AI_MODEL: env.AI_MODEL,
    XAI_API_KEY: env.XAI_API_KEY,
    XAI_MODEL: env.XAI_MODEL
  });

  if (!parsed.success) {
    const message = parsed.error.issues
      .map((issue) => issue.message)
      .join(" ");

    throw new AiProviderConfigurationError(
      message || "AI provider environment is not configured."
    );
  }

  if (parsed.data.AI_PROVIDER === "gateway") {
    const model = parsed.data.AI_MODEL || DEFAULT_GATEWAY_MODEL;

    if (!parsed.data.AI_GATEWAY_API_KEY) {
      throw new AiProviderConfigurationError(
        "AI_GATEWAY_API_KEY is required when AI_PROVIDER=gateway."
      );
    }

    if (!model.includes("/")) {
      throw new AiProviderConfigurationError(
        "AI_MODEL must use the AI Gateway provider/model format when AI_PROVIDER=gateway."
      );
    }

    return {
      provider: "gateway",
      model,
      apiKey: parsed.data.AI_GATEWAY_API_KEY
    };
  }

  if (!parsed.data.XAI_API_KEY) {
    throw new AiProviderConfigurationError(
      "XAI_API_KEY is required when AI_PROVIDER=xai."
    );
  }

  return {
    provider: "xai",
    model: parsed.data.XAI_MODEL || DEFAULT_XAI_MODEL,
    apiKey: parsed.data.XAI_API_KEY
  };
}

export function getAiLanguageModel(
  config: AiProviderConfig = getAiProviderConfig()
): LanguageModel {
  if (config.provider === "xai") {
    return createXai({ apiKey: config.apiKey })(config.model);
  }

  return config.model;
}

export function getAiProviderMetadata(
  config: AiProviderConfig,
  tracking: AiProviderTracking
): ProviderMetadata | undefined {
  if (config.provider !== "gateway") {
    return undefined;
  }

  const gateway: Record<string, string | string[]> = {};

  if (tracking.userId) {
    gateway.user = tracking.userId;
  }

  if (tracking.tags?.length) {
    gateway.tags = tracking.tags;
  }

  if (Object.keys(gateway).length === 0) {
    return undefined;
  }

  return { gateway };
}

export function getPublicAiProviderStatus(): {
  configured: boolean;
  provider: AiProviderName;
  model: string;
} {
  const provider = process.env.AI_PROVIDER === "gateway" ? "gateway" : "xai";
  const model =
    provider === "gateway"
      ? process.env.AI_MODEL?.trim() || DEFAULT_GATEWAY_MODEL
      : process.env.XAI_MODEL?.trim() || DEFAULT_XAI_MODEL;

  return {
    configured:
      provider === "gateway"
        ? Boolean(process.env.AI_GATEWAY_API_KEY?.trim())
        : Boolean(process.env.XAI_API_KEY?.trim()),
    provider,
    model
  };
}
