"use client";

import { useEffect, useMemo, useState } from "react";
import { ChevronDown, ChevronRight, X } from "lucide-react";
import HandDrawnIcon from "@/components/HandDrawnIcon";
import { CATEGORIES, DAY_OPTIONS, MONTH_OPTIONS } from "@/lib/data";
import { LOCATION_BANDS } from "@/lib/location-bands";
import { subcategoriesPresentOnActivities } from "@/lib/taxonomy";
import { formatFilterAgeNumber } from "@/lib/age-format";
import type { EnrichedActivity } from "@/types";
import {
  type ActivityFilters,
  type StartTimeBucket,
} from "@/lib/activity-filters";
import {
  LOOKING_FOR_OPTIONS,
  TIME_OF_DAY_OPTIONS,
  type LookingFor,
} from "@/lib/filter-options";

const START_TIME_OPTIONS = TIME_OF_DAY_OPTIONS.map((o) => ({
  id: o.id as StartTimeBucket,
  label: o.label,
  hint: o.hint,
}));

const DAY_SHORT_LABELS: Record<string, string> = {
  Monday: "Mon",
  Tuesday: "Tue",
  Wednesday: "Wed",
  Thursday: "Thu",
  Friday: "Fri",
  Saturday: "Sat",
  Sunday: "Sun",
};

const MONTH_SHORT_LABELS: Record<string, string> = {
  January: "Jan",
  February: "Feb",
  March: "Mar",
  April: "Apr",
  May: "May",
  June: "Jun",
  July: "Jul",
  August: "Aug",
  September: "Sep",
  October: "Oct",
  November: "Nov",
  December: "Dec",
};

const YOUNGER_AGES = [0, 1, 2, 3, 4] as const;
const PRIMARY_AGES = [5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18] as const;

type AccordionSection = "location" | "category" | "subcategory" | "month" | null;

type Props = {
  open: boolean;
  onClose: () => void;
  activities: EnrichedActivity[];
  filters: ActivityFilters;
  onUpdate: (
    patchOrUpdater:
      | Partial<ActivityFilters>
      | ((prev: ActivityFilters) => Partial<ActivityFilters>)
  ) => void;
  onClearAll: () => void;
  matchingCount: number;
  itemNoun?: "program" | "activity";
};

export default function MobileFilterSheet({
  open,
  onClose,
  activities,
  filters,
  onUpdate,
  onClearAll,
  matchingCount,
  itemNoun = "program",
}: Props) {
  const [prevOpen, setPrevOpen] = useState(open);
  const [expanded, setExpanded] = useState<AccordionSection>(null);
  const [underFiveOpen, setUnderFiveOpen] = useState(false);
  const [subQuery, setSubQuery] = useState("");

  if (open !== prevOpen) {
    setPrevOpen(open);
    if (open) {
      setSubQuery("");
      setExpanded(
        filters.categories.length > 0 || filters.subcategories.length > 0
          ? "subcategory"
          : null
      );
    }
  }

  useEffect(() => {
    if (!open) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);

    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [open, onClose]);

  const selectedAges = useMemo(() => {
    if (filters.ages.length > 0) return filters.ages;
    if (filters.age !== null) return [filters.age];
    return [];
  }, [filters.ages, filters.age]);

  const hasUnderFiveSelected = selectedAges.some((a) => a < 5);
  const showUnderFiveRow = underFiveOpen || hasUnderFiveSelected;

  const availableSubcategories = useMemo(
    () => subcategoriesPresentOnActivities(activities, filters.categories),
    [activities, filters.categories]
  );

  const filteredSubcategories = useMemo(() => {
    const q = subQuery.trim().toLowerCase();
    if (!q) return availableSubcategories;
    return availableSubcategories.filter((s) => s.toLowerCase().includes(q));
  }, [availableSubcategories, subQuery]);

  if (!open) return null;

  const hasAnyActive =
    filters.days.length > 0 ||
    filters.startTimes.length > 0 ||
    selectedAges.length > 0 ||
    filters.locationBands.length > 0 ||
    filters.categories.length > 0 ||
    filters.subcategories.length > 0 ||
    filters.months.length > 0;

  const toggleDay = (day: string) => {
    onUpdate((prev) => {
      const next = prev.days.includes(day)
        ? prev.days.filter((d) => d !== day)
        : [...prev.days, day];
      return { days: next, day: next[0] ?? "all" };
    });
  };

  const toggleStartTime = (bucket: StartTimeBucket) => {
    onUpdate((prev) => {
      const active = prev.startTimes.includes(bucket);
      const next: StartTimeBucket[] = active ? [] : [bucket];
      return { startTimes: next, startTime: next[0] ?? "all" };
    });
  };

  const toggleAge = (ageVal: number) => {
    onUpdate((prev) => {
      const currentAges =
        prev.ages.length > 0
          ? prev.ages
          : prev.age !== null
            ? [prev.age]
            : [];
      const next = currentAges.includes(ageVal)
        ? currentAges.filter((a) => a !== ageVal)
        : [...currentAges, ageVal].sort((a, b) => a - b);
      return {
        ages: next,
        age: next.length === 1 ? next[0] : null,
        ageMin: null,
        ageMax: null,
      };
    });
  };

  const toggleLocationBand = (bandId: string) => {
    onUpdate((prev) => {
      const next = prev.locationBands.includes(bandId)
        ? prev.locationBands.filter((id) => id !== bandId)
        : [...prev.locationBands, bandId];
      return { locationBands: next, locationBand: next[0] ?? "all" };
    });
  };

  const toggleCategory = (cat: string) => {
    setSubQuery("");
    onUpdate((prev) => {
      const nextCategories = prev.categories.includes(cat)
        ? prev.categories.filter((c) => c !== cat)
        : [...prev.categories, cat];
      const allowedSubs = new Set(
        subcategoriesPresentOnActivities(activities, nextCategories)
      );
      const nextSubcategories = prev.subcategories.filter((s) =>
        allowedSubs.has(s)
      );
      return {
        categories: nextCategories,
        category: nextCategories[0] ?? "all",
        subcategories: nextSubcategories,
        subcategory: nextSubcategories[0] ?? "all",
      };
    });
  };

  const toggleSubcategory = (sub: string) => {
    onUpdate((prev) => {
      const next = prev.subcategories.includes(sub)
        ? prev.subcategories.filter((s) => s !== sub)
        : [...prev.subcategories, sub];
      return { subcategories: next, subcategory: next[0] ?? "all" };
    });
  };

  const toggleMonth = (month: string) => {
    onUpdate((prev) => {
      const next = prev.months.includes(month)
        ? prev.months.filter((m) => m !== month)
        : [...prev.months, month];
      return { months: next, month: next[0] ?? "all" };
    });
  };

  const handleClearAll = () => {
    setSubQuery("");
    onClearAll();
  };

  const locationSummary =
    filters.locationBands.length === 0
      ? "Entire UWS"
      : filters.locationBands.length === 1
        ? LOCATION_BANDS.find((b) => b.id === filters.locationBands[0])
            ?.label ?? filters.locationBands[0]
        : `${filters.locationBands.length} areas`;

  const categorySummary =
    filters.categories.length === 0
      ? "All categories"
      : filters.categories.length === 1
        ? filters.categories[0]
        : `${filters.categories.length} selected`;

  const subcategorySummary =
    filters.subcategories.length === 0
      ? "All subcategories"
      : filters.subcategories.length === 1
        ? filters.subcategories[0]
        : `${filters.subcategories.length} selected`;

  const monthSummary =
    filters.months.length === 0
      ? "Any month"
      : filters.months.length === 1
        ? filters.months[0]
        : `${filters.months.length} months`;

  const toggleAccordion = (section: AccordionSection) => {
    setExpanded((curr) => (curr === section ? null : section));
  };

  const nounPlural = itemNoun === "activity" ? "activities" : "programs";
  const showButtonLabel = `Show ${matchingCount} ${
    matchingCount === 1 ? itemNoun : nounPlural
  }`;

  const pillIdle =
    "border border-[#EAE1D4]/70 bg-[#FFFEFC] text-[#292336] active:bg-[#F3EDE3]";
  const pillActive =
    "border border-[#292336] bg-[#292336] text-white shadow-[0_1px_3px_rgba(41,35,54,0.2)]";

  return (
    <div
      className="fixed inset-0 z-[60] flex flex-col justify-end md:hidden"
      role="dialog"
      aria-modal="true"
      aria-labelledby="mobile-filter-sheet-title"
    >
      <div
        className="animate-sheet-backdrop absolute inset-0 bg-[#292336]/45 backdrop-blur-[1.5px]"
        onClick={onClose}
        aria-hidden
      />

      <div className="animate-sheet-up relative flex max-h-[90dvh] w-full flex-col rounded-t-[28px] bg-[#FAF7F2] shadow-[0_-12px_40px_rgba(41,35,54,0.2)]">
        <div className="flex justify-center pt-3 pb-1">
          <div className="h-1 w-10 rounded-full bg-[#D8D0C4]" aria-hidden />
        </div>

        <div className="flex items-center justify-between border-b border-[#EAE1D4]/70 px-5 pb-3.5 pt-1">
          <h2
            id="mobile-filter-sheet-title"
            className="font-heading text-[20px] font-extrabold tracking-tight text-[#292336]"
          >
            Filter programs
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close filters"
            className="-mr-1.5 flex h-9 w-9 items-center justify-center rounded-full text-[#292336]/75 transition-colors hover:bg-[#FFD333] hover:text-[#292336]"
          >
            <X className="h-5 w-5" strokeWidth={2.25} />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto overscroll-contain px-5">
          {/* Looking for */}
          <section className="pt-4 pb-1" aria-label="Looking for">
            <h3 className="mb-2.5 text-[15px] font-bold text-[#292336]">
              Looking for
            </h3>
            <div className="flex gap-2">
              {LOOKING_FOR_OPTIONS.map((opt) => {
                const active = filters.lookingFor === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() =>
                      onUpdate({ lookingFor: opt.id as LookingFor })
                    }
                    className={`flex-1 rounded-full px-2 py-2 text-[13px] font-semibold transition-colors ${
                      active ? pillActive : pillIdle
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </section>

          {/* Days of the week */}
          <section className="pt-4 pb-1" aria-label="Days of the week">
            <h3 className="mb-2.5 text-[15px] font-bold text-[#292336]">
              Days of the week
            </h3>
            <div className="grid grid-cols-7 gap-1.5">
              {DAY_OPTIONS.map((day) => {
                const active = filters.days.includes(day);
                return (
                  <button
                    key={day}
                    type="button"
                    aria-pressed={active}
                    onClick={() => toggleDay(day)}
                    className={`h-10 rounded-full text-[13px] font-semibold transition-colors ${
                      active ? pillActive : pillIdle
                    }`}
                  >
                    {DAY_SHORT_LABELS[day] ?? day.slice(0, 3)}
                  </button>
                );
              })}
            </div>
          </section>

          {/* Start time */}
          <section className="pt-4 pb-1" aria-label="Start time">
            <h3 className="mb-2.5 text-[15px] font-bold text-[#292336]">
              Start time
            </h3>
            <div className="grid grid-cols-2 gap-2.5">
              {START_TIME_OPTIONS.map((opt) => {
                const active = filters.startTimes.includes(opt.id);
                return (
                  <button
                    key={opt.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => toggleStartTime(opt.id)}
                    className={`rounded-2xl px-3 py-2 text-left transition-colors ${
                      active ? pillActive : pillIdle
                    }`}
                  >
                    <span className="block text-[14px] font-semibold">
                      {opt.label}
                    </span>
                    <span
                      className={`mt-0.5 block text-[11px] font-medium ${
                        active ? "text-white/70" : "text-[#8A8494]"
                      }`}
                    >
                      {opt.hint}
                    </span>
                  </button>
                );
              })}
            </div>
          </section>

          {/* Age */}
          <section
            className="border-b border-[#EAE1D4]/70 pt-4 pb-4"
            aria-label="Age"
          >
            <div className="mb-2.5 flex items-center justify-between gap-2">
              <h3 className="text-[15px] font-bold text-[#292336]">age</h3>
              <button
                type="button"
                onClick={() => setUnderFiveOpen((v) => !v)}
                aria-expanded={showUnderFiveRow}
                className="inline-flex items-center gap-1 rounded-full bg-[#EFE9DF] px-2.5 py-1 text-[12px] font-semibold text-[#4B4659] transition-colors hover:bg-[#FFD333] hover:text-[#292336]"
              >
                <span>Under 5 years</span>
                <ChevronDown
                  className={`h-3.5 w-3.5 transition-transform ${
                    showUnderFiveRow ? "rotate-180" : ""
                  }`}
                  aria-hidden
                />
              </button>
            </div>

            {showUnderFiveRow && (
              <div className="mb-1.5 grid grid-cols-2 gap-1.5">
                {YOUNGER_AGES.map((ageVal) => {
                  const active = selectedAges.includes(ageVal);
                  return (
                    <button
                      key={ageVal}
                      type="button"
                      aria-pressed={active}
                      onClick={() => toggleAge(ageVal)}
                      className={`h-10 rounded-xl text-[14px] font-semibold transition-colors ${
                        active ? pillActive : pillIdle
                      }`}
                    >
                      {formatFilterAgeNumber(ageVal)}
                    </button>
                  );
                })}
              </div>
            )}

            <div className="grid grid-cols-2 gap-1.5">
              {PRIMARY_AGES.map((ageVal) => {
                const active = selectedAges.includes(ageVal);
                return (
                  <button
                    key={ageVal}
                    type="button"
                    aria-pressed={active}
                    onClick={() => toggleAge(ageVal)}
                    className={`h-10 rounded-xl text-[14px] font-semibold transition-colors ${
                      active ? pillActive : pillIdle
                    }`}
                  >
                    {formatFilterAgeNumber(ageVal)}
                  </button>
                );
              })}
            </div>
          </section>

          {/* Location accordion */}
          <div className="border-b border-[#EAE1D4]/70">
            <button
              type="button"
              onClick={() => toggleAccordion("location")}
              aria-expanded={expanded === "location"}
              className="flex w-full items-center justify-between gap-3 py-3.5 text-left"
            >
              <span className="text-[15px] font-bold text-[#292336]">
                Location
              </span>
              <span className="flex min-w-0 items-center gap-1.5">
                <span
                  className={`truncate text-[14px] ${
                    filters.locationBands.length > 0
                      ? "font-semibold text-[#292336]"
                      : "font-medium text-[#6B6578]"
                  }`}
                >
                  {locationSummary}
                </span>
                <ChevronRight
                  className={`h-4 w-4 flex-shrink-0 text-[#8B8494] transition-transform ${
                    expanded === "location" ? "rotate-90 text-[#292336]" : ""
                  }`}
                  aria-hidden
                />
              </span>
            </button>

            {expanded === "location" && (
              <div className="flex flex-wrap gap-2 pb-4">
                <button
                  type="button"
                  aria-pressed={filters.locationBands.length === 0}
                  onClick={() =>
                    onUpdate({ locationBands: [], locationBand: "all" })
                  }
                  className={`rounded-full px-3.5 py-2 text-[13px] font-semibold transition-colors ${
                    filters.locationBands.length === 0 ? pillActive : pillIdle
                  }`}
                >
                  Entire UWS
                </button>
                {LOCATION_BANDS.map((band) => {
                  const active = filters.locationBands.includes(band.id);
                  return (
                    <button
                      key={band.id}
                      type="button"
                      aria-pressed={active}
                      onClick={() => toggleLocationBand(band.id)}
                      className={`rounded-full px-3.5 py-2 text-[13px] font-semibold transition-colors ${
                        active ? pillActive : pillIdle
                      }`}
                    >
                      {band.label}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Category accordion */}
          <div className="border-b border-[#EAE1D4]/70">
            <button
              type="button"
              onClick={() => toggleAccordion("category")}
              aria-expanded={expanded === "category"}
              className="flex w-full items-center justify-between gap-3 py-3.5 text-left"
            >
              <span className="text-[15px] font-bold text-[#292336]">
                Category
              </span>
              <span className="flex min-w-0 items-center gap-1.5">
                <span
                  className={`max-w-[180px] truncate text-[14px] ${
                    filters.categories.length > 0
                      ? "font-semibold text-[#292336]"
                      : "font-medium text-[#6B6578]"
                  }`}
                >
                  {categorySummary}
                </span>
                <ChevronRight
                  className={`h-4 w-4 flex-shrink-0 text-[#8B8494] transition-transform ${
                    expanded === "category" ? "rotate-90 text-[#292336]" : ""
                  }`}
                  aria-hidden
                />
              </span>
            </button>

            {expanded === "category" && (
              <div className="flex flex-wrap gap-2 pb-4">
                <button
                  type="button"
                  aria-pressed={filters.categories.length === 0}
                  onClick={() => {
                    setSubQuery("");
                    onUpdate({
                      categories: [],
                      category: "all",
                    });
                  }}
                  className={`rounded-full px-3.5 py-2 text-[13px] font-semibold transition-colors ${
                    filters.categories.length === 0 ? pillActive : pillIdle
                  }`}
                >
                  All categories
                </button>
                {CATEGORIES.map((cat) => {
                  const active = filters.categories.includes(cat);
                  return (
                    <button
                      key={cat}
                      type="button"
                      aria-pressed={active}
                      onClick={() => toggleCategory(cat)}
                      className={`rounded-full px-3.5 py-2 text-[13px] font-semibold transition-colors ${
                        active ? pillActive : pillIdle
                      }`}
                    >
                      {cat}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Subcategory accordion */}
          <div className="border-b border-[#EAE1D4]/70">
            <button
              type="button"
              onClick={() => toggleAccordion("subcategory")}
              aria-expanded={expanded === "subcategory"}
              className="flex w-full items-center justify-between gap-3 py-3.5 text-left"
            >
              <span className="text-[15px] font-bold text-[#292336]">
                Subcategory
              </span>
              <span className="flex min-w-0 items-center gap-1.5">
                <span
                  className={`max-w-[180px] truncate text-[14px] ${
                    filters.subcategories.length > 0
                      ? "font-semibold text-[#292336]"
                      : "font-medium text-[#6B6578]"
                  }`}
                >
                  {subcategorySummary}
                </span>
                <ChevronRight
                  className={`h-4 w-4 flex-shrink-0 text-[#8B8494] transition-transform ${
                    expanded === "subcategory"
                      ? "rotate-90 text-[#292336]"
                      : ""
                  }`}
                  aria-hidden
                />
              </span>
            </button>

            {expanded === "subcategory" && (
              <div className="pb-4">
                {(filters.categories.length > 0 ||
                  filters.subcategories.length > 0) && (
                  <div className="mb-2.5 flex items-center justify-between gap-2">
                    <span className="truncate text-[12px] font-medium text-[#6B6578]">
                      {filters.categories.length > 0
                        ? `In ${filters.categories.join(", ")}`
                        : `${filters.subcategories.length} selected`}
                    </span>
                    {filters.subcategories.length > 0 && (
                      <button
                        type="button"
                        onClick={() =>
                          onUpdate({ subcategories: [], subcategory: "all" })
                        }
                        className="flex-shrink-0 text-xs font-semibold text-[#292336] underline underline-offset-2"
                      >
                        Clear
                      </button>
                    )}
                  </div>
                )}

                {(availableSubcategories.length > 12 ||
                  subQuery.trim().length > 0) && (
                  <div className="relative mb-2.5">
                    <HandDrawnIcon
                      name="search"
                      className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2"
                    />
                    <input
                      type="text"
                      value={subQuery}
                      onChange={(e) => setSubQuery(e.target.value)}
                      placeholder="Filter subcategories…"
                      aria-label="Filter subcategories"
                      className="w-full rounded-full border border-[#EAE1D4]/70 bg-[#FFFEFC] py-1.5 pl-8 pr-8 text-[13px] text-[#292336] placeholder:text-[#8B8494] focus:border-[#292336] focus:outline-none"
                    />
                    {subQuery && (
                      <button
                        type="button"
                        onClick={() => setSubQuery("")}
                        aria-label="Clear subcategory filter"
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#8B8494] hover:text-[#292336] hover:underline hover:decoration-[#FFD333] hover:decoration-2"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                )}

                {filteredSubcategories.length === 0 ? (
                  <p className="py-2 text-xs text-[#6B6578]">
                    No subcategories match “{subQuery}”.
                  </p>
                ) : (
                  <div className="flex max-h-52 flex-wrap gap-1.5 overflow-y-auto pr-0.5">
                    {!subQuery.trim() && (
                      <button
                        type="button"
                        aria-pressed={filters.subcategories.length === 0}
                        onClick={() =>
                          onUpdate({ subcategories: [], subcategory: "all" })
                        }
                        className={`rounded-full px-3 py-1.5 text-[12.5px] font-semibold transition-colors ${
                          filters.subcategories.length === 0
                            ? pillActive
                            : pillIdle
                        }`}
                      >
                        All subcategories
                      </button>
                    )}
                    {filteredSubcategories.map((sub) => {
                      const active = filters.subcategories.includes(sub);
                      return (
                        <button
                          key={sub}
                          type="button"
                          aria-pressed={active}
                          onClick={() => toggleSubcategory(sub)}
                          className={`rounded-full px-3 py-1.5 text-[12.5px] font-semibold transition-colors ${
                            active ? pillActive : pillIdle
                          }`}
                        >
                          {sub}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Month accordion */}
          <div>
            <button
              type="button"
              onClick={() => toggleAccordion("month")}
              aria-expanded={expanded === "month"}
              className="flex w-full items-center justify-between gap-3 py-3.5 text-left"
            >
              <span className="text-[15px] font-bold text-[#292336]">
                Month
              </span>
              <span className="flex min-w-0 items-center gap-1.5">
                <span
                  className={`truncate text-[14px] ${
                    filters.months.length > 0
                      ? "font-semibold text-[#292336]"
                      : "font-medium text-[#6B6578]"
                  }`}
                >
                  {monthSummary}
                </span>
                <ChevronRight
                  className={`h-4 w-4 flex-shrink-0 text-[#8B8494] transition-transform ${
                    expanded === "month" ? "rotate-90 text-[#292336]" : ""
                  }`}
                  aria-hidden
                />
              </span>
            </button>

            {expanded === "month" && (
              <div className="grid grid-cols-4 gap-1.5 pb-4">
                {MONTH_OPTIONS.map((month) => {
                  const active = filters.months.includes(month);
                  return (
                    <button
                      key={month}
                      type="button"
                      aria-pressed={active}
                      onClick={() => toggleMonth(month)}
                      className={`h-9 rounded-full text-[13px] font-semibold transition-colors ${
                        active ? pillActive : pillIdle
                      }`}
                    >
                      {MONTH_SHORT_LABELS[month] ?? month.slice(0, 3)}
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* Sticky footer */}
        <div className="flex items-center justify-between gap-4 border-t border-[#EAE1D4]/70 bg-[#FAF7F2] px-5 pt-3.5 pb-[max(1rem,env(safe-area-inset-bottom))]">
          <button
            type="button"
            onClick={handleClearAll}
            disabled={!hasAnyActive}
            className="px-2 py-2.5 text-[15px] font-semibold text-[#292336] transition-opacity hover:opacity-75 disabled:cursor-not-allowed disabled:opacity-35"
          >
            Clear all
          </button>
          <button
            type="button"
            onClick={onClose}
            className="flex-1 rounded-full bg-[#292336] px-6 py-3.5 text-center text-[15px] font-bold text-white shadow-[0_2px_10px_rgba(41,35,54,0.22)] transition-transform active:scale-[0.99]"
          >
            {showButtonLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
