import { NextResponse } from "next/server";

import { ensureDevUserAndWorkspace, listDocuments } from "@/lib/db/queries";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  try {
    const { workspace } = await ensureDevUserAndWorkspace();
    const { searchParams } = new URL(request.url);
    const status = searchParams.get("status") as "processing" | "ready" | "failed" | null;

    const documents = await listDocuments({
      workspaceId: workspace.id,
      status: status ?? undefined
    });

    return NextResponse.json({
      documents: documents.map((doc) => ({
        id: doc.id,
        fileName: doc.fileName,
        fileType: doc.fileType,
        fileSize: doc.fileSize,
        status: doc.status,
        summary: doc.summary,
        createdAt: doc.createdAt.toISOString(),
        updatedAt: doc.updatedAt.toISOString()
      }))
    });
  } catch (error) {
    console.error("List documents failed", error);

    return NextResponse.json(
      { error: "Failed to list documents." },
      { status: 500 }
    );
  }
}
