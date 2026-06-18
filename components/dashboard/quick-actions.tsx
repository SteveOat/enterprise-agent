"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import {
  ClipboardList,
  Lightbulb,
  Loader2,
  Megaphone,
  PenTool,
  Sparkles,
  TrendingUp
} from "lucide-react";

const generatorActions = [
  { label: "Create marketing ideas", icon: Megaphone },
  { label: "Improve my sales process", icon: TrendingUp },
  { label: "Create an SOP", icon: PenTool },
  { label: "Analyze a new business idea", icon: Lightbulb }
];

export function QuickActions() {
  const router = useRouter();
  const [weeklyGoal, setWeeklyGoal] = useState("");
  const [error, setError] = useState("");
  const [isGenerating, setIsGenerating] = useState(false);

  async function generateWeeklyPlan() {
    setIsGenerating(true);
    setError("");

    try {
      const response = await fetch("/api/agent/weekly-plan", {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          weeklyGoal: weeklyGoal.trim() || undefined
        })
      });
      const payload = (await response.json()) as {
        error?: string;
        artifact?: { id: string };
      };

      if (!response.ok || !payload.artifact) {
        setError(payload.error ?? "Could not generate the weekly plan.");
        return;
      }

      router.push(`/artifacts/${payload.artifact.id}`);
      router.refresh();
    } catch {
      setError("Network error. Please try generating the plan again.");
    } finally {
      setIsGenerating(false);
    }
  }

  return (
    <section className="rounded-lg border border-neutral-200 bg-white p-6 shadow-sm">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-semibold">Quick actions</h2>
          <p className="mt-1 text-sm text-neutral-600">
            Generate context-aware work from the saved Business Context.
          </p>
        </div>
      </div>

      <div className="mt-5 grid gap-3 xl:grid-cols-[1.2fr_1fr_1fr]">
        <div className="rounded-lg border border-emerald-100 bg-emerald-50/70 p-4 xl:col-span-3">
          <label className="grid gap-2">
            <span className="text-sm font-semibold text-neutral-900">
              Weekly focus
            </span>
            <textarea
              className="min-h-24 resize-y rounded-md border border-emerald-200 bg-white px-3 py-3 text-sm leading-6 outline-none transition placeholder:text-neutral-400 focus:border-emerald-700 focus:ring-4 focus:ring-emerald-100"
              disabled={isGenerating}
              maxLength={1000}
              onChange={(event) => setWeeklyGoal(event.target.value)}
              placeholder="Optional: what should this week's plan focus on?"
              value={weeklyGoal}
            />
          </label>
          {error ? (
            <div className="mt-3 rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm font-medium text-red-800">
              {error}
            </div>
          ) : null}
          <button
            className="mt-3 inline-flex items-center gap-2 rounded-md bg-neutral-950 px-4 py-3 text-sm font-semibold text-white transition hover:bg-neutral-800 disabled:cursor-not-allowed disabled:opacity-60"
            disabled={isGenerating}
            onClick={() => void generateWeeklyPlan()}
            type="button"
          >
            {isGenerating ? (
              <Loader2 aria-hidden="true" className="size-4 animate-spin" />
            ) : (
              <ClipboardList aria-hidden="true" className="size-4" />
            )}
            {isGenerating ? "Generating plan..." : "Generate weekly action plan"}
          </button>
        </div>

        <Link
          className="inline-flex items-center gap-2 rounded-md bg-neutral-950 px-4 py-3 text-sm font-semibold text-white transition hover:bg-neutral-800"
          href="/context"
        >
          <Sparkles aria-hidden="true" className="size-4" />
          Improve business context
        </Link>
        {generatorActions.map((action) => {
          const Icon = action.icon;

          return (
            <button
              className="inline-flex cursor-not-allowed items-center gap-2 rounded-md border border-neutral-200 bg-neutral-50 px-4 py-3 text-left text-sm font-semibold text-neutral-500"
              disabled
              key={action.label}
              type="button"
            >
              <Icon aria-hidden="true" className="size-4" />
              {action.label}
            </button>
          );
        })}
      </div>
    </section>
  );
}
