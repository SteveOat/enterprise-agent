import { NextResponse } from "next/server";

import { checkPrivateAiProviderStatus } from "@/lib/private-ai/local-provider";
import { PrivateAiModelProviderSchema } from "@/lib/private-ai/types";

export const runtime = "nodejs";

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
    console.error("Private AI status failed", error);

    return NextResponse.json(
      { error: "Could not check local AI status." },
      { status: 500 }
    );
  }
}
