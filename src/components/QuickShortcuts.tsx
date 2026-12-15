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

const TILE_STYLES: Record<string, { bg: string; icon: string }> = {
  "this-weekend": { bg: "#FFF1E4", icon: "#E67E22" },
  afterschool: { bg: "#E8F2FA", icon: "#3B6EA5" },
  "holiday-events": { bg: "#F0E8FA", icon: "#7B5EA7" },
  "holiday-camps": { bg: "#FCE8F0", icon: "#C45B7A" },
  places: { bg: "#E8F5EE", icon: "#3F8F6B" },
  free: { bg: "#FFF6D9", icon: "#C49212" },
};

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
      <div className="grid grid-cols-3 gap-3 sm:grid-cols-6 sm:gap-4">
        {QUICK_SHORTCUTS.map((shortcut, i) => {
          const Icon = ICONS[shortcut.icon];
          const style = TILE_STYLES[shortcut.id] ?? {
            bg: "#FAF7F2",
            icon: "#D9820B",
          };
          return (
            <Link
              key={shortcut.id}
              href={hrefFor(shortcut, resultsPath)}
              className="group flex flex-col items-center gap-2.5 text-center animate-soft-pop"
              style={{ animationDelay: `${60 + i * 35}ms` }}
            >
              <span
                className="flex h-[4.25rem] w-full max-w-[5.5rem] items-center justify-center rounded-[1.35rem] transition group-hover:-translate-y-0.5 group-hover:shadow-[0_8px_18px_rgba(29,43,75,0.08)] sm:h-[5rem] sm:max-w-none sm:rounded-[1.5rem]"
                style={{ backgroundColor: style.bg }}
              >
                <Icon
                  className="h-7 w-7 sm:h-8 sm:w-8"
                  style={{ color: style.icon }}
                  strokeWidth={1.75}
                  aria-hidden
                />
              </span>
              <span className="text-[12px] font-extrabold leading-tight text-[#1D2B4B] sm:text-[13px]">
                {shortcut.label}
              </span>
            </Link>
          );
        })}
      </div>
    </section>
  );
}
