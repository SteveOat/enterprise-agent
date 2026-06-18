import type { ArtifactType } from "@/lib/db/queries";

export const artifactTypeLabels = {
  weekly_plan: "Weekly plan",
  marketing_plan: "Marketing plan",
  sales_script: "Sales script",
  sop: "SOP",
  idea_analysis: "Idea analysis",
  business_context_report: "Business context report"
} satisfies Record<ArtifactType, string>;

export function getArtifactTypeLabel(type: ArtifactType): string {
  return artifactTypeLabels[type] ?? type;
}

export function formatArtifactDate(date: Date | string): string {
  return new Intl.DateTimeFormat("en", {
    month: "short",
    day: "numeric",
    year: "numeric"
  }).format(new Date(date));
}
