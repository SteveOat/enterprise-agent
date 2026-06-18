import "server-only";

import {
  generateText,
  type OnFinishEvent,
  Output,
  streamText,
  type ModelMessage
} from "ai";
import type { z } from "zod";

import {
  AI_PROVIDER_TEST_PROMPT,
  BUSINESS_CONTEXT_BUILDER_PROMPT,
  BUSINESS_CONTEXT_IMPROVER_PROMPT,
  createBusinessSystemPrompt,
  WEEKLY_PLANNER_PROMPT
} from "./prompts";
import {
  BusinessContextSchema,
  OnboardingAnswersSchema,
  ProviderTextTestSchema,
  WeeklyPlanArtifactSchema,
  type BusinessContext,
  type OnboardingAnswers,
  type WeeklyPlanArtifact
} from "./schemas";
import {
  getAiLanguageModel,
  getAiProviderConfig,
  getAiProviderMetadata,
  type AiProviderTracking
} from "./provider";

type TextGenerationInput = AiProviderTracking & {
  prompt: string;
  system?: string;
  temperature?: number;
};

type StructuredGenerationInput<TSchema extends z.ZodType> =
  TextGenerationInput & {
    schema: TSchema;
  };

export async function generateTextWithProvider(input: TextGenerationInput) {
  const config = getAiProviderConfig();
  const result = await generateText({
    model: getAiLanguageModel(config),
    system: input.system,
    prompt: input.prompt,
    temperature: input.temperature ?? 0.3,
    providerOptions: getAiProviderMetadata(config, input)
  });

  return {
    text: result.text,
    finishReason: result.finishReason,
    usage: result.usage,
    model: config.model,
    provider: config.provider
  };
}

export async function generateStructuredWithProvider<
  TSchema extends z.ZodType
>(input: StructuredGenerationInput<TSchema>): Promise<z.infer<TSchema>> {
  const config = getAiProviderConfig();
  const { output } = await generateText({
    model: getAiLanguageModel(config),
    system: input.system,
    prompt: input.prompt,
    temperature: input.temperature ?? 0.2,
    output: Output.object({
      schema: input.schema
    }),
    providerOptions: getAiProviderMetadata(config, input)
  });

  return input.schema.parse(output);
}

export function streamBusinessChat(input: {
  context: BusinessContext | null | undefined;
  messages: ModelMessage[];
  userId?: string;
  onFinish?: (event: OnFinishEvent) => PromiseLike<void> | void;
}) {
  const config = getAiProviderConfig();

  return streamText({
    model: getAiLanguageModel(config),
    system: createBusinessSystemPrompt(input.context),
    messages: input.messages,
    temperature: 0.4,
    onFinish: input.onFinish,
    providerOptions: getAiProviderMetadata(config, {
      userId: input.userId,
      tags: ["feature:chat"]
    })
  });
}

export async function generateBusinessContextProfile(
  rawAnswers: OnboardingAnswers,
  tracking: AiProviderTracking = {}
): Promise<BusinessContext> {
  const answers = OnboardingAnswersSchema.parse(rawAnswers);

  return generateStructuredWithProvider({
    schema: BusinessContextSchema,
    system: BUSINESS_CONTEXT_BUILDER_PROMPT,
    prompt: `Onboarding answers:\n${JSON.stringify(answers, null, 2)}`,
    tags: ["feature:onboarding", ...(tracking.tags ?? [])],
    userId: tracking.userId
  });
}

export async function improveBusinessContextProfile(
  context: BusinessContext,
  tracking: AiProviderTracking = {}
): Promise<BusinessContext> {
  const currentContext = BusinessContextSchema.parse(context);

  return generateStructuredWithProvider({
    schema: BusinessContextSchema,
    system: BUSINESS_CONTEXT_IMPROVER_PROMPT,
    prompt: `Current Business Context:\n${JSON.stringify(currentContext, null, 2)}`,
    tags: ["feature:context-improve", ...(tracking.tags ?? [])],
    userId: tracking.userId
  });
}

export async function generateWeeklyPlan(input: {
  context: BusinessContext;
  weeklyGoal?: string;
  userId?: string;
}): Promise<WeeklyPlanArtifact> {
  return generateStructuredWithProvider({
    schema: WeeklyPlanArtifactSchema,
    system: WEEKLY_PLANNER_PROMPT,
    prompt: `Business Context:\n${JSON.stringify(input.context, null, 2)}

Optional user goal for the week:
${input.weeklyGoal?.trim() || "No additional weekly goal provided."}`,
    tags: ["feature:weekly-plan"],
    userId: input.userId
  });
}

export async function confirmAiProvider() {
  const result = await generateTextWithProvider({
    prompt: AI_PROVIDER_TEST_PROMPT,
    temperature: 0,
    tags: ["feature:provider-test"]
  });

  return ProviderTextTestSchema.parse({
    text: result.text
  });
}
