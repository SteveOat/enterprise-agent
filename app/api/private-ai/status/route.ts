import { NextResponse } from "next/server";
import { z } from "zod";

import {
  checkPrivateAiProviderStatus,
  LocalAiRuntimeConfigSchema,
  PrivateAiProviderConfigurationError
} from "@/lib/private-ai/local-provider";
import { PrivateAiModelProviderSchema } from "@/lib/private-ai/types";

export const runtime = "nodejs";

const PrivateAiStatusRequestSchema = z.object({
  provider: PrivateAiModelProviderSchema.default("local"),
  localConfig: LocalAiRuntimeConfigSchema.optional()
});

export async function GET(request: Request) {
  const url = new URL(request.url);
  const parsedProvider = PrivateAiModelProviderSchema.safeParse(
    url.searchParams.get("provider") || "local"
  );

  if (!parsedProvider.success) {
    return NextResponse.json(
      { error: "Invalid private AI provider." },
      { status: 400 }
    );
  }

  try {
    const status = await checkPrivateAiProviderStatus(parsedProvider.data);

    return NextResponse.json(status);
  } catch (error) {
    if (error instanceof PrivateAiProviderConfigurationError) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }

    console.error("Private AI status failed", error);

    return NextResponse.json(
      { error: "Could not check local AI status." },
      { status: 500 }
    );
  }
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

  const parsedRequest = PrivateAiStatusRequestSchema.safeParse(body);

  if (!parsedRequest.success) {
    return NextResponse.json(
      { error: "Invalid private AI status request." },
      { status: 400 }
    );
  }

  try {
    const status = await checkPrivateAiProviderStatus(
      parsedRequest.data.provider,
      parsedRequest.data.localConfig
    );

    return NextResponse.json(status);
  } catch (error) {
    if (error instanceof PrivateAiProviderConfigurationError) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }

    console.error("Private AI status failed", error);

    return NextResponse.json(
      { error: "Could not check local AI status." },
      { status: 500 }
    );
  }
}
