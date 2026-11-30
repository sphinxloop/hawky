"use client";

import { Compass, FileText, Layers, LayoutDashboard, Mail, RotateCcw, ShieldCheck, Smartphone, Target } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { LucideIcon } from "lucide-react";

const GROUPS: { label: string; items: { href: string; label: string; Icon: LucideIcon }[] }[] = [
  {
    label: "Diagnose",
    items: [
      { href: "/", label: "Overview", Icon: LayoutDashboard },
      { href: "/creatives", label: "Creatives", Icon: Layers },
      { href: "/digest", label: "Monday Digest", Icon: Mail },
    ],
  },
  { label: "Prevent", items: [{ href: "/claim-check", label: "Claim Checker", Icon: ShieldCheck }] },
  { label: "Save", items: [{ href: "/return-flow", label: "Return Flow", Icon: Smartphone }] },
  {
    label: "Plan",
    items: [
      { href: "/impact", label: "Impact", Icon: Target },
      { href: "/setup", label: "Setup", Icon: FileText },
    ],
  },
];

export function Sidebar() {
  const pathname = usePathname();
  const isActive = (href: string) => (href === "/" ? pathname === "/" : pathname.startsWith(href));

  return (
    <aside className="border-b border-sidebar-border bg-sidebar md:sticky md:top-0 md:flex md:h-screen md:w-56 md:shrink-0 md:flex-col md:border-r md:border-b-0">
      <div className="flex items-center gap-2 px-4 py-3 md:py-5">
        <span className="flex size-7 items-center justify-center rounded-lg bg-primary text-primary-foreground">
          <Compass className="size-4" aria-hidden="true" />
        </span>
        <span className="text-sm font-semibold tracking-tight">Hawky Returns Loop</span>
        <button
          type="button"
          aria-label="Replay tour"
          title="Replay tour"
          onClick={() => window.dispatchEvent(new Event("hawky:replay-tour"))}
          className="ml-auto flex size-8 items-center justify-center rounded-lg text-foreground outline-none hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring md:hidden"
        >
          <RotateCcw className="size-4" aria-hidden="true" />
        </button>
      </div>
      <nav
        aria-label="Main"
        className="flex gap-1 overflow-x-auto px-3 pb-2 md:flex-1 md:flex-col md:gap-5 md:overflow-y-auto md:overflow-x-visible md:pb-0"
      >
        {GROUPS.map((g) => (
          <div key={g.label} className="flex items-center gap-1 md:block">
            <p className="hidden px-2 pb-1 text-xs font-medium text-muted-foreground md:block">{g.label}</p>
            <ul className="flex gap-1 md:flex-col">
              {g.items.map(({ href, label, Icon }) => {
                const active = isActive(href);
                return (
                  <li key={href}>
                    <Link
                      href={href}
                      aria-current={active ? "page" : undefined}
                      className={`flex items-center gap-2 whitespace-nowrap rounded-lg px-2.5 py-1.5 text-sm outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring ${
                        active ? "bg-primary/10 font-medium text-primary" : "text-foreground hover:bg-muted"
                      }`}
                    >
                      <Icon className="size-4" aria-hidden="true" />
                      {label}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>
      <div className="hidden border-t border-sidebar-border p-3 md:block">
        <button
          type="button"
          onClick={() => window.dispatchEvent(new Event("hawky:replay-tour"))}
          className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-sm text-foreground outline-none hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring"
        >
          <RotateCcw className="size-4" aria-hidden="true" />
          Replay tour
        </button>
      </div>
    </aside>
  );
}
