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

/** Homepage at-a-glance shortcuts shown as 4 small squares on mobile. */
const MOBILE_GLANCE_IDS = [
  "afterschool",
  "summer-camps",
  "holiday-camps",
  "places",
] as const;

export default function QuickShortcuts() {
  const mobileShortcuts = MOBILE_GLANCE_IDS.map((id) =>
    QUICK_SHORTCUTS.find((shortcut) => shortcut.id === id)
  ).filter((shortcut): shortcut is (typeof QUICK_SHORTCUTS)[number] =>
    Boolean(shortcut)
  );

  return (
    <section
      className="mx-auto max-w-6xl px-4 md:px-6"
      aria-label="Quick discovery shortcuts"
    >
      <ul className="grid grid-cols-4 gap-2 md:hidden">
        {mobileShortcuts.map((shortcut, i) => {
          const iconSrc = ICONS[shortcut.id];
          const style = TILE_STYLES[shortcut.id] ?? { bg: "#FAF7F2" };
          return (
            <li key={shortcut.id}>
              <Link
                href={shortcut.href}
                className="group flex animate-soft-pop flex-col items-center gap-1.5 text-center"
                style={{ animationDelay: `${60 + i * 35}ms` }}
              >
                <span
                  className="flex aspect-square w-full items-center justify-center rounded-2xl transition group-hover:-translate-y-0.5 group-hover:shadow-[0_6px_14px_rgba(120,104,84,0.07)]"
                  style={{ backgroundColor: style.bg }}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={iconSrc}
                    alt=""
                    className="h-[34px] w-[34px] object-contain"
                  />
                </span>
                <span className="text-[11px] font-semibold leading-tight text-[#292336]">
                  {shortcut.label}
                </span>
              </Link>
            </li>
          );
        })}
      </ul>

      <div className="relative hidden md:block">
        <div className="flex flex-wrap items-start justify-center gap-x-14 gap-y-5">
          {QUICK_SHORTCUTS.map((shortcut, i) => {
            const iconSrc = ICONS[shortcut.id];
            const style = TILE_STYLES[shortcut.id] ?? { bg: "#FAF7F2" };
            return (
              <Link
                key={shortcut.id}
                href={shortcut.href}
                className="group flex w-[6.5rem] shrink-0 flex-col items-center gap-2 text-center animate-soft-pop"
                style={{ animationDelay: `${60 + i * 35}ms` }}
              >
                <span
                  className="flex h-[5.5rem] w-[5.5rem] items-center justify-center rounded-full transition group-hover:-translate-y-0.5 group-hover:shadow-[0_6px_14px_rgba(120,104,84,0.07)]"
                  style={{ backgroundColor: style.bg }}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={iconSrc}
                    alt=""
                    className="h-12 w-12 object-contain"
                  />
                </span>
                <span className="text-[13px] font-semibold leading-tight text-[#292336]">
                  {shortcut.label}
                </span>
              </Link>
            );
          })}
        </div>
      </div>
    </section>
  );
}
