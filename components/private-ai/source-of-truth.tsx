import {
  ArrowRight,
  BarChart3,
  Database,
  FileText,
  LockKeyhole,
  ShieldCheck
} from "lucide-react";

import type {
  PrivateAiTruthDashboard,
  PrivateAiTruthMetric,
  PrivateAiTruthSection,
  PrivateAiTruthTable
} from "@/lib/private-ai/truth-dashboard";
import { cn } from "@/lib/utils";

const CATEGORY_LABELS: Record<string, string> = {
  shared: "Shared",
  director: "Director",
  accounting: "Accounting",
  sales: "Sales",
  production: "Production",
  quality: "Quality",
  safety: "Safety",
  inventory: "Inventory",
  maintenance: "Maintenance"
};

export function SourceOfTruthSidebar({
  dashboard,
  onOpenDashboard
}: {
  dashboard: PrivateAiTruthDashboard;
  onOpenDashboard: () => void;
}) {
  return (
    <aside className="space-y-4 xl:sticky xl:top-24 xl:self-start">
      <section className="rounded-lg border border-neutral-200 bg-white p-4 shadow-sm">
        <div className="flex items-start gap-3">
          <div className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-emerald-50 text-emerald-800">
            <Database className="size-5" />
          </div>
          <div className="min-w-0">
            <h2 className="text-sm font-semibold text-neutral-950">
              Source of truth
            </h2>
            <p className="mt-1 text-sm leading-6 text-neutral-600">
              Same Markdown files used by retrieval. Compare any chat answer to
              the panels below.
            </p>
          </div>
        </div>

        <div className="mt-4 grid grid-cols-2 gap-2">
          <MiniStat
            label="Visible docs"
            value={String(dashboard.visibleDocumentCount)}
          />
          <MiniStat
            label="Blocked docs"
            value={String(dashboard.blockedDocumentCount)}
          />
          <MiniStat
            label="Visible areas"
            value={String(dashboard.visibleCategories.length)}
          />
          <MiniStat
            label="Panels"
            value={String(dashboard.sections.length)}
          />
        </div>

        <button
          className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-md bg-neutral-950 px-3 py-2 text-sm font-semibold text-white transition hover:bg-neutral-800"
          onClick={onOpenDashboard}
          type="button"
        >
          <BarChart3 className="size-4" />
          Open full dashboard
        </button>
      </section>

      <section className="rounded-lg border border-neutral-200 bg-white p-4 shadow-sm">
        <h3 className="text-xs font-semibold uppercase text-neutral-500">
          Key facts
        </h3>
        <div className="mt-3 grid gap-2 sm:grid-cols-2 xl:grid-cols-1">
          {dashboard.topMetrics.map((metric) => (
            <MetricCard key={metric.label} metric={metric} />
          ))}
        </div>
      </section>

      <section className="rounded-lg border border-neutral-200 bg-white p-4 shadow-sm">
        <h3 className="text-xs font-semibold uppercase text-neutral-500">
          Accessible panels
        </h3>
        <div className="mt-3 space-y-2">
          {dashboard.sections.map((section) => (
            <article
              className="rounded-md border border-neutral-200 bg-neutral-50 p-3"
              key={section.id}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-neutral-950">
                    {section.title}
                  </p>
                  <p className="mt-1 text-xs leading-5 text-neutral-600">
                    {section.summary}
                  </p>
                </div>
                <CategoryChip category={section.category} />
              </div>
            </article>
          ))}
        </div>
      </section>

      <section className="rounded-lg border border-neutral-200 bg-white p-4 shadow-sm">
        <div className="flex items-center gap-2 text-sm font-semibold text-neutral-950">
          <LockKeyhole className="size-4 text-amber-700" />
          Hidden from {dashboard.role}
        </div>
        <div className="mt-3 flex flex-wrap gap-2">
          {dashboard.blockedCategories.length === 0 ? (
            <span className="rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-800">
              No blocked categories
            </span>
          ) : (
            dashboard.blockedCategories.map((category) => (
              <span
                className="rounded-full border border-amber-200 bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-900"
                key={category}
              >
                {CATEGORY_LABELS[category]}
              </span>
            ))
          )}
        </div>
      </section>
    </aside>
  );
}

export function SourceOfTruthDrawer({
  dashboard
}: {
  dashboard: PrivateAiTruthDashboard;
}) {
  return (
    <div className="space-y-5">
      <section className="rounded-lg border border-neutral-200 bg-neutral-50 p-4">
        <div className="flex items-start gap-3">
          <div className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-emerald-50 text-emerald-800">
            <ShieldCheck className="size-5" />
          </div>
          <div>
            <h2 className="text-lg font-semibold text-neutral-950">
              {dashboard.companyName}
            </h2>
            <p className="mt-1 text-sm leading-6 text-neutral-600">
              {dashboard.summary}
            </p>
            <p className="mt-2 text-xs font-medium uppercase tracking-wide text-neutral-500">
              Role view: {dashboard.role}
            </p>
          </div>
        </div>
      </section>

      <section className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
        {dashboard.topMetrics.map((metric) => (
          <MetricCard key={`${metric.label}-drawer`} metric={metric} />
        ))}
      </section>

      <section className="rounded-lg border border-neutral-200 bg-white p-4 shadow-sm">
        <div className="flex items-center gap-2 text-sm font-semibold text-neutral-950">
          <FileText className="size-4 text-sky-700" />
          Role coverage
        </div>
        <div className="mt-3 flex flex-wrap gap-2">
          {dashboard.visibleCategories.map((category) => (
            <span
              className="rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-800"
              key={category}
            >
              {CATEGORY_LABELS[category]}
            </span>
          ))}
        </div>
        {dashboard.blockedCategories.length > 0 ? (
          <div className="mt-4">
            <p className="text-xs font-semibold uppercase text-neutral-500">
              Blocked from this role
            </p>
            <div className="mt-2 flex flex-wrap gap-2">
              {dashboard.blockedCategories.map((category) => (
                <span
                  className="rounded-full border border-amber-200 bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-900"
                  key={category}
                >
                  {CATEGORY_LABELS[category]}
                </span>
              ))}
            </div>
          </div>
        ) : null}
      </section>

      <div className="space-y-4">
        {dashboard.sections.map((section) => (
          <SectionCard key={section.id} section={section} />
        ))}
      </div>
    </div>
  );
}

function SectionCard({
  section
}: {
  section: PrivateAiTruthSection;
}) {
  return (
    <article className="rounded-lg border border-neutral-200 bg-white p-4 shadow-sm">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="text-lg font-semibold text-neutral-950">
            {section.title}
          </h3>
          <p className="mt-1 text-sm leading-6 text-neutral-600">
            {section.summary}
          </p>
        </div>
        <CategoryChip category={section.category} />
      </div>

      {section.metrics.length > 0 ? (
        <div className="mt-4 grid gap-3 md:grid-cols-2 xl:grid-cols-4">
          {section.metrics.map((metric) => (
            <MetricCard key={`${section.id}-${metric.label}`} metric={metric} />
          ))}
        </div>
      ) : null}

      {section.tables.length > 0 ? (
        <div className="mt-4 space-y-4">
          {section.tables.map((table) => (
            <TableCard key={`${section.id}-${table.title}`} table={table} />
          ))}
        </div>
      ) : null}

      {section.insights.length > 0 ? (
        <div className="mt-4 rounded-md border border-neutral-200 bg-neutral-50 p-4">
          <p className="text-xs font-semibold uppercase text-neutral-500">
            Source notes
          </p>
          <div className="mt-3 grid gap-2 md:grid-cols-2">
            {section.insights.map((insight, index) => (
              <article
                className="rounded-md border border-neutral-200 bg-white p-3"
                key={`${section.id}-insight-${index}`}
              >
                <p className="text-xs font-semibold uppercase text-neutral-500">
                  {insight.label}
                </p>
                <p className="mt-1 text-sm leading-6 text-neutral-800">
                  {insight.value}
                </p>
                <SourceLine fileName={insight.source.fileName} />
              </article>
            ))}
          </div>
        </div>
      ) : null}
    </article>
  );
}

function TableCard({
  table
}: {
  table: PrivateAiTruthTable;
}) {
  return (
    <section className="rounded-md border border-neutral-200 bg-neutral-50 p-4">
      <div className="flex items-center justify-between gap-3">
        <h4 className="text-sm font-semibold text-neutral-950">{table.title}</h4>
        <SourceLine fileName={table.source.fileName} inline />
      </div>
      <div className="mt-3 overflow-x-auto">
        <table className="min-w-full border-separate border-spacing-0 text-left text-sm">
          <thead>
            <tr>
              {table.columns.map((column) => (
                <th
                  className="border-b border-neutral-200 px-3 py-2 font-semibold text-neutral-600"
                  key={column}
                >
                  {column}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {table.rows.map((row, rowIndex) => (
              <tr key={`${table.title}-${rowIndex}`}>
                {row.map((cell, cellIndex) => (
                  <td
                    className="border-b border-neutral-100 px-3 py-2 align-top text-neutral-800 last:min-w-40"
                    key={`${table.title}-${rowIndex}-${cellIndex}`}
                  >
                    {cell}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

function MetricCard({
  metric
}: {
  metric: PrivateAiTruthMetric;
}) {
  return (
    <article
      className={cn(
        "rounded-md border p-3",
        metric.tone === "good" && "border-emerald-200 bg-emerald-50",
        metric.tone === "risk" && "border-amber-200 bg-amber-50",
        (!metric.tone || metric.tone === "neutral") &&
          "border-neutral-200 bg-white"
      )}
    >
      <p className="text-xs font-semibold uppercase text-neutral-500">
        {metric.label}
      </p>
      <p className="mt-1 text-lg font-semibold text-neutral-950">
        {metric.value}
      </p>
      <SourceLine fileName={metric.source.fileName} />
    </article>
  );
}

function MiniStat({
  label,
  value
}: {
  label: string;
  value: string;
}) {
  return (
    <div className="rounded-md border border-neutral-200 bg-neutral-50 px-3 py-2">
      <p className="text-xs font-semibold uppercase text-neutral-500">{label}</p>
      <p className="mt-1 text-base font-semibold text-neutral-950">{value}</p>
    </div>
  );
}

function CategoryChip({
  category
}: {
  category: string;
}) {
  return (
    <span className="inline-flex shrink-0 items-center gap-1 rounded-full border border-neutral-200 bg-neutral-50 px-2.5 py-1 text-xs font-semibold text-neutral-600">
      {CATEGORY_LABELS[category]}
    </span>
  );
}

function SourceLine({
  fileName,
  inline
}: {
  fileName: string;
  inline?: boolean;
}) {
  return (
    <p
      className={cn(
        "flex items-center gap-1 text-xs text-neutral-500",
        inline ? "shrink-0" : "mt-2"
      )}
    >
      <ArrowRight className="size-3" />
      {fileName}
    </p>
  );
}
