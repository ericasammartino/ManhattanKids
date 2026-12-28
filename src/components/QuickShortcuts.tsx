"use client";

import Link from "next/link";
import { QUICK_SHORTCUTS } from "@/lib/filter-options";

const ICONS: Record<string, string> = {
  "this-weekend": "/icons/shortcut-this-weekend.png",
  afterschool: "/icons/shortcut-afterschool.png",
  "summer-camps": "/icons/shortcut-summer-camps.png",
  "holiday-camps": "/icons/shortcut-holiday-camps.png",
  places: "/icons/shortcut-places.png",
  free: "/icons/shortcut-free.png",
};

const TILE_STYLES: Record<string, { bg: string }> = {
  "this-weekend": { bg: "#FEE2CF" },
  afterschool: { bg: "#DCEDEB" },
  "summer-camps": { bg: "#DDF8E6" },
  "holiday-camps": { bg: "#E8DBE4" },
  places: { bg: "#F4D5D4" },
  free: { bg: "#FFEEAE" },
};

export default function QuickShortcuts() {
  return (
    <section
      className="mx-auto max-w-6xl px-4 md:px-6"
      aria-label="Quick discovery shortcuts"
    >
      <div className="relative">
        <div className="no-scrollbar -mx-4 flex flex-nowrap items-start justify-start gap-4 overflow-x-auto px-4 pb-1 scroll-px-4 snap-x snap-proximity md:mx-0 md:flex-wrap md:justify-center md:gap-x-14 md:gap-y-5 md:overflow-visible md:px-0 md:pb-0">
          {QUICK_SHORTCUTS.map((shortcut, i) => {
            const iconSrc = ICONS[shortcut.id];
            const style = TILE_STYLES[shortcut.id] ?? { bg: "#FAF7F2" };
            return (
              <Link
                key={shortcut.id}
                href={shortcut.href}
                className="group flex w-[5.25rem] shrink-0 snap-start flex-col items-center gap-2 text-center animate-soft-pop md:w-[6.5rem]"
                style={{ animationDelay: `${60 + i * 35}ms` }}
              >
                <span
                  className="flex h-[4.65rem] w-[4.65rem] items-center justify-center rounded-full transition group-hover:-translate-y-0.5 group-hover:shadow-[0_6px_14px_rgba(120,104,84,0.07)] md:h-[5.5rem] md:w-[5.5rem]"
                  style={{ backgroundColor: style.bg }}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={iconSrc}
                    alt=""
                    className="h-[38px] w-[38px] object-contain md:h-12 md:w-12"
                  />
                </span>
                <span className="text-[12px] font-semibold leading-tight text-[#292336] md:text-[13px]">
                  {shortcut.label}
                </span>
              </Link>
            );
          })}
          {/* Trailing spacer so the final shortcut rests cleanly inside the right gutter */}
          <span className="w-1 shrink-0 md:hidden" aria-hidden />
        </div>
        <div
          className="pointer-events-none absolute inset-y-0 -right-4 w-8 bg-gradient-to-l from-[#FDFBF7] via-[#FDFBF7]/65 to-transparent md:hidden"
          aria-hidden
        />
      </div>
    </section>
  );
}
