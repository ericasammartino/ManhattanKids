"use client";

import Link from "next/link";
import { BookOpen, Calendar, Map, Star, Store, Ticket } from "lucide-react";
import { QUICK_SHORTCUTS } from "@/lib/filter-options";

const ICONS = {
  Calendar,
  BookOpen,
  Ticket,
  Map,
  Store,
  Star,
} as const;

const TILE_STYLES: Record<string, { bg: string; icon: string }> = {
  "this-weekend": { bg: "#F9DAB8", icon: "#D6772C" },
  afterschool: { bg: "#CFE5E7", icon: "#5C999F" },
  "holiday-events": { bg: "#CBF5D8", icon: "#4DA25B" },
  "holiday-camps": { bg: "#D1AFD9", icon: "#A164AE" },
  places: { bg: "#F7CEDF", icon: "#EA3E7A" },
  free: { bg: "#FCF5D8", icon: "#E2B423" },
};

export default function QuickShortcuts() {
  return (
    <section
      className="mx-auto max-w-6xl px-5 md:px-6"
      aria-label="Quick discovery shortcuts"
    >
      <div className="flex flex-wrap items-start justify-center gap-x-7 gap-y-5 sm:gap-x-10 md:gap-x-14">
        {QUICK_SHORTCUTS.map((shortcut, i) => {
          const Icon = ICONS[shortcut.icon];
          const style = TILE_STYLES[shortcut.id] ?? {
            bg: "#FAF7F2",
            icon: "#D9820B",
          };
          return (
            <Link
              key={shortcut.id}
              href={shortcut.href}
              className="group flex w-[5.75rem] flex-col items-center gap-2 text-center animate-soft-pop sm:w-[6.5rem]"
              style={{ animationDelay: `${60 + i * 35}ms` }}
            >
              <span
                className="flex h-[4.35rem] w-[4.35rem] items-center justify-center rounded-full transition group-hover:-translate-y-0.5 group-hover:shadow-[0_8px_18px_rgba(29,43,75,0.08)] sm:h-[4.75rem] sm:w-[4.75rem]"
                style={{ backgroundColor: style.bg }}
              >
                <Icon
                  className="h-7 w-7 sm:h-8 sm:w-8"
                  style={{ color: style.icon }}
                  strokeWidth={1.75}
                  aria-hidden
                />
              </span>
              <span className="text-[12px] font-semibold leading-tight text-[#292336] sm:text-[13px]">
                {shortcut.label}
              </span>
            </Link>
          );
        })}
      </div>
    </section>
  );
}
