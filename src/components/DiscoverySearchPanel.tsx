"use client";

import {
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  useTransition,
} from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import {
  ChevronDown,
  SlidersHorizontal,
  X,
} from "lucide-react";
import HandDrawnIcon from "@/components/HandDrawnIcon";
import { formatFilterAgeNumber } from "@/lib/age-format";
import { CATEGORIES } from "@/lib/data";
import { LOCATION_BANDS } from "@/lib/location-bands";
import {
  encodeFilterList,
  emptyExtendedFilters,
  resolveActivityFilters,
  type ActivityFilters,
} from "@/lib/activity-filters";
import {
  ACCESSIBILITY_OPTIONS,
  AMENITY_OPTIONS,
  CAREGIVER_OPTIONS,
  COMMITMENT_OPTIONS,
  CONTEXTUAL_FILTERS_BY_FOCUS,
  DAY_SHORT_LABELS,
  DURATION_OPTIONS,
  KID_FEATURE_OPTIONS,
  LOOKING_FOR_OPTIONS,
  PRICE_OPTIONS,
  REGISTRATION_OPTIONS,
  SCHOOL_BREAK_OPTIONS,
  SCHOOL_PICKUP_OPTIONS,
  SEASON_OPTIONS,
  SETTING_OPTIONS,
  SKILL_LEVEL_OPTIONS,
  TIME_OF_DAY_OPTIONS,
  VENUE_TYPE_OPTIONS,
  WHEN_PRESET_OPTIONS,
  type LookingFor,
  type PriceBucket,
  type TimeOfDayBucket,
  type WhenPreset,
} from "@/lib/filter-options";

const AGE_OPTIONS = Array.from({ length: 19 }, (_, age) => ({
  value: String(age),
  label: formatFilterAgeNumber(age),
}));

type PanelKey =
  | "age"
  | "when"
  | "time"
  | "location"
  | "category"
  | "more"
  | null;

type Props = {
  resultsPath?: string;
  defaultType?: string;
};

function minutesToLabel(mins: number): string {
  const h24 = Math.floor(mins / 60);
  const m = mins % 60;
  const ampm = h24 >= 12 ? "PM" : "AM";
  const h = h24 % 12 === 0 ? 12 : h24 % 12;
  return `${h}:${String(m).padStart(2, "0")} ${ampm}`;
}

function labelToMinutes(raw: string): number | null {
  const m = raw.trim().match(/^(\d{1,2}):(\d{2})\s*([AaPp][Mm])$/);
  if (!m) return null;
  let h = Number(m[1]);
  const min = Number(m[2]);
  const mer = m[3].toLowerCase();
  if (mer === "pm" && h < 12) h += 12;
  if (mer === "am" && h === 12) h = 0;
  return h * 60 + min;
}

function toggleValue(list: string[], value: string): string[] {
  return list.includes(value)
    ? list.filter((v) => v !== value)
    : [...list, value];
}

function summaryLabel(
  selected: string[],
  empty: string,
  resolve?: (v: string) => string
): string {
  if (selected.length === 0) return empty;
  if (selected.length === 1) {
    return resolve ? resolve(selected[0]) : selected[0];
  }
  return `${selected.length} selected`;
}

export default function DiscoverySearchPanel({
  resultsPath = "/",
  defaultType = "all",
}: Props) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [isPending, startTransition] = useTransition();
  const fromUrl = resolveActivityFilters(
    Object.fromEntries(searchParams.entries()),
    { defaultType, defaultNeighborhood: "all" }
  );
  const urlKey = searchParams.toString();

  const [draft, setDraft] = useState<ActivityFilters>(fromUrl);
  const [prevUrlKey, setPrevUrlKey] = useState(urlKey);
  const [openPanel, setOpenPanel] = useState<PanelKey>(null);
  const [moreOpen, setMoreOpen] = useState(false);
  const rootRef = useRef<HTMLElement>(null);
  const baseId = useId();

  if (urlKey !== prevUrlKey) {
    setPrevUrlKey(urlKey);
    setDraft(fromUrl);
  }

  useEffect(() => {
    if (!openPanel && !moreOpen) return;
    const onDoc = (e: MouseEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) {
        setOpenPanel(null);
      }
    };
    document.addEventListener("mousedown", onDoc);
    return () => document.removeEventListener("mousedown", onDoc);
  }, [openPanel, moreOpen]);

  const patchDraft = useCallback((patch: Partial<ActivityFilters>) => {
    setDraft((prev) => {
      const next = { ...prev, ...patch };
      if (patch.categories) next.category = patch.categories[0] ?? "all";
      if (patch.ages) next.age = patch.ages.length === 1 ? patch.ages[0] : null;
      if (patch.days) next.day = patch.days[0] ?? "all";
      if (patch.startTimes) next.startTime = patch.startTimes[0] ?? "all";
      if (patch.locationBands) {
        next.locationBand = patch.locationBands[0] ?? "all";
      }
      if (patch.activityTypes) {
        next.activityType = patch.activityTypes[0] ?? defaultType;
      }
      return next;
    });
  }, [defaultType]);

  const writeUrl = useCallback(
    (next: ActivityFilters) => {
      const params = new URLSearchParams();
      const setList = (key: string, values: string[]) => {
        const encoded = encodeFilterList(values);
        if (encoded) params.set(key, encoded);
      };

      if (next.search.trim()) params.set("search", next.search.trim());
      if (next.lookingFor !== "everything") params.set("looking", next.lookingFor);
      setList("category", next.categories);
      setList("subcategory", next.subcategories);
      setList("day", next.days);
      setList(
        "time",
        next.startTimes.map(String).filter((t) => t !== "2-5pm" && t !== "5pm-plus")
      );
      // Keep legacy time ids if present
      if (next.startTimes.some((t) => t === "2-5pm" || t === "5pm-plus")) {
        setList("time", next.startTimes);
      }
      setList("month", next.months);
      setList("location", next.locationBands);
      setList("age", next.ages.map(String));
      setList("price", next.prices);
      setList("registration", next.registrations);
      setList("commitment", next.commitments);
      setList("caregiver", next.caregivers);
      setList("pickup", next.schoolPickups);
      setList("duration", next.durations);
      setList("accessibility", next.accessibility);
      setList("amenity", next.amenities);
      setList("kidFeature", next.kidFeatures);
      setList("season", next.seasons);
      setList("breaks", next.schoolBreaks);
      setList("skill", next.skillLevels);
      setList("setting", next.settings);
      setList("venue", next.venueTypes);
      if (next.whenPreset) params.set("when", next.whenPreset);
      if (next.dateFrom) params.set("dateFrom", next.dateFrom);
      if (next.dateTo) params.set("dateTo", next.dateTo);
      if (next.customTimeFrom != null) {
        params.set("timeFrom", String(next.customTimeFrom));
      }
      if (next.customTimeTo != null) {
        params.set("timeTo", String(next.customTimeTo));
      }
      if (next.openNow) params.set("openNow", "1");
      if (next.freeAdmission) params.set("free", "1");

      const types =
        next.activityTypes.length > 0
          ? next.activityTypes
          : next.activityType !== "all"
            ? [next.activityType]
            : [];
      if (!(types.length === 1 && types[0] === defaultType) && types.length) {
        setList("type", types);
      }
      setList("schedule", next.schedulePatterns);
      if (next.sort && next.sort !== "default") params.set("sort", next.sort);
      params.set("neighborhood", "all");

      const qs = params.toString();
      const target = resultsPath === pathname ? pathname : resultsPath;
      startTransition(() => {
        router.replace(qs ? `${target}?${qs}#programs` : `${target}#programs`, {
          scroll: false,
        });
      });
      requestAnimationFrame(() => {
        document.getElementById("programs")?.scrollIntoView({
          behavior: "smooth",
          block: "start",
        });
      });
    },
    [defaultType, pathname, resultsPath, router]
  );

  const showResults = () => {
    setOpenPanel(null);
    setMoreOpen(false);
    writeUrl(draft);
  };

  const clearAll = () => {
    const cleared: ActivityFilters = {
      ...fromUrl,
      ...emptyExtendedFilters(),
      search: "",
      categories: [],
      subcategories: [],
      neighborhood: "all",
      locationBands: [],
      activityTypes: defaultType !== "all" ? [defaultType] : [],
      schedulePatterns: [],
      ages: [],
      days: [],
      startTimes: [],
      months: [],
      sort: "default",
      category: "all",
      subcategory: "all",
      locationBand: "all",
      activityType: defaultType,
      schedulePattern: "all",
      day: "all",
      startTime: "all",
      month: "all",
      age: null,
      ageMin: null,
      ageMax: null,
    };
    setDraft(cleared);
    writeUrl(cleared);
  };

  const agesSelected = draft.ages.map(String);
  const whenLabel = draft.whenPreset
    ? WHEN_PRESET_OPTIONS.find((o) => o.id === draft.whenPreset)?.label ??
      "Custom"
    : draft.days.length > 0
      ? summaryLabel(draft.days, "Any date", (d) => d.slice(0, 3))
      : "Any date";
  const timeLabel =
    draft.startTimes.length > 0
      ? summaryLabel(
          draft.startTimes,
          "Any time",
          (id) => TIME_OF_DAY_OPTIONS.find((o) => o.id === id)?.label ?? id
        )
      : draft.customTimeFrom != null && draft.customTimeTo != null
        ? `${minutesToLabel(draft.customTimeFrom)}–${minutesToLabel(draft.customTimeTo)}`
        : "Any time";

  const contextualFocus = useMemo(() => {
    const types = draft.activityTypes.map((t) => t.toLowerCase());
    const cats = draft.categories.map((c) => c.toLowerCase());
    if (
      types.includes("afterschool program") ||
      cats.includes("afterschool care")
    ) {
      return "afterschool" as const;
    }
    if (types.includes("camp")) return "camps" as const;
    if (draft.lookingFor === "places") return "places" as const;
    if (
      types.includes("class") ||
      types.includes("weekly class") ||
      types.includes("drop-in class")
    ) {
      return "classes" as const;
    }
    return null;
  }, [draft.activityTypes, draft.categories, draft.lookingFor]);

  const moreFilterCount =
    draft.prices.length +
    draft.registrations.length +
    draft.commitments.length +
    draft.caregivers.length +
    draft.schoolPickups.length +
    draft.durations.length +
    draft.accessibility.length +
    draft.amenities.length +
    draft.kidFeatures.length +
    draft.seasons.length +
    draft.schoolBreaks.length +
    draft.skillLevels.length +
    draft.settings.length +
    draft.venueTypes.length +
    (draft.openNow ? 1 : 0) +
    (draft.freeAdmission ? 1 : 0);

  const filterTiles: {
    key: Exclude<PanelKey, null>;
    label: string;
    value: string;
    icon: React.ReactNode;
  }[] = [
    {
      key: "age",
      label: "age",
      value: summaryLabel(agesSelected, "age"),
      icon: <HandDrawnIcon name="person" className="h-4 w-4 shrink-0" />,
    },
    {
      key: "when",
      label: "Date",
      value: whenLabel,
      icon: <HandDrawnIcon name="calendar" className="h-4 w-4 shrink-0" />,
    },
    {
      key: "time",
      label: "Time",
      value: timeLabel,
      icon: <HandDrawnIcon name="clock" className="h-4 w-4 shrink-0" />,
    },
    {
      key: "location",
      label: "Where",
      value: summaryLabel(
        draft.locationBands,
        "Anywhere",
        (id) => LOCATION_BANDS.find((b) => b.id === id)?.label ?? id
      ),
      icon: <HandDrawnIcon name="pin" className="h-4 w-4 shrink-0" />,
    },
    {
      key: "category",
      label: "Category",
      value: summaryLabel(draft.categories, "All categories"),
      icon: <HandDrawnIcon name="star" className="h-4 w-4 shrink-0" />,
    },
    {
      key: "more",
      label: "More",
      value: moreFilterCount > 0 ? `${moreFilterCount} selected` : "Filters",
      icon: <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden />,
    },
  ];

  return (
    <section
      ref={rootRef}
      className={`mx-auto max-w-6xl px-5 md:px-6 ${isPending ? "opacity-90" : ""}`}
      aria-label="Filter programs"
    >
      <div className="rounded-[1.35rem] border border-[#EAE1D4]/70 bg-[#FFFCF7] px-4 py-4 shadow-[0_6px_18px_rgba(41,35,54,0.03)] sm:px-5 sm:py-[1.1rem]">
        {/* Looking for tabs */}
        <div
          className="flex gap-5 border-b border-[#EAE1D4]/70"
          role="tablist"
          aria-label="Looking for"
        >
          {LOOKING_FOR_OPTIONS.map((opt) => {
            const active = draft.lookingFor === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() =>
                  patchDraft({ lookingFor: opt.id as LookingFor })
                }
                className={`relative pb-2.5 text-sm font-bold transition-colors ${
                  active
                    ? "text-[#292336]"
                    : "text-[#8A8494] hover:text-[#292336] hover:underline hover:decoration-[#FFD333] hover:decoration-2"
                }`}
              >
                {opt.label}
                {active && (
                  <span className="absolute inset-x-0 -bottom-px h-0.5 rounded-full bg-[#292336]" />
                )}
              </button>
            );
          })}
        </div>

        {/* Primary filter bar: Age / Date / Time / Where / Category / More */}
        <div className="relative mt-3.5 overflow-visible rounded-[1.1rem] border border-[#EAE1D4]/70 bg-white">
          <div className="grid grid-cols-2 divide-y divide-[#EFE9DF] sm:grid-cols-3 lg:grid-cols-6 lg:divide-x lg:divide-y-0">
          {filterTiles.map((tile) => {
            const open =
              tile.key === "more" ? moreOpen : openPanel === tile.key;
            return (
              <div key={tile.key} className="relative min-w-0">
                <button
                  type="button"
                  aria-expanded={open}
                  aria-controls={`${baseId}-${tile.key}`}
                  onClick={() => {
                    if (tile.key === "more") {
                      setOpenPanel(null);
                      setMoreOpen((v) => !v);
                      return;
                    }
                    setMoreOpen(false);
                    setOpenPanel((prev) =>
                      prev === tile.key ? null : tile.key
                    );
                  }}
                  className={`group flex w-full items-center gap-2 px-3 py-3 text-left transition-colors hover:bg-[#FFD333] hover:text-[#292336] ${
                    open ? "bg-[#FAF7F2]" : "bg-white"
                  }`}
                >
                  <span className="flex h-[1.75rem] w-[1.75rem] flex-shrink-0 items-center justify-center rounded-[0.5rem] bg-[#FFF4E0] text-[#D9820B]">
                    {tile.icon}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-[10px] font-bold uppercase tracking-[0.06em] text-[#8A8494] group-hover:text-[#292336]">
                      {tile.label}
                    </span>
                    <span className="mt-px block truncate text-[0.8125rem] font-bold text-[#292336] group-hover:text-[#292336]">
                      {tile.value}
                    </span>
                  </span>
                  <ChevronDown
                    className={`h-3.5 w-3.5 flex-shrink-0 text-[#8A8494] transition-transform group-hover:text-[#292336] ${
                      open ? "rotate-180" : ""
                    }`}
                    aria-hidden
                  />
                </button>

                {open && tile.key !== "more" && (
                  <div
                    id={`${baseId}-${tile.key}`}
                    className="absolute left-0 right-0 z-40 mt-2 max-h-80 overflow-auto rounded-2xl border border-[#EAE1D4]/70 bg-white p-3 shadow-xl lg:min-w-[16rem]"
                  >
                    {tile.key === "age" && (
                      <div className="flex flex-wrap gap-2">
                        {AGE_OPTIONS.map((opt) => {
                          const active = agesSelected.includes(opt.value);
                          return (
                            <button
                              key={opt.value}
                              type="button"
                              onClick={() => {
                                const next = toggleValue(
                                  agesSelected,
                                  opt.value
                                ).map(Number);
                                patchDraft({ ages: next });
                              }}
                              className={`rounded-full border px-3 py-1.5 text-sm font-semibold ${
                                active
                                  ? "border-[#292336] bg-[#292336] text-white"
                                  : "border-[#EAE1D4]/70 bg-[#FAF7F2] text-[#292336]"
                              }`}
                            >
                              {opt.label}
                            </button>
                          );
                        })}
                      </div>
                    )}

                    {tile.key === "when" && (
                      <div className="space-y-4">
                        <div className="space-y-1.5">
                          {WHEN_PRESET_OPTIONS.map((opt) => {
                            const active = draft.whenPreset === opt.id;
                            return (
                              <label
                                key={opt.id}
                                className="group flex cursor-pointer items-center gap-2.5 rounded-xl px-2 py-1.5 hover:bg-[#FFD333] hover:text-[#292336]"
                              >
                                <input
                                  type="radio"
                                  name={`${baseId}-when`}
                                  checked={active}
                                  onChange={() =>
                                    patchDraft({
                                      whenPreset: opt.id as WhenPreset,
                                      days:
                                        opt.id === "custom" ? draft.days : [],
                                    })
                                  }
                                  className="accent-[#292336]"
                                />
                                <span className="text-sm font-medium text-[#292336] group-hover:text-[#292336]">
                                  {opt.label}
                                </span>
                              </label>
                            );
                          })}
                          <button
                            type="button"
                            onClick={() =>
                              patchDraft({ whenPreset: "", days: [] })
                            }
                            className="px-2 text-xs font-semibold text-[#6B6578] underline"
                          >
                            Clear date
                          </button>
                        </div>
                        {draft.whenPreset === "custom" && (
                          <div className="grid grid-cols-2 gap-2 border-t border-[#EFE9DF] pt-3">
                            <label className="text-xs font-semibold text-[#6B6578]">
                              From
                              <input
                                type="date"
                                value={draft.dateFrom}
                                onChange={(e) =>
                                  patchDraft({ dateFrom: e.target.value })
                                }
                                className="mt-1 w-full rounded-xl border border-[#EAE1D4]/70 px-2.5 py-2 text-sm"
                              />
                            </label>
                            <label className="text-xs font-semibold text-[#6B6578]">
                              To
                              <input
                                type="date"
                                value={draft.dateTo}
                                onChange={(e) =>
                                  patchDraft({ dateTo: e.target.value })
                                }
                                className="mt-1 w-full rounded-xl border border-[#EAE1D4]/70 px-2.5 py-2 text-sm"
                              />
                            </label>
                          </div>
                        )}
                        <div className="border-t border-[#EFE9DF] pt-3">
                          <p className="mb-2 text-xs font-bold uppercase tracking-wide text-[#8A8494]">
                            Recurring days
                          </p>
                          <div className="grid grid-cols-4 gap-2">
                            {DAY_SHORT_LABELS.map((d) => {
                              const active = draft.days.includes(d.id);
                              return (
                                <button
                                  key={d.id}
                                  type="button"
                                  onClick={() =>
                                    patchDraft({
                                      days: toggleValue(draft.days, d.id),
                                      whenPreset: draft.whenPreset || "",
                                    })
                                  }
                                  className={`rounded-xl border px-2 py-2 text-sm font-semibold ${
                                    active
                                      ? "border-[#292336] bg-[#292336] text-white"
                                      : "border-[#EAE1D4]/70 bg-[#FAF7F2] text-[#292336]"
                                  }`}
                                >
                                  {d.short}
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      </div>
                    )}

                    {tile.key === "time" && (
                      <div className="space-y-4">
                        <div className="space-y-1.5">
                          {TIME_OF_DAY_OPTIONS.map((opt) => {
                            const active = draft.startTimes.includes(
                              opt.id as TimeOfDayBucket
                            );
                            return (
                              <label
                                key={opt.id}
                                className="group flex cursor-pointer items-start gap-2.5 rounded-xl px-2 py-1.5 hover:bg-[#FFD333] hover:text-[#292336]"
                              >
                                <input
                                  type="checkbox"
                                  checked={active}
                                  onChange={() =>
                                    patchDraft({
                                      startTimes: toggleValue(
                                        draft.startTimes,
                                        opt.id
                                      ) as ActivityFilters["startTimes"],
                                      customTimeFrom: null,
                                      customTimeTo: null,
                                    })
                                  }
                                  className="mt-1 accent-[#292336]"
                                />
                                <span>
                                  <span className="block text-sm font-semibold text-[#292336] group-hover:text-[#292336]">
                                    {opt.label}
                                  </span>
                                  <span className="block text-xs text-[#8A8494] group-hover:text-[#292336]">
                                    {opt.hint}
                                  </span>
                                </span>
                              </label>
                            );
                          })}
                        </div>
                        <div className="border-t border-[#EFE9DF] pt-3">
                          <p className="mb-2 text-xs font-bold uppercase tracking-wide text-[#8A8494]">
                            Custom time
                          </p>
                          <div className="grid grid-cols-2 gap-2">
                            <label className="text-xs font-semibold text-[#6B6578]">
                              From
                              <input
                                type="text"
                                placeholder="2:00 PM"
                                defaultValue={
                                  draft.customTimeFrom != null
                                    ? minutesToLabel(draft.customTimeFrom)
                                    : ""
                                }
                                onBlur={(e) => {
                                  const mins = labelToMinutes(e.target.value);
                                  if (mins != null) {
                                    patchDraft({
                                      customTimeFrom: mins,
                                      startTimes: [],
                                    });
                                  }
                                }}
                                className="mt-1 w-full rounded-full border border-[#EAE1D4]/70 px-3 py-2 text-sm"
                              />
                            </label>
                            <label className="text-xs font-semibold text-[#6B6578]">
                              To
                              <input
                                type="text"
                                placeholder="5:00 PM"
                                defaultValue={
                                  draft.customTimeTo != null
                                    ? minutesToLabel(draft.customTimeTo)
                                    : ""
                                }
                                onBlur={(e) => {
                                  const mins = labelToMinutes(e.target.value);
                                  if (mins != null) {
                                    patchDraft({
                                      customTimeTo: mins,
                                      startTimes: [],
                                    });
                                  }
                                }}
                                className="mt-1 w-full rounded-full border border-[#EAE1D4]/70 px-3 py-2 text-sm"
                              />
                            </label>
                          </div>
                        </div>
                      </div>
                    )}

                    {tile.key === "location" && (
                      <div className="space-y-1.5">
                        {LOCATION_BANDS.map((band) => {
                          const active = draft.locationBands.includes(band.id);
                          return (
                            <button
                              key={band.id}
                              type="button"
                              onClick={() =>
                                patchDraft({
                                  locationBands: toggleValue(
                                    draft.locationBands,
                                    band.id
                                  ),
                                })
                              }
                              className={`flex w-full items-center justify-between rounded-xl px-3 py-2 text-left text-sm font-semibold ${
                                active
                                  ? "bg-[#292336] text-white"
                                  : "text-[#292336] hover:bg-[#FFD333] hover:text-[#292336]"
                              }`}
                            >
                              {band.label}
                            </button>
                          );
                        })}
                      </div>
                    )}

                    {tile.key === "category" && (
                      <div className="space-y-1.5">
                        {CATEGORIES.map((cat) => {
                          const active = draft.categories.includes(cat);
                          return (
                            <button
                              key={cat}
                              type="button"
                              onClick={() =>
                                patchDraft({
                                  categories: toggleValue(
                                    draft.categories,
                                    cat
                                  ),
                                })
                              }
                              className={`flex w-full items-center justify-between rounded-xl px-3 py-2 text-left text-sm font-semibold ${
                                active
                                  ? "bg-[#292336] text-white"
                                  : "text-[#292336] hover:bg-[#FFD333] hover:text-[#292336]"
                              }`}
                            >
                              {cat}
                            </button>
                          );
                        })}
                      </div>
                    )}

                  </div>
                )}
              </div>
            );
          })}
          </div>
        </div>

        {/* More filters (Price + extras) */}
        {moreOpen && (
          <div
            id={`${baseId}-more`}
            className="mt-3 rounded-2xl border border-[#EAE1D4]/70 bg-white p-4"
          >
            <div className="mb-3 flex items-center justify-between">
              <h3 className="text-sm font-bold text-[#292336]">More filters</h3>
              <button
                type="button"
                onClick={() => setMoreOpen(false)}
                className="rounded-full p-1 text-[#8A8494] hover:bg-[#FFD333] hover:text-[#292336]"
                aria-label="Close more filters"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {contextualFocus && (
              <div className="mb-4 rounded-xl border border-[#F0E6D4] bg-[#FFF9F0] px-3 py-2.5">
                <p className="text-[11px] font-bold uppercase tracking-wide text-[#B86E08]">
                  Additional relevant filters
                </p>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {CONTEXTUAL_FILTERS_BY_FOCUS[contextualFocus].map((label) => (
                    <span
                      key={label}
                      className="rounded-full border border-[#EAE1D4]/70 bg-white px-2.5 py-1 text-[11px] font-semibold text-[#292336]"
                    >
                      {label}
                    </span>
                  ))}
                </div>
              </div>
            )}

            <MoreFilterGroup
              label="Price"
              options={PRICE_OPTIONS.map((o) => o.label)}
              selected={draft.prices.map(
                (id) => PRICE_OPTIONS.find((o) => o.id === id)?.label ?? id
              )}
              onChange={(labels) =>
                patchDraft({
                  prices: labels
                    .map(
                      (label) =>
                        PRICE_OPTIONS.find((o) => o.label === label)?.id
                    )
                    .filter(Boolean) as PriceBucket[],
                })
              }
            />
            <MoreFilterGroup
              label="Registration"
              options={[...REGISTRATION_OPTIONS]}
              selected={draft.registrations}
              onChange={(registrations) => patchDraft({ registrations })}
            />
            <MoreFilterGroup
              label="Commitment"
              options={[...COMMITMENT_OPTIONS]}
              selected={draft.commitments}
              onChange={(commitments) => patchDraft({ commitments })}
            />
            <MoreFilterGroup
              label="Caregiver Participation"
              options={[...CAREGIVER_OPTIONS]}
              selected={draft.caregivers}
              onChange={(caregivers) => patchDraft({ caregivers })}
            />
            <MoreFilterGroup
              label="School Pickup"
              options={[...SCHOOL_PICKUP_OPTIONS]}
              selected={draft.schoolPickups}
              onChange={(schoolPickups) => patchDraft({ schoolPickups })}
            />
            <MoreFilterGroup
              label="Duration"
              options={DURATION_OPTIONS.map((o) => o.label)}
              selected={draft.durations.map(
                (id) =>
                  DURATION_OPTIONS.find((o) => o.id === id)?.label ?? id
              )}
              onChange={(labels) =>
                patchDraft({
                  durations: labels
                    .map(
                      (label) =>
                        DURATION_OPTIONS.find((o) => o.label === label)?.id
                    )
                    .filter(Boolean) as ActivityFilters["durations"],
                })
              }
            />
            <MoreFilterGroup
              label="Accessibility"
              options={[...ACCESSIBILITY_OPTIONS]}
              selected={draft.accessibility}
              onChange={(accessibility) => patchDraft({ accessibility })}
            />
            <MoreFilterGroup
              label="Amenities"
              options={[...AMENITY_OPTIONS]}
              selected={draft.amenities}
              onChange={(amenities) => patchDraft({ amenities })}
            />
            <MoreFilterGroup
              label="Kid-Friendly Features"
              options={[...KID_FEATURE_OPTIONS]}
              selected={draft.kidFeatures}
              onChange={(kidFeatures) => patchDraft({ kidFeatures })}
            />
            <MoreFilterGroup
              label="Season"
              options={[...SEASON_OPTIONS]}
              selected={draft.seasons}
              onChange={(seasons) => patchDraft({ seasons })}
            />
            <MoreFilterGroup
              label="School Breaks & Holidays"
              options={[...SCHOOL_BREAK_OPTIONS]}
              selected={draft.schoolBreaks}
              onChange={(schoolBreaks) => patchDraft({ schoolBreaks })}
            />
            <MoreFilterGroup
              label="Skill Level"
              options={[...SKILL_LEVEL_OPTIONS]}
              selected={draft.skillLevels}
              onChange={(skillLevels) => patchDraft({ skillLevels })}
            />
            <MoreFilterGroup
              label="Setting"
              options={[...SETTING_OPTIONS]}
              selected={draft.settings}
              onChange={(settings) => patchDraft({ settings })}
            />
            <MoreFilterGroup
              label="Venue Type"
              options={[...VENUE_TYPE_OPTIONS]}
              selected={draft.venueTypes}
              onChange={(venueTypes) => patchDraft({ venueTypes })}
            />

            <div className="mt-3 flex flex-wrap gap-2">
              <label className="inline-flex items-center gap-2 rounded-full border border-[#EAE1D4]/70 bg-[#FAF7F2] px-3 py-1.5 text-sm font-semibold text-[#292336]">
                <input
                  type="checkbox"
                  checked={draft.openNow}
                  onChange={(e) => patchDraft({ openNow: e.target.checked })}
                  className="accent-[#292336]"
                />
                Open Now
              </label>
              <label className="inline-flex items-center gap-2 rounded-full border border-[#EAE1D4]/70 bg-[#FAF7F2] px-3 py-1.5 text-sm font-semibold text-[#292336]">
                <input
                  type="checkbox"
                  checked={draft.freeAdmission}
                  onChange={(e) =>
                    patchDraft({ freeAdmission: e.target.checked })
                  }
                  className="accent-[#292336]"
                />
                Free Admission
              </label>
            </div>
          </div>
        )}

        {/* Footer actions */}
        <div className="mt-3.5 flex flex-wrap items-center justify-end gap-3">
          <button
            type="button"
            onClick={clearAll}
            className="px-2 text-[0.8125rem] font-semibold text-[#6B6578] underline underline-offset-2 hover:text-[#292336] hover:underline hover:decoration-[#FFD333] hover:decoration-2"
          >
            Clear all
          </button>
          <button
            type="button"
            onClick={showResults}
            className="inline-flex items-center justify-center rounded-full bg-[#292336] px-[1.15rem] py-[0.55rem] text-sm font-bold text-white transition-colors hover:bg-[#FFD333] hover:text-[#292336]"
          >
            Show results
          </button>
        </div>
      </div>
    </section>
  );
}

function MoreFilterGroup({
  label,
  options,
  selected,
  onChange,
}: {
  label: string;
  options: string[];
  selected: string[];
  onChange: (next: string[]) => void;
}) {
  return (
    <div className="border-t border-[#EFE9DF] py-3 first:border-t-0 first:pt-0">
      <p className="mb-2 text-xs font-bold uppercase tracking-wide text-[#8A8494]">
        {label}
      </p>
      <div className="flex flex-wrap gap-1.5">
        {options.map((opt) => {
          const active = selected.includes(opt);
          return (
            <button
              key={opt}
              type="button"
              onClick={() => onChange(toggleValue(selected, opt))}
              className={`rounded-full border px-2.5 py-1 text-[12px] font-semibold ${
                active
                  ? "border-[#292336] bg-[#292336] text-white"
                  : "border-[#EAE1D4]/70 bg-[#FAF7F2] text-[#292336]"
              }`}
            >
              {opt}
            </button>
          );
        })}
      </div>
    </div>
  );
}
