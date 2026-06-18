import { AppShell } from "@/components/app-shell";

export default function SettingsPage() {
  return (
    <AppShell>
      <section className="mx-auto max-w-4xl rounded-lg border border-neutral-200 bg-white p-8 shadow-sm">
        <p className="text-sm font-semibold uppercase tracking-[0.18em] text-emerald-700">
          Coming soon
        </p>
        <h1 className="mt-3 text-3xl font-semibold">Settings</h1>
        <p className="mt-3 text-neutral-700">
          Workspace settings will be added after auth and user management.
        </p>
      </section>
    </AppShell>
  );
}
