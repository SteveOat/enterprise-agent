import { NextResponse } from "next/server";
import { ZodError, z } from "zod";

import { generateWeeklyPlan } from "@/lib/ai/generate";
import {
  BusinessContextSchema,
  WeeklyPlanArtifactSchema,
  type BusinessContext
} from "@/lib/ai/schemas";
import { getDevContext } from "@/lib/demo-user";
import {
  completeAgentRun,
  createAgentRun,
  createArtifact,
  ensureDevUserAndWorkspace,
  failAgentRun,
  getCurrentBusinessContext
} from "@/lib/db/queries";
import type { AgentRun, Artifact, Json } from "@/lib/db/schema";

export const runtime = "nodejs";
export const maxDuration = 60;

const WeeklyPlanRequestSchema = z
  .object({
    weeklyGoal: z
      .string()
      .trim()
      .max(1000, "Weekly goal must be 1,000 characters or less.")
      .optional()
      .transform((value) => value || undefined)
  })
  .strict();

export async function POST(request: Request) {
  let body: unknown;

  try {
    body = await request.json();
  } catch {
    body = {};
  }

  const parsedRequest = WeeklyPlanRequestSchema.safeParse(body);

  if (!parsedRequest.success) {
    return NextResponse.json(
      {
        error: "Please check the weekly plan request.",
        fieldErrors: parsedRequest.error.flatten().fieldErrors
      },
      { status: 400 }
    );
  }

  let agentRun: AgentRun | null = null;

  try {
    const { userId } = getDevContext();
    const { workspace } = await ensureDevUserAndWorkspace();
    const savedContext = await getCurrentBusinessContext(workspace.id);
    const parsedContext = savedContext
      ? BusinessContextSchema.safeParse(savedContext.profileJson)
      : null;

    if (!parsedContext?.success || !savedContext) {
      return NextResponse.json(
        { error: "Business context is required before generating a plan." },
        { status: 409 }
      );
    }

    const weeklyGoal = parsedRequest.data.weeklyGoal;

    agentRun = await createAgentRun({
      workspaceId: workspace.id,
      type: "weekly_plan",
      inputJson: toJson({
        weeklyGoal: weeklyGoal ?? null,
        businessContextId: savedContext.id,
        businessContextVersion: savedContext.version
      })
    });

    const generatedPlan = await generateWeeklyPlan({
      context: parsedContext.data,
      weeklyGoal,
      userId
    });
    const weeklyPlan = WeeklyPlanArtifactSchema.parse(generatedPlan);

    const artifact = await createArtifact({
      workspaceId: workspace.id,
      type: "weekly_plan",
      title: createWeeklyPlanTitle(parsedContext.data, weeklyGoal),
      contentMarkdown: weeklyPlan.markdown,
      contentJson: toJson({
        ...weeklyPlan,
        weeklyGoal: weeklyGoal ?? null
      })
    });

    await completeAgentRun({
      id: agentRun.id,
      outputJson: toJson({
        artifactId: artifact.id,
        weeklyPlan
      })
    });

    return NextResponse.json({
      artifact: serializeArtifact(artifact),
      weeklyPlan
    });
  } catch (error) {
    if (error instanceof ZodError) {
      console.error("Generated weekly plan failed validation", error);
    } else {
      console.error("Weekly plan generation failed", error);
    }

    if (agentRun) {
      try {
        await failAgentRun({
          id: agentRun.id,
          error:
            error instanceof Error
              ? error.message
              : "Unknown weekly plan generation error."
        });
      } catch (agentRunError) {
        console.error("Failed to mark weekly plan agent run failed", agentRunError);
      }
    }

    return NextResponse.json(
      { error: "We could not generate the weekly plan. Please try again." },
      { status: 500 }
    );
  }
}

function createWeeklyPlanTitle(
  context: BusinessContext,
  weeklyGoal: string | undefined
): string {
  const dateLabel = new Date().toISOString().slice(0, 10);
  const businessName = context.businessName?.trim() || "Business";

  if (weeklyGoal) {
    const goalLabel = weeklyGoal.replace(/\s+/g, " ").slice(0, 64);

    return `Weekly action plan - ${goalLabel} - ${dateLabel}`;
  }

  return `Weekly action plan - ${businessName} - ${dateLabel}`;
}

function serializeArtifact(artifact: Artifact) {
  return {
    id: artifact.id,
    type: artifact.type,
    title: artifact.title,
    createdAt: artifact.createdAt.toISOString(),
    updatedAt: artifact.updatedAt.toISOString()
  };
}

function toJson(value: unknown): Json {
  return JSON.parse(JSON.stringify(value)) as Json;
}
