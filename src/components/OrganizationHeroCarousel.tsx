"use client";

import { useState } from "react";
import { Building2, ChevronLeft, ChevronRight, Sun } from "lucide-react";
import SafeFillImage from "@/components/SafeFillImage";

export interface HeroCarouselImage {
  src: string;
  alt: string;
}

interface Props {
  images: HeroCarouselImage[];
  setting: string | null;
  venueType: string | null;
}

export default function OrganizationHeroCarousel({
  images,
  setting,
  venueType,
}: Props) {
  const [index, setIndex] = useState(0);
  const [failedSrcs, setFailedSrcs] = useState<Record<string, true>>({});
  const visible = images.filter((img) => !failedSrcs[img.src]);
  const total = visible.length;
  if (total === 0) return null;

  const safeIndex = ((index % total) + total) % total;
  const current = visible[safeIndex];
  // Setting (Indoor/Outdoor) is intentionally omitted on org pages.
  const isOutdoor = setting?.toLowerCase() === "outdoor";
  const badgeParts = [venueType].filter(Boolean);
  const canNavigate = total > 1;

  function go(delta: number) {
    setIndex((prev) => prev + delta);
  }

  return (
    <div className="relative aspect-[4/3] w-full overflow-hidden rounded-[1.35rem] bg-[#EFE9DF] sm:aspect-[5/4] lg:aspect-auto lg:min-h-[340px] lg:h-full">
      <SafeFillImage
        src={current.src}
        alt={current.alt}
        priority={safeIndex === 0}
        className="object-cover transition-opacity duration-300"
        sizes="(max-width: 1024px) 100vw, 48vw"
        onFailed={() =>
          setFailedSrcs((prev) => ({ ...prev, [current.src]: true }))
        }
      />

      {canNavigate && (
        <>
          <button
            type="button"
            onClick={() => go(-1)}
            aria-label="Previous photo"
            className="absolute left-3 top-1/2 z-10 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full bg-white/95 text-[#1D2B4B] shadow-md transition hover:bg-white"
          >
            <ChevronLeft className="h-5 w-5" aria-hidden />
          </button>
          <button
            type="button"
            onClick={() => go(1)}
            aria-label="Next photo"
            className="absolute right-3 top-1/2 z-10 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full bg-white/95 text-[#1D2B4B] shadow-md transition hover:bg-white"
          >
            <ChevronRight className="h-5 w-5" aria-hidden />
          </button>
        </>
      )}

      {badgeParts.length > 0 && (
        <span className="absolute bottom-3 left-3 z-10 inline-flex max-w-[75%] items-center gap-1.5 rounded-full bg-[#1D2B4B]/72 px-3 py-1.5 text-[11px] font-bold text-white backdrop-blur-sm sm:text-xs">
          {isOutdoor ? (
            <Sun className="h-3.5 w-3.5 shrink-0 text-[#F6B346]" aria-hidden />
          ) : (
            <Building2 className="h-3.5 w-3.5 shrink-0" aria-hidden />
          )}
          <span className="truncate">{badgeParts.join(" · ")}</span>
        </span>
      )}

      {canNavigate && (
        <span className="absolute bottom-3 right-3 z-10 rounded-full bg-[#1D2B4B]/65 px-2.5 py-1 text-[11px] font-bold tabular-nums text-white backdrop-blur-sm">
          {safeIndex + 1}/{total}
        </span>
      )}
    </div>
  );
}
