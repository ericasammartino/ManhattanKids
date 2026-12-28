"use client";

import { useCallback, useEffect, useState, useTransition } from "react";
import { createPortal } from "react-dom";
import { useRouter, useSearchParams } from "next/navigation";
import { X } from "lucide-react";
import HandDrawnIcon from "@/components/HandDrawnIcon";
import {
  encodeFilterList,
  resolveActivityFilters,
} from "@/lib/activity-filters";
import { LOCATION_BANDS, type LocationBandId } from "@/lib/location-bands";

/** North-to-south order matching the watercolor UWS map orientation. */
const MAP_BANDS_NORTH_TO_SOUTH = [...LOCATION_BANDS].reverse();

type Props = {
  mapSrc: string;
};

export default function MobileHeroMap({ mapSrc }: Props) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [, startTransition] = useTransition();
  const [open, setOpen] = useState(false);

  const activeFilters = resolveActivityFilters(
    Object.fromEntries(searchParams.entries()),
    { defaultType: "all", defaultNeighborhood: "all" }
  );
  const urlBands = activeFilters.locationBands;
  const urlBandsKey = urlBands.join(",");

  const [selectedBands, setSelectedBands] = useState<string[]>(urlBands);
  const [prevKey, setPrevKey] = useState(urlBandsKey);

  if (urlBandsKey !== prevKey) {
    setPrevKey(urlBandsKey);
    setSelectedBands(urlBands);
  }

  const handleOpen = () => {
    setSelectedBands(urlBands);
    setOpen(true);
  };

  const handleClose = useCallback(() => {
    setOpen(false);
  }, []);

  useEffect(() => {
    if (!open) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") handleClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [open, handleClose]);

  const toggleBand = (bandId: LocationBandId) => {
    setSelectedBands((prev) =>
      prev.includes(bandId)
        ? prev.filter((id) => id !== bandId)
        : [...prev, bandId]
    );
  };

  const applySelection = (nextBands: string[]) => {
    const params = new URLSearchParams(searchParams.toString());
    const encoded = encodeFilterList(nextBands);
    if (encoded) {
      params.set("location", encoded);
      params.set("neighborhood", "all");
      params.set("searched", "1");
    } else {
      params.delete("location");
      const remaining = resolveActivityFilters(
        Object.fromEntries(params.entries()),
        { defaultType: "all", defaultNeighborhood: "all" }
      );
      const hasOtherFilters =
        Boolean(remaining.search.trim()) ||
        remaining.ages.length > 0 ||
        remaining.days.length > 0 ||
        remaining.startTimes.length > 0 ||
        Boolean(remaining.whenPreset) ||
        remaining.categories.length > 0 ||
        remaining.subcategories.length > 0 ||
        remaining.activityTypes.length > 0 ||
        remaining.prices.length > 0 ||
        remaining.settings.length > 0 ||
        remaining.freeAdmission ||
        remaining.openNow;
      if (!hasOtherFilters) {
        params.delete("searched");
        params.delete("neighborhood");
      }
    }

    const qs = params.toString();
    const href = qs ? `/?${qs}` : "/";
    setOpen(false);
    startTransition(() => {
      router.push(href, { scroll: false });
    });
  };

  const previewLocationLabel =
    urlBands.length === 0
      ? "Upper West Side · 59th–110th"
      : urlBands.length === 1
        ? `UWS · ${
            LOCATION_BANDS.find((band) => band.id === urlBands[0])?.label ??
            urlBands[0]
          }`
        : `UWS · ${urlBands.length} areas`;

  const applyLabel =
    selectedBands.length === 0
      ? urlBands.length > 0
        ? "Show entire UWS"
        : "Browse entire UWS"
      : selectedBands.length === 1
        ? `Show ${
            LOCATION_BANDS.find((band) => band.id === selectedBands[0])
              ?.label ?? selectedBands[0]
          } activities`
        : `Show ${selectedBands.length} UWS areas`;

  return (
    <div className="md:hidden">
      <button
        type="button"
        onClick={handleOpen}
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-label="Open interactive Upper West Side map"
        style={{ animationDelay: "80ms" }}
        className="animate-soft-pop sketch-card sketch-card-hover group relative block h-[5.75rem] w-full overflow-hidden bg-[#F3ECE0] text-left transition active:scale-[0.99]"
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={mapSrc}
          alt="Watercolor map of the Upper West Side"
          className="absolute inset-0 h-full w-full object-cover object-[50%_46%] transition-transform duration-300 group-hover:scale-[1.02]"
          decoding="async"
        />
        <div
          className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#292336]/22 via-transparent to-transparent"
          aria-hidden
        />
        <div className="relative z-[2] flex h-full items-end justify-between gap-2 p-2.5">
          <span className="inline-flex min-w-0 items-center gap-1.5 rounded-full border border-[#EAE1D4]/90 bg-[#FEFDFB]/95 px-2.5 py-1 text-[11.5px] font-bold text-[#292336] shadow-[0_2px_8px_rgba(41,35,54,0.1)] backdrop-blur-[2px]">
            <HandDrawnIcon name="pin" className="h-3.5 w-3.5 shrink-0" />
            <span className="truncate">{previewLocationLabel}</span>
          </span>
          <span className="sketch-pill-gold inline-flex shrink-0 items-center gap-1 bg-[#FFEEAE]/95 px-3 py-1 text-[11.5px] font-bold text-[#292336] shadow-[0_2px_8px_rgba(41,35,54,0.1)] backdrop-blur-[2px]">
            <span>Explore map</span>
            <HandDrawnIcon
              name="arrow-right"
              className="h-3.5 w-3.5 shrink-0"
            />
          </span>
        </div>
      </button>

      {open && typeof document !== "undefined"
        ? createPortal(
            <div
              className="fixed inset-0 z-[70] flex flex-col justify-end md:hidden"
              role="dialog"
              aria-modal="true"
              aria-labelledby="mobile-uws-map-title"
            >
              <div
                className="animate-sheet-backdrop absolute inset-0 bg-[#292336]/45 backdrop-blur-[1.5px]"
                onClick={handleClose}
                aria-hidden
              />

              <div className="animate-sheet-up relative flex max-h-[90dvh] w-full flex-col rounded-t-[28px] bg-[#FAF7F2] shadow-[0_-12px_40px_rgba(41,35,54,0.2)]">
                <div className="flex justify-center pt-3 pb-1">
                  <div
                    className="h-1 w-10 rounded-full bg-[#D8D0C4]"
                    aria-hidden
                  />
                </div>

                <div className="flex items-start justify-between gap-3 border-b border-[#EAE1D4]/70 px-5 pb-3 pt-1">
                  <div>
                    <h2
                      id="mobile-uws-map-title"
                      className="font-heading text-[19px] font-extrabold tracking-tight text-[#292336]"
                    >
                      Upper West Side map
                    </h2>
                    <p className="mt-0.5 text-[12.5px] font-medium text-[#6B6578]">
                      Tap a street band to filter nearby activities
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={handleClose}
                    aria-label="Close map"
                    className="-mr-1.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-[#292336]/75 transition-colors hover:bg-[#EFEAE0] hover:text-[#292336]"
                  >
                    <X className="h-5 w-5" strokeWidth={2.25} />
                  </button>
                </div>

                <div className="flex-1 overflow-y-auto overscroll-contain px-5 py-4">
                  <div className="sketch-card relative mx-auto aspect-square w-full max-w-[20.5rem] overflow-hidden bg-[#F3ECE0]">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={mapSrc}
                      alt="Watercolor map of the Upper West Side from 59th to 110th Street"
                      className="absolute inset-0 h-full w-full object-cover"
                      decoding="async"
                    />

                    {/* Subtle landmark orientation tags */}
                    <span
                      className="pointer-events-none absolute left-2 top-2.5 rounded-full bg-[#FEFDFB]/85 px-2 py-0.5 text-[10px] font-bold tracking-wide text-[#292336]/80 backdrop-blur-[2px]"
                      aria-hidden
                    >
                      Hudson
                    </span>
                    <span
                      className="pointer-events-none absolute right-2 top-2.5 rounded-full bg-[#FEFDFB]/85 px-2 py-0.5 text-[10px] font-bold tracking-wide text-[#292336]/80 backdrop-blur-[2px]"
                      aria-hidden
                    >
                      Central Park
                    </span>

                    {/* Interactive UWS street bands overlaid north-to-south along the UWS grid */}
                    <div
                      className="absolute inset-y-2 left-[24%] right-[40%] z-[2] grid grid-rows-5 gap-1"
                      role="group"
                      aria-label="Upper West Side street bands"
                    >
                      {MAP_BANDS_NORTH_TO_SOUTH.map((band) => {
                        const active = selectedBands.includes(band.id);
                        return (
                          <button
                            key={band.id}
                            type="button"
                            aria-pressed={active}
                            onClick={() => toggleBand(band.id)}
                            className={`flex items-center justify-center rounded-xl transition ${
                              active
                                ? "bg-[#FFEEAE]/55 ring-2 ring-[#292336]/75"
                                : "bg-transparent hover:bg-[#FEFDFB]/25 active:bg-[#FFEEAE]/40"
                            }`}
                          >
                            <span
                              className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold shadow-[0_1px_5px_rgba(41,35,54,0.16)] transition ${
                                active
                                  ? "bg-[#292336] text-white"
                                  : "border border-[#EAE1D4]/90 bg-[#FEFDFB]/92 text-[#292336]"
                              }`}
                            >
                              {band.label}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="mt-4 flex flex-wrap justify-center gap-1.5">
                    <button
                      type="button"
                      aria-pressed={selectedBands.length === 0}
                      onClick={() => setSelectedBands([])}
                      className={`px-3 py-1.5 text-[12px] font-bold transition ${
                        selectedBands.length === 0
                          ? "sketch-pill-active bg-[#292336] text-white"
                          : "sketch-pill bg-white text-[#292336]"
                      }`}
                    >
                      Entire UWS
                    </button>
                    {LOCATION_BANDS.map((band) => {
                      const active = selectedBands.includes(band.id);
                      return (
                        <button
                          key={band.id}
                          type="button"
                          aria-pressed={active}
                          onClick={() => toggleBand(band.id)}
                          className={`px-3 py-1.5 text-[12px] font-bold transition ${
                            active
                              ? "sketch-pill-active bg-[#292336] text-white"
                              : "sketch-pill bg-white text-[#292336]"
                          }`}
                        >
                          {band.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="flex items-center justify-between gap-3 border-t border-[#EAE1D4]/70 bg-[#FAF7F2] px-5 pt-3.5 pb-[max(1rem,env(safe-area-inset-bottom))]">
                  <button
                    type="button"
                    disabled={selectedBands.length === 0}
                    onClick={() => setSelectedBands([])}
                    className="px-2 py-2.5 text-[14px] font-semibold text-[#292336] transition-opacity hover:opacity-75 disabled:cursor-not-allowed disabled:opacity-35"
                  >
                    Clear
                  </button>
                  <button
                    type="button"
                    onClick={() => applySelection(selectedBands)}
                    className="flex-1 rounded-full bg-[#292336] px-5 py-3 text-center text-[14px] font-bold text-white shadow-[0_2px_10px_rgba(41,35,54,0.2)] transition active:scale-[0.99]"
                  >
                    {applyLabel}
                  </button>
                </div>
              </div>
            </div>,
            document.body
          )
        : null}
    </div>
  );
}
