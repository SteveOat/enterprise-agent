import Link from "next/link";

import { AppShell } from "@/components/app-shell";
import { ArtifactCard } from "@/components/artifacts/artifact-card";
import {
  ensureDevUserAndWorkspace,
  listArtifacts
} from "@/lib/db/queries";

export const dynamic = "force-dynamic";

export default async function ArtifactsPage() {
  const { workspace } = await ensureDevUserAndWorkspace();
  const artifacts = await listArtifacts({ workspaceId: workspace.id });

  return (
    <AppShell>
      <div className="mx-auto max-w-7xl">
        <header className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-sm font-semibold uppercase tracking-[0.18em] text-emerald-700">
              Artifacts
            </p>
            <h1 className="mt-3 text-3xl font-semibold">Generated work</h1>
            <p className="mt-2 max-w-2xl text-sm leading-6 text-neutral-600">
              Saved plans, scripts, SOPs, reports, and future generator outputs.
            </p>
          </div>
          <Link
            className="inline-flex items-center justify-center rounded-md bg-neutral-950 px-4 py-3 text-sm font-semibold text-white transition hover:bg-neutral-800"
            href="/dashboard"
          >
            Generate from Dashboard
          </Link>
        </header>

        {artifacts.length ? (
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {artifacts.map((artifact) => (
              <ArtifactCard artifact={artifact} key={artifact.id} />
            ))}
          </div>
        ) : (
          <section className="rounded-lg border border-neutral-200 bg-white p-8 shadow-sm">
            <h2 className="text-2xl font-semibold">No artifacts yet</h2>
            <p className="mt-3 max-w-2xl text-neutral-700">
              Generate a weekly action plan from the dashboard. The finished
              plan will be saved here automatically.
            </p>
            <Link
              className="mt-6 inline-flex rounded-md bg-neutral-950 px-5 py-3 text-sm font-semibold text-white transition hover:bg-neutral-800"
              href="/dashboard"
            >
              Open Dashboard
            </Link>
          </section>
        )}
      </div>
    </AppShell>
  );
}
