import "server-only";

import { put, del, list, type ListBlobResult } from "@vercel/blob";
import { z } from "zod";

const MIME_TYPE_BY_EXTENSION = {
  csv: "text/csv",
  docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  pdf: "application/pdf",
  txt: "text/plain"
} as const;

const UploadConfigSchema = z.object({
  BLOB_READ_WRITE_TOKEN: z.string().trim().optional(),
  MAX_FILE_SIZE_MB: z.coerce.number().default(10),
  ALLOWED_FILE_TYPES: z.string().default("pdf,txt,csv,docx")
});

export class DocumentUploadError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "DocumentUploadError";
  }
}

export function validateFile(file: File) {
  const config = UploadConfigSchema.safeParse(process.env);

  if (!config.success) {
    throw new DocumentUploadError("Document upload configuration is invalid.");
  }

  const maxSize = (config.data.MAX_FILE_SIZE_MB ?? 10) * 1024 * 1024;

  if (file.size > maxSize) {
    throw new DocumentUploadError(`File too large. Maximum size is ${config.data.MAX_FILE_SIZE_MB}MB.`);
  }

  const allowedTypes = config.data.ALLOWED_FILE_TYPES.split(",").map((t) => t.trim());
  const extension = getFileExtension(file.name);

  if (!extension || !allowedTypes.includes(extension)) {
    throw new DocumentUploadError(`File type not allowed. Allowed types: ${allowedTypes.join(", ")}`);
  }

  if (!config.data.BLOB_READ_WRITE_TOKEN) {
    throw new DocumentUploadError("Document storage is not configured.");
  }

  return true;
}

export function getDocumentFileType(file: File): string {
  const extension = getFileExtension(file.name);

  if (!extension || !(extension in MIME_TYPE_BY_EXTENSION)) {
    throw new DocumentUploadError("File type not supported.");
  }

  return MIME_TYPE_BY_EXTENSION[extension as keyof typeof MIME_TYPE_BY_EXTENSION];
}

export async function uploadFileToBlob(file: File, workspaceId: string): Promise<{ url: string; pathname: string }> {
  const blob = await put(`documents/${workspaceId}/${Date.now()}-${file.name}`, file, {
    access: "private",
    addRandomSuffix: true,
    contentType: getDocumentFileType(file)
  });

  return {
    url: blob.url,
    pathname: blob.pathname
  };
}

export async function deleteFileFromBlob(url: string): Promise<void> {
  await del(url);
}

export async function listWorkspaceBlobs(workspaceId: string): Promise<ListBlobResult> {
  return list({ prefix: `documents/${workspaceId}/` });
}

function getFileExtension(fileName: string): string | undefined {
  return fileName.split(".").pop()?.toLowerCase();
}
