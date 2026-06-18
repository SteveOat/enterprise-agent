import "server-only";

import { get } from "@vercel/blob";
import mammoth from "mammoth";
import { PDFParse } from "pdf-parse";

export async function extractTextFromFile(fileUrl: string, fileType: string): Promise<string> {
  const buffer = await readPrivateBlob(fileUrl);

  switch (fileType) {
    case "application/pdf":
      return extractFromPdf(buffer);
    case "application/vnd.openxmlformats-officedocument.wordprocessingml.document":
      return extractFromDocx(buffer);
    case "text/plain":
    case "text/csv":
      return extractFromText(buffer);
    default:
      throw new Error(`Unsupported file type: ${fileType}`);
  }
}

async function readPrivateBlob(fileUrl: string): Promise<Buffer> {
  const blob = await get(fileUrl, {
    access: "private",
    useCache: false
  });

  if (!blob || blob.statusCode !== 200 || !blob.stream) {
    throw new Error("Document file could not be read from storage.");
  }

  const arrayBuffer = await new Response(blob.stream).arrayBuffer();

  return Buffer.from(arrayBuffer);
}

async function extractFromPdf(buffer: Buffer): Promise<string> {
  const parser = new PDFParse({ data: buffer });

  try {
    const data = await parser.getText();

    return data.text;
  } finally {
    await parser.destroy();
  }
}

async function extractFromDocx(buffer: Buffer): Promise<string> {
  const result = await mammoth.extractRawText({ buffer });

  return result.value;
}

function extractFromText(buffer: Buffer): string {
  return new TextDecoder("utf-8").decode(buffer);
}
