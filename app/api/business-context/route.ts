import { NextResponse } from "next/server";

import {
  BusinessContextSchema,
  type BusinessContext
} from "@/lib/ai/schemas";
import {
  ensureDevUserAndWorkspace,
  getCurrentBusinessContext,
  saveBusinessContext,
  updateBusinessContextProfile
} from "@/lib/db/queries";
import type { JsonRecord } from "@/lib/db/schema";

export const runtime = "nodejs";

function toJsonRecord(value: BusinessContext): JsonRecord {
  return JSON.parse(JSON.stringify(value)) as JsonRecord;
}

export async function GET() {
  const { workspace } = await ensureDevUserAndWorkspace();
  const savedContext = await getCurrentBusinessContext(workspace.id);

  if (!savedContext) {
    return NextResponse.json({ businessContext: null });
  }

  const parsedProfile = BusinessContextSchema.safeParse(savedContext.profileJson);

  if (!parsedProfile.success) {
    return NextResponse.json(
      { error: "Saved business context is invalid." },
      { status: 500 }
    );
  }

  return NextResponse.json({
    businessContext: {
      id: savedContext.id,
      workspaceId: savedContext.workspaceId,
      version: savedContext.version,
      summary: savedContext.summary,
      profile: parsedProfile.data
    }
  });
}

export async function PUT(request: Request) {
  let body: unknown;

  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Invalid request body." },
      { status: 400 }
    );
  }

  const parsedContext = BusinessContextSchema.safeParse(body);

  if (!parsedContext.success) {
    return NextResponse.json(
      {
        error: "Please check the business context fields.",
        fieldErrors: parsedContext.error.flatten().fieldErrors
      },
      { status: 400 }
    );
  }

  try {
    const { workspace } = await ensureDevUserAndWorkspace({
      workspaceName: parsedContext.data.businessName || undefined
    });
    const current = await getCurrentBusinessContext(workspace.id);
    const profileJson = toJsonRecord(parsedContext.data);

    const savedContext = current
      ? await updateBusinessContextProfile({
          id: current.id,
          profileJson,
          summary: parsedContext.data.summary
        })
      : await saveBusinessContext({
          workspaceId: workspace.id,
          rawAnswersJson: {},
          profileJson,
          summary: parsedContext.data.summary
        });

    return NextResponse.json({
      businessContext: {
        id: savedContext.id,
        workspaceId: savedContext.workspaceId,
        version: savedContext.version,
        summary: savedContext.summary,
        profile: parsedContext.data
      }
    });
  } catch (error) {
    console.error("Business context update failed", error);

    return NextResponse.json(
      { error: "We could not save your business context. Please try again." },
      { status: 500 }
    );
  }
}
