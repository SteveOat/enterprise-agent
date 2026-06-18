import { NextResponse } from "next/server";

import {
  createDocument,
  ensureDevUserAndWorkspace,
  updateDocumentStatus
} from "@/lib/db/queries";
import type { Document } from "@/lib/db/schema";
import { extractTextFromFile } from "@/lib/documents/extract";
import {
  getDocumentFileType,
  uploadFileToBlob,
  validateFile
} from "@/lib/documents/storage";
import { summarizeDocument } from "@/lib/documents/summarize";

export const runtime = "nodejs";
export const maxDuration = 60;

export async function POST(request: Request) {
  let document: Document | null = null;
  let workspaceId: string | null = null;

  try {
    const { workspace } = await ensureDevUserAndWorkspace();
    workspaceId = workspace.id;

    const formData = await request.formData();
    const file = formData.get("file") as File | null;

    if (!file) {
      return NextResponse.json(
        { error: "No file provided." },
        { status: 400 }
      );
    }

    validateFile(file);
    const fileType = getDocumentFileType(file);

    const { url } = await uploadFileToBlob(file, workspace.id);

    document = await createDocument({
      workspaceId: workspace.id,
      fileName: file.name,
      fileType,
      fileSize: file.size,
      fileUrl: url
    });

    const extractedText = await extractTextFromFile(url, fileType);
    const summary = await summarizeDocument(extractedText);
    const updatedDocument = await updateDocumentStatus({
      id: document.id,
      workspaceId: workspace.id,
      status: "ready",
      extractedText,
      summary,
      error: ""
    });

    return NextResponse.json({
      document: serializeDocument(updatedDocument ?? document)
    });
  } catch (error) {
    console.error("Document upload failed", error);

    if (error instanceof Error && error.name === "DocumentUploadError") {
      return NextResponse.json(
        { error: error.message },
        { status: 400 }
      );
    }

    if (document && workspaceId) {
      try {
        await updateDocumentStatus({
          id: document.id,
          workspaceId,
          status: "failed",
          error:
            error instanceof Error
              ? error.message
              : "Unknown document processing error."
        });
      } catch (updateError) {
        console.error("Failed to mark document upload failed", updateError);
      }
    }

    return NextResponse.json(
      { error: "Failed to upload document. Please try again." },
      { status: 500 }
    );
  }
}

function serializeDocument(document: Document) {
  return {
    id: document.id,
    fileName: document.fileName,
    fileType: document.fileType,
    fileSize: document.fileSize,
    status: document.status,
    summary: document.summary,
    createdAt: document.createdAt.toISOString()
  };
}
