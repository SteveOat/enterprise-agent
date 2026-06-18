"use client";

import Link from "next/link";
import { Check, Clipboard, FileText } from "lucide-react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { useState } from "react";

import {
  formatArtifactDate,
  getArtifactTypeLabel
} from "@/lib/artifacts";
import type { ArtifactType } from "@/lib/db/queries";
import type { Json } from "@/lib/db/schema";

export type ArtifactViewModel = {
  id: string;
  type: ArtifactType;
  title: string;
  contentMarkdown: string;
  contentJson: Json | null;
  createdAt: string;
  updatedAt: string;
};

export function ArtifactViewer({ artifact }: { artifact: ArtifactViewModel }) {
  return (
    <article className="mx-auto max-w-5xl">
      <header className="mb-6 rounded-lg border border-neutral-200 bg-white p-5 shadow-sm sm:p-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <div className="inline-flex items-center gap-2 rounded-md bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-800">
              <FileText aria-hidden="true" className="size-3.5" />
              {getArtifactTypeLabel(artifact.type)}
            </div>
            <h1 className="mt-4 text-3xl font-semibold">{artifact.title}</h1>
            <p className="mt-2 text-sm text-neutral-600">
              Created {formatArtifactDate(artifact.createdAt)}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link
              className="inline-flex items-center justify-center rounded-md border border-neutral-300 bg-white px-4 py-3 text-sm font-semibold text-neutral-900 transition hover:bg-neutral-50"
              href="/artifacts"
            >
              All artifacts
            </Link>
            <CopyButton text={artifact.contentMarkdown} />
          </div>
        </div>
      </header>

      <section className="rounded-lg border border-neutral-200 bg-white p-5 shadow-sm sm:p-8">
        <div className="prose max-w-none text-sm leading-7 text-neutral-800 [&_a]:font-semibold [&_a]:text-emerald-800 [&_blockquote]:border-l-4 [&_blockquote]:border-neutral-200 [&_blockquote]:pl-4 [&_code]:rounded [&_code]:bg-neutral-100 [&_code]:px-1 [&_h1]:mb-4 [&_h1]:text-3xl [&_h1]:font-semibold [&_h2]:mb-3 [&_h2]:mt-7 [&_h2]:text-2xl [&_h2]:font-semibold [&_h3]:mb-2 [&_h3]:mt-5 [&_h3]:text-lg [&_h3]:font-semibold [&_li]:my-1 [&_ol]:my-3 [&_ol]:list-decimal [&_ol]:pl-5 [&_p]:my-3 [&_pre]:overflow-x-auto [&_pre]:rounded-md [&_pre]:bg-neutral-950 [&_pre]:p-4 [&_pre]:text-neutral-50 [&_table]:my-4 [&_table]:w-full [&_table]:border-collapse [&_td]:border [&_td]:border-neutral-200 [&_td]:p-2 [&_th]:border [&_th]:border-neutral-200 [&_th]:bg-neutral-50 [&_th]:p-2 [&_ul]:my-3 [&_ul]:list-disc [&_ul]:pl-5">
          <ReactMarkdown remarkPlugins={[remarkGfm]}>
            {artifact.contentMarkdown}
          </ReactMarkdown>
        </div>
      </section>
    </article>
  );
}

function CopyButton({ text }: { text: string }) {
  const [copied, setCopied] = useState(false);

  async function copyToClipboard() {
    await navigator.clipboard.writeText(text);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  }

  return (
    <button
      className="inline-flex items-center justify-center gap-2 rounded-md bg-neutral-950 px-4 py-3 text-sm font-semibold text-white transition hover:bg-neutral-800"
      onClick={() => void copyToClipboard()}
      type="button"
    >
      {copied ? (
        <Check aria-hidden="true" className="size-4" />
      ) : (
        <Clipboard aria-hidden="true" className="size-4" />
      )}
      {copied ? "Copied" : "Copy"}
    </button>
  );
}
