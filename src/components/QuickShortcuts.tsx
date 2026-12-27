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
                className="flex h-[5.15rem] w-[5.15rem] items-center justify-center rounded-full transition group-hover:-translate-y-0.5 group-hover:shadow-[0_6px_14px_rgba(120,104,84,0.07)] sm:h-[5.5rem] sm:w-[5.5rem]"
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
