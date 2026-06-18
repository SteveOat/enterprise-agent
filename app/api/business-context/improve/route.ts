import { NextResponse } from "next/server";

import { improveBusinessContextProfile } from "@/lib/ai/generate";
import { BusinessContextSchema } from "@/lib/ai/schemas";
import { getDevContext } from "@/lib/demo-user";

export const runtime = "nodejs";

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

  const parsedContext = BusinessContextSchema.safeParse(body);

  if (!parsedContext.success) {
    return NextResponse.json(
      {
        error: "Please check the business context fields before improving it.",
        fieldErrors: parsedContext.error.flatten().fieldErrors
      },
      { status: 400 }
    );
  }

  try {
    const { userId } = getDevContext();
    const improvedContext = await improveBusinessContextProfile(
      parsedContext.data,
      { userId }
    );

    return NextResponse.json({ businessContext: improvedContext });
  } catch (error) {
    console.error("Business context improvement failed", error);

    return NextResponse.json(
      {
        error:
          "We could not improve the context right now. Please try again in a moment."
      },
      { status: 500 }
    );
  }
}
