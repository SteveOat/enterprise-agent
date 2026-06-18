import Link from "next/link";
import {
  FileText,
  LayoutDashboard,
  ListTodo,
  MessageSquare,
  Settings,
  Sparkles
} from "lucide-react";

const navItems = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/chat", label: "Chat", icon: MessageSquare },
  { href: "/context", label: "Context", icon: Sparkles },
  { href: "/artifacts", label: "Artifacts", icon: FileText },
  { href: "/tasks", label: "Tasks", icon: ListTodo },
  { href: "/settings", label: "Settings", icon: Settings }
];

export function Sidebar() {
  return (
    <aside className="border-b border-neutral-200 bg-white px-4 py-4 lg:min-h-screen lg:border-b-0 lg:border-r lg:px-5">
      <div className="flex items-center justify-between gap-4 lg:block">
        <Link className="block" href="/dashboard">
          <p className="text-sm font-semibold uppercase tracking-[0.18em] text-emerald-700">
            ECA
          </p>
          <p className="mt-1 text-lg font-semibold text-neutral-950">
            Entrepreneur Agent
          </p>
        </Link>
        <Link
          className="rounded-md bg-neutral-950 px-3 py-2 text-sm font-semibold text-white lg:hidden"
          href="/context"
        >
          Context
        </Link>
      </div>

      <nav className="mt-6 flex gap-2 overflow-x-auto pb-1 lg:flex-col lg:overflow-visible lg:pb-0">
        {navItems.map((item) => {
          const Icon = item.icon;

          return (
            <Link
              className="inline-flex min-w-fit items-center gap-2 rounded-md px-3 py-2 text-sm font-medium text-neutral-700 transition hover:bg-neutral-100 hover:text-neutral-950"
              href={item.href}
              key={item.href}
            >
              <Icon aria-hidden="true" className="size-4" />
              {item.label}
            </Link>
          );
        })}
      </nav>
    </aside>
  );
}
