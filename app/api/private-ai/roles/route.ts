import { NextResponse } from "next/server";

import { runOpenManusPrivateAi } from "@/lib/openmanus-private-ai";

export const runtime = "nodejs";

export async function GET() {
  try {
    const result = await runOpenManusPrivateAi("roles");

    return NextResponse.json(result);
  } catch (error) {
    console.error("Private AI roles failed", error);

    return NextResponse.json(
      { error: "Could not load private AI roles." },
      { status: 500 }
    );
  }
}
