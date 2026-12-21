"use client";

import Link from "next/link";
import { QUICK_SHORTCUTS } from "@/lib/filter-options";

const ICONS: Record<string, string> = {
  "this-weekend": "/icons/shortcut-this-weekend.png",
  afterschool: "/icons/shortcut-afterschool.png",
  "holiday-events": "/icons/shortcut-holiday-events.png",
  "holiday-camps": "/icons/shortcut-holiday-camps.png",
  places: "/icons/shortcut-places.png",
  free: "/icons/shortcut-free.png",
};

const TILE_STYLES: Record<string, { bg: string }> = {
  "this-weekend": { bg: "#F9DAB8" },
  afterschool: { bg: "#CFE5E7" },
  "holiday-events": { bg: "#CBF5D8" },
  "holiday-camps": { bg: "#D1AFD9" },
  places: { bg: "#F7CEDF" },
  free: { bg: "#FCF5D8" },
};

export default function QuickShortcuts() {
  return (
    <section
      className="mx-auto max-w-6xl px-5 md:px-6"
      aria-label="Quick discovery shortcuts"
    >
      <div className="flex flex-wrap items-start justify-center gap-x-7 gap-y-5 sm:gap-x-10 md:gap-x-14">
        {QUICK_SHORTCUTS.map((shortcut, i) => {
          const iconSrc = ICONS[shortcut.id];
          const style = TILE_STYLES[shortcut.id] ?? { bg: "#FAF7F2" };
          return (
            <Link
              key={shortcut.id}
              href={shortcut.href}
              className="group flex w-[5.75rem] flex-col items-center gap-2 text-center animate-soft-pop sm:w-[6.5rem]"
              style={{ animationDelay: `${60 + i * 35}ms` }}
            >
              <span
                className="flex h-[5.15rem] w-[5.15rem] items-center justify-center rounded-full transition group-hover:-translate-y-0.5 group-hover:shadow-[0_8px_18px_rgba(29,43,75,0.08)] sm:h-[5.5rem] sm:w-[5.5rem]"
                style={{ backgroundColor: style.bg }}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={iconSrc}
                  alt=""
                  className="h-[42px] w-[42px] object-contain sm:h-12 sm:w-12"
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
