import { NextResponse } from "next/server";

import { runOpenManusPrivateAi } from "@/lib/openmanus-private-ai";

export const runtime = "nodejs";

export async function GET() {
  try {
    const result = await runOpenManusPrivateAi("verify");

    return NextResponse.json(result);
  } catch (error) {
    console.error("Private AI verification failed", error);

    return NextResponse.json(
      { error: "Private AI verification failed." },
      { status: 500 }
    );
  }
}
