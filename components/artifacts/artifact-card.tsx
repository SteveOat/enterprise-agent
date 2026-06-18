import Link from "next/link";
import { FileText } from "lucide-react";

import {
  formatArtifactDate,
  getArtifactTypeLabel
} from "@/lib/artifacts";
import type { Artifact } from "@/lib/db/schema";

export function ArtifactCard({ artifact }: { artifact: Artifact }) {
  return (
    <Link
      className="group block rounded-lg border border-neutral-200 bg-white p-5 shadow-sm transition hover:border-neutral-300 hover:shadow-md"
      href={`/artifacts/${artifact.id}`}
    >
      <div className="flex items-start justify-between gap-4">
        <div className="inline-flex items-center gap-2 rounded-md bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-800">
          <FileText aria-hidden="true" className="size-3.5" />
          {getArtifactTypeLabel(artifact.type)}
        </div>
        <time className="text-xs font-medium text-neutral-500">
          {formatArtifactDate(artifact.createdAt)}
        </time>
      </div>
      <h2 className="mt-4 text-lg font-semibold text-neutral-950 transition group-hover:text-emerald-800">
        {artifact.title}
      </h2>
      <p className="mt-3 line-clamp-3 text-sm leading-6 text-neutral-600">
        {artifact.contentMarkdown.replace(/[#*_`>-]/g, "").trim()}
      </p>
    </Link>
  );
}
