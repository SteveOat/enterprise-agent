import { notFound } from "next/navigation";

import { AppShell } from "@/components/app-shell";
import { ArtifactViewer } from "@/components/artifacts/artifact-viewer";
import {
  ensureDevUserAndWorkspace,
  getArtifact
} from "@/lib/db/queries";

export const dynamic = "force-dynamic";

export default async function ArtifactDetailPage({
  params
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const { workspace } = await ensureDevUserAndWorkspace();
  const artifact = await getArtifact(id, workspace.id);

  if (!artifact) {
    notFound();
  }

  return (
    <AppShell>
      <ArtifactViewer
        artifact={{
          id: artifact.id,
          type: artifact.type,
          title: artifact.title,
          contentMarkdown: artifact.contentMarkdown,
          contentJson: artifact.contentJson ?? null,
          createdAt: artifact.createdAt.toISOString(),
          updatedAt: artifact.updatedAt.toISOString()
        }}
      />
    </AppShell>
  );
}
