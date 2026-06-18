import Link from "next/link";
import {
  ArrowRight,
  LayoutDashboard,
  LockKeyhole,
  Server,
  ShieldCheck
} from "lucide-react";
import type { ReactNode } from "react";

export default function HomePage() {
  return (
    <main className="min-h-screen bg-[#f4f6f4] px-6 py-10 text-neutral-950">
      <section className="mx-auto flex min-h-[calc(100vh-5rem)] max-w-6xl flex-col justify-center gap-8">
        <div className="max-w-4xl">
          <p className="mb-4 inline-flex items-center gap-2 text-sm font-semibold uppercase tracking-[0.18em] text-emerald-700">
            <ShieldCheck className="size-4" aria-hidden="true" />
            Private AI Setup
          </p>
          <h1 className="text-4xl font-semibold leading-tight sm:text-6xl">
            Private AI for sensitive company documents.
          </h1>
          <p className="mt-6 max-w-2xl text-lg leading-8 text-neutral-700">
            A local-first presentation demo that shows Director, Accountant,
            and Sales roles, document chat, optional Grok API fallback, and a
            clear proof that Sales cannot access Accountant data.
          </p>
        </div>
        <div className="flex flex-wrap gap-3">
          <Link
            className="inline-flex items-center gap-2 rounded-md bg-neutral-950 px-5 py-3 text-sm font-semibold text-white transition hover:bg-neutral-800"
            href="/private-ai"
          >
            Open Private AI Demo
            <ArrowRight className="size-4" aria-hidden="true" />
          </Link>
          <Link
            className="inline-flex items-center gap-2 rounded-md border border-neutral-300 bg-white px-5 py-3 text-sm font-semibold text-neutral-900 transition hover:bg-neutral-50"
            href="/dashboard"
          >
            <LayoutDashboard className="size-4" aria-hidden="true" />
            Open Entrepreneur Context Agent MVP
          </Link>
        </div>

        <div className="grid gap-3 pt-3 md:grid-cols-3">
          <ProofCard
            body="Switch between local Ollama and Grok API without exposing keys."
            icon={<Server className="size-5 text-emerald-700" />}
            title="Model choice"
          />
          <ProofCard
            body="Director, Accountant, and Sales see different document sets."
            icon={<ShieldCheck className="size-5 text-sky-700" />}
            title="Role-separated docs"
          />
          <ProofCard
            body="Sales payroll and unit-margin queries are blocked before prompt construction."
            icon={<LockKeyhole className="size-5 text-red-700" />}
            title="Sales block proof"
          />
        </div>
      </section>
    </main>
  );
}

function ProofCard({
  body,
  icon,
  title
}: {
  body: string;
  icon: ReactNode;
  title: string;
}) {
  return (
    <article className="rounded-lg border border-neutral-200 bg-white p-5 shadow-sm">
      <div className="flex items-center gap-2">
        {icon}
        <h2 className="text-sm font-semibold text-neutral-950">{title}</h2>
      </div>
      <p className="mt-2 text-sm leading-6 text-neutral-600">{body}</p>
    </article>
  );
}
