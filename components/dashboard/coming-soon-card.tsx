import type { LucideIcon } from "lucide-react";

export function ComingSoonCard({
  icon: Icon,
  title,
  description
}: {
  icon: LucideIcon;
  title: string;
  description: string;
}) {
  return (
    <article className="rounded-lg border border-dashed border-neutral-300 bg-white/70 p-4">
      <div className="flex items-start gap-3">
        <span className="rounded-md bg-neutral-100 p-2 text-neutral-600">
          <Icon aria-hidden="true" className="size-4" />
        </span>
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="font-semibold">{title}</h3>
            <span className="rounded-full bg-neutral-100 px-2 py-0.5 text-xs font-semibold text-neutral-600">
              Coming soon
            </span>
          </div>
          <p className="mt-2 text-sm leading-6 text-neutral-600">{description}</p>
        </div>
      </div>
    </article>
  );
}
