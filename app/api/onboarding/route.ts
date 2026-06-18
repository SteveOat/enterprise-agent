import { NextResponse } from "next/server";
import { ZodError } from "zod";

import { generateBusinessContextProfile } from "@/lib/ai/generate";
import {
  BusinessContextSchema,
  OnboardingAnswersSchema,
  type BusinessContext,
  type OnboardingAnswers
} from "@/lib/ai/schemas";
import { getDevContext } from "@/lib/demo-user";
import {
  ensureDevUserAndWorkspace,
  saveBusinessContext
} from "@/lib/db/queries";
import type { JsonRecord } from "@/lib/db/schema";

export const runtime = "nodejs";

function toJsonRecord(value: OnboardingAnswers | BusinessContext): JsonRecord {
  return JSON.parse(JSON.stringify(value)) as JsonRecord;
}

export async function POST(request: Request) {
  let body: unknown;

  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Invalid request body." },
      { status: 400 }
    );
  }

  const parsedAnswers = OnboardingAnswersSchema.safeParse(body);

  if (!parsedAnswers.success) {
    return NextResponse.json(
      {
        error: "Please check the onboarding form.",
        fieldErrors: parsedAnswers.error.flatten().fieldErrors
      },
      { status: 400 }
    );
  }

  try {
    const { userId } = getDevContext();
    const { workspace } = await ensureDevUserAndWorkspace({
      workspaceName: parsedAnswers.data.businessName
    });

    const generatedProfile = await generateBusinessContextProfile(
      parsedAnswers.data,
      { userId }
    );
    const businessContext = BusinessContextSchema.parse(generatedProfile);

    const savedContext = await saveBusinessContext({
      workspaceId: workspace.id,
      rawAnswersJson: toJsonRecord(parsedAnswers.data),
      profileJson: toJsonRecord(businessContext),
      summary: businessContext.summary
    });

    return NextResponse.json({
      businessContext: {
        id: savedContext.id,
        workspaceId: workspace.id,
        version: savedContext.version,
        summary: savedContext.summary,
        profile: businessContext
      }
    });
  } catch (error) {
    if (error instanceof ZodError) {
      console.error("Generated business context failed validation", error);
    } else {
      console.error("Onboarding failed", error);
    }

    return NextResponse.json(
      {
        error:
          "We could not create your business context. Please try again in a moment."
      },
      { status: 500 }
    );
  }
}
