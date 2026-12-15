"use client";

import Link from "next/link";
import { Backpack, Calendar, Gift, MapPinned, Tent, Ticket } from "lucide-react";
import { QUICK_SHORTCUTS, type QuickShortcut } from "@/lib/filter-options";

const ICONS = {
  Calendar,
  Ticket,
  Backpack,
  Gift,
  Tent,
  MapPinned,
} as const;

type Props = {
  resultsPath?: string;
};

function hrefFor(shortcut: QuickShortcut, resultsPath: string): string {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(shortcut.params)) {
    params.set(key, value);
  }
  params.set("neighborhood", "all");
  const looking = shortcut.params.looking;
  // Activity-focused finds open the dedicated calendar page so they don't
  // land on the home Organizations strip via #programs.
  const path =
    looking === "activities" && resultsPath === "/"
      ? "/activities"
      : resultsPath;
  const hash = path === "/activities" ? "" : "#programs";
  return `${path}?${params.toString()}${hash}`;
}

export default function QuickShortcuts({ resultsPath = "/" }: Props) {
  return (
    <section
      className="mx-auto max-w-6xl px-5 md:px-6"
      aria-label="Quick discovery shortcuts"
    >
      <p className="mb-3 text-[11.5px] font-bold uppercase tracking-[0.12em] text-[#B86E08]">
        Quick finds
      </p>
      <div className="flex flex-wrap gap-2 sm:gap-2.5">
        {QUICK_SHORTCUTS.map((shortcut, i) => {
          const Icon = ICONS[shortcut.icon];
          return (
            <Link
              key={shortcut.id}
              href={hrefFor(shortcut, resultsPath)}
              className="quick-shortcut group inline-flex items-center gap-2 rounded-full border border-[#E4DCCE] bg-white px-3.5 py-2 text-[13px] font-bold text-[#1D2B4B] shadow-[0_1px_3px_rgba(29,43,75,0.04)] transition-all hover:-translate-y-0.5 hover:border-[#F6B346]/70 hover:shadow-[0_6px_16px_rgba(29,43,75,0.08)] animate-soft-pop"
              style={{ animationDelay: `${60 + i * 35}ms` }}
            >
              <Icon
                className="h-3.5 w-3.5 text-[#D9820B] transition-transform group-hover:scale-110"
                strokeWidth={2}
                aria-hidden
              />
              <span>{shortcut.label}</span>
            </Link>
          );
        })}
      </div>
    </section>
  );
}
