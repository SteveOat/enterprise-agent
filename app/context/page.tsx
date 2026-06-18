import Link from "next/link";

import { AppShell } from "@/components/app-shell";
import { ContextForm } from "@/components/context/context-form";
import { BusinessContextSchema } from "@/lib/ai/schemas";
import {
  ensureDevUserAndWorkspace,
  getCurrentBusinessContext
} from "@/lib/db/queries";

export const dynamic = "force-dynamic";

export default async function ContextPage() {
  const { workspace } = await ensureDevUserAndWorkspace();
  const savedContext = await getCurrentBusinessContext(workspace.id);
  const parsedProfile = savedContext
    ? BusinessContextSchema.safeParse(savedContext.profileJson)
    : null;
  const profile = parsedProfile?.success ? parsedProfile.data : null;

  return (
    <AppShell>
      <div className="mx-auto max-w-7xl">
        <header className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-sm font-semibold uppercase tracking-[0.18em] text-emerald-700">
              Business Context
            </p>
            <h1 className="mt-3 text-3xl font-semibold">Context editor</h1>
            <p className="mt-2 max-w-2xl text-sm leading-6 text-neutral-600">
              Edit the business memory that will be injected into future AI
              advice and planning.
            </p>
          </div>
          <Link
            className="rounded-md border border-neutral-300 bg-white px-4 py-3 text-sm font-semibold text-neutral-900 transition hover:border-neutral-400"
            href="/dashboard"
          >
            Back to Dashboard
          </Link>
        </header>

        {profile ? (
          <ContextForm initialContext={profile} />
        ) : (
          <section className="rounded-lg border border-neutral-200 bg-white p-8 shadow-sm">
            <h2 className="text-2xl font-semibold">No saved context yet</h2>
            <p className="mt-3 max-w-2xl text-neutral-700">
              Complete onboarding first so the editor has a structured Business
              Context to load.
            </p>
            <Link
              className="mt-6 inline-flex rounded-md bg-neutral-950 px-5 py-3 text-sm font-semibold text-white transition hover:bg-neutral-800"
              href="/onboarding"
            >
              Build My Business Context
            </Link>
          </section>
        )}
      </div>
    </AppShell>
  );
}
