import Link from "next/link";
import {
  Bot,
  CloudUpload,
  Files,
  Globe2,
  PlugZap,
  Users
} from "lucide-react";

import { AppShell } from "@/components/app-shell";
import { ComingSoonCard } from "@/components/dashboard/coming-soon-card";
import { QuickActions } from "@/components/dashboard/quick-actions";
import { BusinessContextSchema, type BusinessContext } from "@/lib/ai/schemas";
import {
  ensureDevUserAndWorkspace,
  getCurrentBusinessContext
} from "@/lib/db/queries";

export const dynamic = "force-dynamic";

const comingSoonItems = [
  {
    title: "Web research agent",
    description: "Research competitors, markets, and opportunities with citations.",
    icon: Globe2
  },
  {
    title: "File upload memory",
    description: "Add decks, SOPs, reports, and business documents to context.",
    icon: CloudUpload
  },
  {
    title: "Gmail / Slack / Notion connectors",
    description: "Pull context from the tools where the business already operates.",
    icon: PlugZap
  },
  {
    title: "Team workspace",
    description: "Invite collaborators and keep shared business context aligned.",
    icon: Users
  },
  {
    title: "Advanced autonomous execution",
    description: "Run longer agent workflows after review and approval controls exist.",
    icon: Bot
  }
];

export default async function DashboardPage() {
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
              Dashboard
            </p>
            <h1 className="mt-3 text-3xl font-semibold">
              {profile?.businessName || workspace.name}
            </h1>
          </div>
          <Link
            className="inline-flex items-center gap-2 rounded-md border border-neutral-300 bg-white px-4 py-3 text-sm font-semibold text-neutral-900 transition hover:border-neutral-400"
            href="/context"
          >
            <Files aria-hidden="true" className="size-4" />
            Edit Context
          </Link>
        </header>

        {!profile ? (
          <section className="rounded-lg border border-neutral-200 bg-white p-8 shadow-sm">
            <h2 className="text-2xl font-semibold">No business context yet</h2>
            <p className="mt-3 max-w-2xl text-neutral-700">
              Complete onboarding to create the business memory used by the AI
              operator.
            </p>
            <Link
              className="mt-6 inline-flex rounded-md bg-neutral-950 px-5 py-3 text-sm font-semibold text-white transition hover:bg-neutral-800"
              href="/onboarding"
            >
              Build My Business Context
            </Link>
          </section>
        ) : (
          <div className="grid gap-6">
            <div className="grid gap-6 xl:grid-cols-[1.5fr_1fr]">
              <SummaryCard profile={profile} />
              <RecommendedActions profile={profile} />
            </div>

            <QuickActions />

            <div className="grid gap-6 lg:grid-cols-2">
              <ContextList title="Goals" items={profile.goals} />
              <ContextList title="Bottlenecks" items={profile.bottlenecks} />
            </div>

            <section>
              <div className="mb-4">
                <h2 className="text-xl font-semibold">Coming soon</h2>
                <p className="mt-1 text-sm text-neutral-600">
                  These are intentionally placeholders for later MVP phases.
                </p>
              </div>
              <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                {comingSoonItems.map((item) => (
                  <ComingSoonCard
                    description={item.description}
                    icon={item.icon}
                    key={item.title}
                    title={item.title}
                  />
                ))}
              </div>
            </section>
          </div>
        )}
      </div>
    </AppShell>
  );
}

function SummaryCard({ profile }: { profile: BusinessContext }) {
  return (
    <section className="rounded-lg border border-neutral-200 bg-white p-6 shadow-sm">
      <h2 className="text-xl font-semibold">Business summary</h2>
      <p className="mt-4 leading-7 text-neutral-700">{profile.summary}</p>
      <dl className="mt-6 grid gap-4 sm:grid-cols-2">
        <Fact label="Industry" value={profile.industry} />
        <Fact label="Market" value={profile.countryOrMarket} />
        <Fact label="Business model" value={profile.businessModel} />
        <Fact label="Language" value={profile.preferredLanguage} />
        <Fact label="Pricing" value={profile.pricingModel} />
        <Fact label="Brand voice" value={profile.brandVoice} />
      </dl>
    </section>
  );
}

function RecommendedActions({ profile }: { profile: BusinessContext }) {
  const actions = [
    profile.bottlenecks[0]
      ? `Turn "${profile.bottlenecks[0]}" into one focused weekly experiment.`
      : "Add the biggest bottleneck so weekly planning can prioritize better.",
    profile.goals[0]
      ? `Choose one metric connected to "${profile.goals[0]}" and review it weekly.`
      : "Add one measurable quarterly goal.",
    profile.missingInfo[0]
      ? `Fill missing context: ${profile.missingInfo[0]}.`
      : "Review the context editor and add anything the AI should avoid."
  ];

  return (
    <section className="rounded-lg border border-neutral-200 bg-white p-6 shadow-sm">
      <h2 className="text-xl font-semibold">Recommended next actions</h2>
      <ul className="mt-4 space-y-3 text-sm leading-6 text-neutral-700">
        {actions.map((action) => (
          <li className="rounded-md bg-neutral-50 px-3 py-3" key={action}>
            {action}
          </li>
        ))}
      </ul>
    </section>
  );
}

function ContextList({ title, items }: { title: string; items: string[] }) {
  return (
    <section className="rounded-lg border border-neutral-200 bg-white p-6 shadow-sm">
      <h2 className="text-xl font-semibold">{title}</h2>
      {items.length ? (
        <ul className="mt-4 grid gap-3">
          {items.map((item) => (
            <li className="rounded-md bg-neutral-50 px-3 py-3 text-sm" key={item}>
              {item}
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-4 text-sm text-neutral-600">No items saved yet.</p>
      )}
    </section>
  );
}

function Fact({
  label,
  value
}: {
  label: string;
  value: string | undefined;
}) {
  return (
    <div>
      <dt className="text-sm font-semibold text-neutral-500">{label}</dt>
      <dd className="mt-1 text-neutral-900">{value || "Not specified"}</dd>
    </div>
  );
}
