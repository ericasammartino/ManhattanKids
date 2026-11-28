"use client";
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  useTransition,
  type CSSProperties,
} from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import type { EnrichedActivity } from "@/types";
import {
  filterActivities,
  CATEGORIES,
  SUBCATEGORY_OPTIONS,
  DAY_OPTIONS,
  MONTH_OPTIONS,
} from "@/lib/data";
import {
  encodeFilterList,
  resolveActivityFilters,
  START_TIME_OPTIONS,
  type ActivityFilters,
} from "@/lib/activity-filters";
import { LOCATION_BANDS } from "@/lib/location-bands";
import {
  getCategoryPillStyle,
  RESULT_PILL_CATEGORIES,
  subcategoriesForCategories,
} from "@/lib/taxonomy";
import { minPriceAmount } from "@/lib/session-display";
import { calendarDayKey, shuffleForDay } from "@/lib/daily-shuffle";
import ActivityCard from "@/components/ActivityCard";
import GroupedActivityCard from "@/components/GroupedActivityCard";
import MobileFilterSheet from "@/components/MobileFilterSheet";
import { ArrowUpDown, ChevronDown, Search, SlidersHorizontal, X } from "lucide-react";

const ACTIVITY_TYPES = [
  "Class",
  "Camp",
  "Event",
  "Drop-in",
  "Afterschool Program",
  "Workshop",
  "Performance",
  "Tour",
  "Playdate",
];

const AFTERSCHOOL_ACTIVITY_TYPES = [
  "Afterschool Program",
  "Class",
  "Camp",
  "Event",
  "Drop-in",
  "Workshop",
];

const SCHEDULE_PATTERNS = [
  "One-time",
  "Recurring Weekly",
  "Recurring Monthly",
  "Daily",
  "Weekend",
];

const AFTERSCHOOL_SCHEDULE_PATTERNS = [
  "Recurring Weekly",
  "One-time",
  "Daily",
  "Weekend",
];

const DAY_CHIP_LABELS: Record<string, string> = {
  Monday: "Mon",
  Tuesday: "Tue",
  Wednesday: "Wed",
  Thursday: "Thu",
  Friday: "Fri",
  Saturday: "Sat",
  Sunday: "Sun",
};

const MONTH_CHIP_LABELS: Record<string, string> = {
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

type SortOption = "featured" | "az" | "price-asc";

const AGE_SELECT_OPTIONS = Array.from({ length: 19 }, (_, age) => age);

interface Props {
  activities: EnrichedActivity[];
  title?: string;
  subtitle?: string;
  defaultType?: string;
  /** When unset, neighborhood defaults to Upper West Side (browse-all pages). */
  defaultNeighborhood?: string;
  emptyLabel?: string;
  /** Group multi-session classes into expandable class-time cards. */
  groupedCards?: boolean;
  /** Show All + category pills above the results grid (homepage mock). */
  showCategoryPills?: boolean;
  /** Filters resolved on the server from the URL so first paint matches the query. */
  initialFilters: ActivityFilters;
}

function listKey(values: string[]): string {
  return [...values].sort().join("\u0001");
}

function buildQuery(filters: ActivityFilters, defaultType: string): string {
  const params = new URLSearchParams();
  if (filters.search.trim()) params.set("search", filters.search.trim());
  const setList = (key: string, values: string[]) => {
    const encoded = encodeFilterList(values);
    if (encoded) params.set(key, encoded);
  };
  setList("category", filters.categories);
  setList("subcategory", filters.subcategories);
  setList("day", filters.days);
  setList("time", filters.startTimes);
  setList("month", filters.months);
  setList("location", filters.locationBands);
  setList(
    "age",
    filters.ages.length > 0
      ? filters.ages.map(String)
      : filters.age !== null
        ? [String(filters.age)]
        : []
  );
  params.set("neighborhood", "all");
  const types =
    filters.activityTypes.length > 0
      ? filters.activityTypes
      : filters.activityType !== "all"
        ? [filters.activityType]
        : [];
  if (!(types.length === 1 && types[0] === defaultType)) {
    setList("type", types);
  }
  setList(
    "schedule",
    filters.schedulePatterns.length > 0
      ? filters.schedulePatterns
      : filters.schedulePattern !== "all"
        ? [filters.schedulePattern]
        : []
  );
  return params.toString();
}

function sameFilters(a: ActivityFilters, b: ActivityFilters): boolean {
  return (
    a.search === b.search &&
    listKey(a.categories) === listKey(b.categories) &&
    listKey(a.subcategories) === listKey(b.subcategories) &&
    a.neighborhood === b.neighborhood &&
    listKey(a.locationBands) === listKey(b.locationBands) &&
    listKey(a.activityTypes) === listKey(b.activityTypes) &&
    listKey(a.schedulePatterns) === listKey(b.schedulePatterns) &&
    listKey(a.days) === listKey(b.days) &&
    listKey(a.startTimes) === listKey(b.startTimes) &&
    listKey(a.months) === listKey(b.months) &&
    listKey(a.ages.map(String)) === listKey(b.ages.map(String)) &&
    a.age === b.age &&
    a.ageMin === b.ageMin &&
    a.ageMax === b.ageMax
  );
}

export default function ActivitiesClient({
  activities,
  title = "Browse Activities",
  subtitle,
  defaultType = "all",
  defaultNeighborhood = "all",
  emptyLabel = "activities",
  groupedCards = false,
  showCategoryPills = false,
  initialFilters,
}: Props) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [isPending, startTransition] = useTransition();
  const searchTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const urlKey = searchParams.toString();
  const [prevUrlKey, setPrevUrlKey] = useState(urlKey);
  const [recentWrittenQs, setRecentWrittenQs] = useState<string[]>([]);
  const [filters, setFilters] = useState<ActivityFilters>(initialFilters);
  const filtersRef = useRef<ActivityFilters>(initialFilters);
  /** Accordion: only one grouped activity card expanded at a time. */
  const [expandedActivityId, setExpandedActivityId] = useState<string | null>(
    null
  );
  const [mobileSheetOpen, setMobileSheetOpen] = useState(false);
  const [sortBy, setSortBy] = useState<SortOption>("featured");
  const [showFilters, setShowFilters] = useState(
    initialFilters.schedulePatterns.length > 0 ||
      initialFilters.subcategories.length > 0 ||
      initialFilters.locationBands.length > 0 ||
      initialFilters.days.length > 0 ||
      initialFilters.startTimes.length > 0 ||
      initialFilters.months.length > 0 ||
      initialFilters.ages.length > 0 ||
      initialFilters.age !== null ||
      initialFilters.ageMin !== null ||
      initialFilters.ageMax !== null ||
      initialFilters.activityTypes.some((t) => t !== defaultType)
  );

  const {
    search,
    categories,
    category,
    subcategory,
    locationBand,
    activityType,
    schedulePattern,
    day,
    month,
    age,
    ageMin,
    ageMax,
  } = filters;

  const applyFiltersState = useCallback((next: ActivityFilters) => {
    filtersRef.current = next;
    setFilters(next);
  }, []);

  const writeUrl = useCallback(
    (next: ActivityFilters) => {
      const qs = buildQuery(next, defaultType);
      const current = searchParams.toString();
      if (qs === current) return;
      setRecentWrittenQs((prev) => [...prev.slice(-8), qs]);
      startTransition(() => {
        router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
      });
    },
    [defaultType, pathname, router, searchParams]
  );

  // Browser back/forward or inbound links → sync URL into local state.
  if (urlKey !== prevUrlKey) {
    setPrevUrlKey(urlKey);
    const matchIdx = recentWrittenQs.indexOf(urlKey);
    if (matchIdx !== -1) {
      setRecentWrittenQs(recentWrittenQs.slice(matchIdx + 1));
    } else {
      const fromUrl = resolveActivityFilters(
        Object.fromEntries(searchParams.entries()),
        { defaultType, defaultNeighborhood: "all" }
      );
      fromUrl.neighborhood = "all";
      if (!sameFilters(fromUrl, filters)) {
        setFilters(fromUrl);
      }
    }
  }

  useEffect(() => {
    filtersRef.current = filters;
  }, [filters]);

  useEffect(() => {
    return () => {
      if (searchTimer.current) clearTimeout(searchTimer.current);
    };
  }, []);

  const update = useCallback(
    (
      patchOrUpdater:
        | Partial<ActivityFilters>
        | ((prev: ActivityFilters) => Partial<ActivityFilters>),
      options?: { debounceSearch?: boolean }
    ) => {
      const current = filtersRef.current;
      const patch =
        typeof patchOrUpdater === "function"
          ? patchOrUpdater(current)
          : patchOrUpdater;
      const next: ActivityFilters = { ...current, ...patch };
      if (patch.category !== undefined && patch.categories === undefined) {
        next.categories =
          patch.category && patch.category !== "all" ? [patch.category] : [];
      }
      if (patch.categories !== undefined) {
        next.category = patch.categories[0] ?? "all";
      }
      if (patch.subcategory !== undefined && patch.subcategories === undefined) {
        next.subcategories =
          patch.subcategory && patch.subcategory !== "all"
            ? [patch.subcategory]
            : [];
      }
      if (patch.subcategories !== undefined) {
        next.subcategory = patch.subcategories[0] ?? "all";
      }
      if (patch.day !== undefined && patch.days === undefined) {
        next.days = patch.day && patch.day !== "all" ? [patch.day] : [];
      }
      if (patch.days !== undefined) {
        next.day = patch.days[0] ?? "all";
      }
      if (patch.startTime !== undefined && patch.startTimes === undefined) {
        next.startTimes =
          patch.startTime && patch.startTime !== "all"
            ? [patch.startTime]
            : [];
      }
      if (patch.startTimes !== undefined) {
        next.startTime = patch.startTimes[0] ?? "all";
      }
      if (patch.month !== undefined && patch.months === undefined) {
        next.months = patch.month && patch.month !== "all" ? [patch.month] : [];
      }
      if (patch.months !== undefined) {
        next.month = patch.months[0] ?? "all";
      }
      if (patch.locationBand !== undefined && patch.locationBands === undefined) {
        next.locationBands =
          patch.locationBand && patch.locationBand !== "all"
            ? [patch.locationBand]
            : [];
      }
      if (patch.locationBands !== undefined) {
        next.locationBand = patch.locationBands[0] ?? "all";
      }
      if (patch.activityType !== undefined && patch.activityTypes === undefined) {
        next.activityTypes =
          patch.activityType && patch.activityType !== "all"
            ? [patch.activityType]
            : [];
      }
      if (patch.activityTypes !== undefined) {
        next.activityType = patch.activityTypes[0] ?? defaultType;
      }
      if (
        patch.schedulePattern !== undefined &&
        patch.schedulePatterns === undefined
      ) {
        next.schedulePatterns =
          patch.schedulePattern && patch.schedulePattern !== "all"
            ? [patch.schedulePattern]
            : [];
      }
      if (patch.schedulePatterns !== undefined) {
        next.schedulePattern = patch.schedulePatterns[0] ?? "all";
      }
      if (patch.ages !== undefined) {
        next.ageMin = null;
        next.ageMax = null;
        next.age = patch.ages.length === 1 ? patch.ages[0] : null;
      } else if (patch.age !== undefined) {
        next.ageMin = null;
        next.ageMax = null;
        next.ages = patch.age !== null ? [patch.age] : [];
      }
      filtersRef.current = next;
      setFilters(next);

      if (searchTimer.current) clearTimeout(searchTimer.current);
      if (options?.debounceSearch && patch.search !== undefined) {
        searchTimer.current = setTimeout(() => writeUrl(next), 250);
        return;
      }
      writeUrl(next);
    },
    [defaultType, writeUrl]
  );

  // Daily-seeded shuffle of the full list, then filter (preserves relative
  // order) so filtered results stay mixed but stable across refreshes.
  const dayKey = useMemo(() => calendarDayKey(), []);
  const shuffledActivities = useMemo(
    () => shuffleForDay(activities, dayKey),
    [activities, dayKey]
  );
  const filtered = useMemo(
    () => filterActivities(shuffledActivities, filters),
    [shuffledActivities, filters]
  );

  const sortedFiltered = useMemo(() => {
    if (sortBy === "featured") return filtered;
    const copy = [...filtered];
    if (sortBy === "az") {
      copy.sort((a, b) =>
        (a["Activity Name"] ?? "").localeCompare(b["Activity Name"] ?? "")
      );
      return copy;
    }
    if (sortBy === "price-asc") {
      copy.sort((a, b) => {
        const pa = minPriceAmount(a.sessions ?? []) ?? Number.POSITIVE_INFINITY;
        const pb = minPriceAmount(b.sessions ?? []) ?? Number.POSITIVE_INFINITY;
        if (pa !== pb) return pa - pb;
        return (a["Activity Name"] ?? "").localeCompare(
          b["Activity Name"] ?? ""
        );
      });
      return copy;
    }
    return copy;
  }, [filtered, sortBy]);

  const hasActiveFilters =
    Boolean(search.trim()) ||
    categories.length > 0 ||
    filters.subcategories.length > 0 ||
    filters.locationBands.length > 0 ||
    filters.days.length > 0 ||
    filters.startTimes.length > 0 ||
    filters.months.length > 0 ||
    filters.ages.length > 0 ||
    filters.activityTypes.some((t) => t !== defaultType) ||
    filters.schedulePatterns.length > 0 ||
    age !== null ||
    ageMin !== null ||
    ageMax !== null;

  const clearFilters = () => {
    const cleared: ActivityFilters = {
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
    applyFiltersState(cleared);
    writeUrl(cleared);
  };

  const clearSheetFilters = () => {
    const cleared: ActivityFilters = {
      ...filters,
      categories: [],
      subcategories: [],
      locationBands: [],
      activityTypes: defaultType !== "all" ? [defaultType] : [],
      schedulePatterns: [],
      ages: [],
      days: [],
      startTimes: [],
      months: [],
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
    applyFiltersState(cleared);
    writeUrl(cleared);
  };

  const isAfterschoolTab = defaultType === "Afterschool Program";

  type MobileFilterChip =
    | { key: string; label: string; kind: "day"; value: string }
    | {
        key: string;
        label: string;
        kind: "startTime";
        value: ActivityFilters["startTimes"][number];
      }
    | { key: string; label: string; kind: "age"; value: number }
    | { key: string; label: string; kind: "locationBand"; value: string }
    | { key: string; label: string; kind: "category"; value: string }
    | { key: string; label: string; kind: "subcategory"; value: string }
    | { key: string; label: string; kind: "month"; value: string }
    | { key: string; label: string; kind: "activityType"; value: string }
    | { key: string; label: string; kind: "schedulePattern"; value: string };

  const activeMobileChips = useMemo<MobileFilterChip[]>(() => {
    const chips: MobileFilterChip[] = [];

    for (const d of filters.days) {
      chips.push({
        key: `day-${d}`,
        label: DAY_CHIP_LABELS[d] ?? d,
        kind: "day",
        value: d,
      });
    }

    for (const st of filters.startTimes) {
      const opt = START_TIME_OPTIONS.find((o) => o.id === st);
      chips.push({
        key: `time-${st}`,
        label: opt?.label ?? st,
        kind: "startTime",
        value: st,
      });
    }

    const activeAges =
      filters.ages.length > 0
        ? filters.ages
        : filters.age !== null
          ? [filters.age]
          : [];
    for (const a of activeAges) {
      chips.push({
        key: `age-${a}`,
        label: `Age ${a}`,
        kind: "age",
        value: a,
      });
    }

    for (const bandId of filters.locationBands) {
      const band = LOCATION_BANDS.find((b) => b.id === bandId);
      chips.push({
        key: `loc-${bandId}`,
        label: band?.label ?? bandId,
        kind: "locationBand",
        value: bandId,
      });
    }

    for (const cat of filters.categories) {
      chips.push({
        key: `cat-${cat}`,
        label: cat,
        kind: "category",
        value: cat,
      });
    }

    for (const sub of filters.subcategories) {
      chips.push({
        key: `sub-${sub}`,
        label: sub,
        kind: "subcategory",
        value: sub,
      });
    }

    for (const m of filters.months) {
      chips.push({
        key: `month-${m}`,
        label: MONTH_CHIP_LABELS[m] ?? m,
        kind: "month",
        value: m,
      });
    }

    for (const t of filters.activityTypes) {
      if (t === defaultType) continue;
      chips.push({
        key: `type-${t}`,
        label: t,
        kind: "activityType",
        value: t,
      });
    }

    for (const sp of filters.schedulePatterns) {
      chips.push({
        key: `sched-${sp}`,
        label: sp,
        kind: "schedulePattern",
        value: sp,
      });
    }

    return chips;
  }, [defaultType, filters]);

  const removeMobileChip = (chip: MobileFilterChip) => {
    switch (chip.kind) {
      case "day":
        update({ days: filters.days.filter((item) => item !== chip.value) });
        break;
      case "startTime":
        update({
          startTimes: filters.startTimes.filter((item) => item !== chip.value),
        });
        break;
      case "age": {
        const activeAges =
          filters.ages.length > 0
            ? filters.ages
            : filters.age !== null
              ? [filters.age]
              : [];
        update({ ages: activeAges.filter((item) => item !== chip.value) });
        break;
      }
      case "locationBand":
        update({
          locationBands: filters.locationBands.filter(
            (item) => item !== chip.value
          ),
        });
        break;
      case "category": {
        const nextCategories = filters.categories.filter(
          (item) => item !== chip.value
        );
        const allowed = new Set(subcategoriesForCategories(nextCategories));
        update({
          categories: nextCategories,
          subcategories: filters.subcategories.filter((s) => allowed.has(s)),
        });
        break;
      }
      case "subcategory":
        update({
          subcategories: filters.subcategories.filter(
            (item) => item !== chip.value
          ),
        });
        break;
      case "month":
        update({
          months: filters.months.filter((item) => item !== chip.value),
        });
        break;
      case "activityType": {
        const remaining = filters.activityTypes.filter(
          (item) => item !== chip.value
        );
        update({
          activityTypes:
            remaining.length > 0
              ? remaining
              : defaultType !== "all"
                ? [defaultType]
                : [],
        });
        break;
      }
      case "schedulePattern":
        update({
          schedulePatterns: filters.schedulePatterns.filter(
            (item) => item !== chip.value
          ),
        });
        break;
    }
  };

  const activeSheetFilterCount = activeMobileChips.length;
  const mobileCountNoun = isAfterschoolTab
    ? sortedFiltered.length === 1
      ? "program"
      : "programs"
    : sortedFiltered.length === 1
      ? "activity"
      : "activities";

  const onFormSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (searchTimer.current) clearTimeout(searchTimer.current);
    writeUrl(filters);
  };

  const filterSelectClass =
    "w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-center text-sm focus:outline-none focus:ring-2 focus:ring-[#F6B346]/40";

  return (
    <div
      className={`${
        groupedCards ? "max-w-7xl" : "max-w-6xl"
      } mx-auto px-5 pt-2 pb-8 md:px-4 md:py-8 ${isPending ? "opacity-90" : ""}`}
    >
      <div className="mb-3.5 text-left md:mb-5">
        <h1 className="mb-1 text-[26px] font-extrabold tracking-tight text-[#1D2B4B] md:text-3xl">
          {title}
        </h1>
        <p className="hidden text-sm text-gray-500 md:block">
          {sortedFiltered.length} {emptyLabel}
          {search.trim() && (
            <span className="text-gray-400"> matching “{search.trim()}”</span>
          )}
        </p>
        {search.trim() && (
          <p className="text-xs text-[#6B6578] md:hidden">
            Matching “{search.trim()}”
          </p>
        )}
      </div>

      {/* Mobile search input on /activities where there is no HeroSearch */}
      {!isAfterschoolTab && (
        <form
          method="get"
          action={pathname}
          onSubmit={onFormSubmit}
          className="mb-3 md:hidden"
          role="search"
        >
          <div className="relative">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-foreground/65" />
            <input
              type="search"
              name="search"
              value={search}
              onChange={(e) =>
                update({ search: e.target.value }, { debounceSearch: true })
              }
              placeholder="Search activities, places, programs…"
              className="hero-search w-full rounded-full py-2.5 pl-10 pr-10 text-sm text-foreground placeholder:text-foreground/55 focus:outline-none"
              aria-label="Search activities"
              autoComplete="off"
            />
            {search && (
              <button
                type="button"
                onClick={() => update({ search: "" })}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-foreground/50 hover:text-foreground"
                aria-label="Clear search"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>
        </form>
      )}

      {/* Compact mobile filter trigger bar (< md) */}
      <div className="mb-4 md:hidden">
        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => setMobileSheetOpen(true)}
            aria-haspopup="dialog"
            aria-expanded={mobileSheetOpen}
            className={`inline-flex items-center gap-2 rounded-full border px-4 py-2 text-[14px] font-bold transition-all active:scale-[0.98] ${
              activeSheetFilterCount > 0
                ? "border-[#1D2B4B] bg-[#1D2B4B] text-white shadow-[0_2px_8px_rgba(29,43,75,0.2)]"
                : "border-[#DDD6CA] bg-white text-[#1D2B4B] shadow-[0_1px_4px_rgba(29,43,75,0.06)]"
            }`}
          >
            <SlidersHorizontal className="h-4 w-4" aria-hidden />
            <span>Filters</span>
            {activeSheetFilterCount > 0 && (
              <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-white px-1.5 text-[11px] font-extrabold text-[#1D2B4B]">
                {activeSheetFilterCount}
              </span>
            )}
          </button>

          <div className="flex min-w-0 items-center gap-2">
            <span className="truncate text-[13px] font-medium text-[#6B6578]">
              {sortedFiltered.length} {mobileCountNoun}
            </span>
            <label className="relative inline-flex items-center">
              <span className="sr-only">Sort programs</span>
              <ArrowUpDown
                className="pointer-events-none absolute left-2.5 h-3.5 w-3.5 text-[#6B6578]"
                aria-hidden
              />
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as SortOption)}
                aria-label="Sort programs"
                className="appearance-none rounded-full border border-[#DFD8CC] bg-white py-1.5 pl-7 pr-6 text-[12.5px] font-semibold text-[#1D2B4B] focus:border-[#1D2B4B] focus:outline-none"
              >
                <option value="featured">Featured</option>
                <option value="az">A–Z</option>
                <option value="price-asc">Lowest $</option>
              </select>
              <ChevronDown
                className="pointer-events-none absolute right-2 h-3.5 w-3.5 text-[#6B6578]"
                aria-hidden
              />
            </label>
          </div>
        </div>

        {activeMobileChips.length > 0 && (
          <div
            className="mt-2.5 flex flex-wrap items-center gap-1.5"
            aria-label="Active filters"
          >
            {activeMobileChips.map((chip) => (
              <button
                key={chip.key}
                type="button"
                onClick={() => removeMobileChip(chip)}
                aria-label={`Remove ${chip.label} filter`}
                className="inline-flex items-center gap-1 rounded-full border border-[#1D2B4B]/15 bg-[#EFEAE0] px-2.5 py-1 text-[12px] font-semibold text-[#1D2B4B] transition-colors active:bg-[#E5DEC9]"
              >
                <span>{chip.label}</span>
                <X className="h-3 w-3 text-[#1D2B4B]/70" aria-hidden />
              </button>
            ))}
            <button
              type="button"
              onClick={clearSheetFilters}
              className="px-1.5 py-1 text-[12px] font-semibold text-[#6B6578] underline underline-offset-2 hover:text-[#1D2B4B]"
            >
              Clear all
            </button>
          </div>
        )}
      </div>

      {showCategoryPills && (
        <div
          className="mb-5 flex flex-wrap justify-start gap-2 md:mb-6 md:gap-2.5"
          role="group"
          aria-label="Filter by category"
        >
          <button
            type="button"
            aria-pressed={categories.length === 0}
            data-selected={categories.length === 0 ? "true" : "false"}
            onClick={() =>
              update({ category: "all", categories: [] })
            }
            className={`category-pill ${
              categories.length === 0
                ? "category-pill--active"
                : "category-pill--idle"
            }`}
          >
            All
          </button>
          {RESULT_PILL_CATEGORIES.map((c) => {
            const active = categories.includes(c);
            const pillStyle = getCategoryPillStyle(c);
            return (
              <button
                key={c}
                type="button"
                aria-pressed={active}
                data-selected={active ? "true" : "false"}
                onClick={() =>
                  update({
                    category: active ? "all" : c,
                    // Single-select pills: choosing one replaces any prior set.
                    categories: active ? [] : [c],
                  })
                }
                className={`category-pill category-pill--colored ${
                  active ? "category-pill--active" : "category-pill--idle"
                }`}
                style={
                  {
                    ["--pill-bg"]: pillStyle.background,
                    ["--pill-fg"]: pillStyle.color,
                  } as CSSProperties
                }
              >
                {c}
              </button>
            );
          })}
        </div>
      )}

      {/* Homepage afterschool browse uses hero search + Filter Programs panel. */}
      {!isAfterschoolTab && (
      <form
        method="get"
        action={pathname}
        onSubmit={onFormSubmit}
        className="mb-5 hidden flex-wrap items-center justify-center gap-3 sm:justify-start md:flex"
        role="search"
      >
        <div className="relative min-w-56 flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-foreground/70" />
          <input
            type="search"
            name="search"
            value={search}
            onChange={(e) =>
              update({ search: e.target.value }, { debounceSearch: true })
            }
            placeholder={
              isAfterschoolTab
                ? "Search afterschool programs…"
                : "Search activities, places, programs…"
            }
            className="hero-search w-full rounded-full py-2.5 pl-9 pr-10 text-sm text-foreground placeholder:text-foreground/55 focus:outline-none"
            aria-label={
              isAfterschoolTab
                ? "Search afterschool programs"
                : "Search activities"
            }
            autoComplete="off"
          />
          {search && (
            <button
              type="button"
              onClick={() => update({ search: "" })}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-foreground/50 hover:text-foreground"
              aria-label="Clear search"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        <button
          type="button"
          onClick={() => setShowFilters(!showFilters)}
          className={`filter-chip inline-flex items-center justify-center gap-2 rounded-full px-4 py-2 text-sm font-medium ${
            showFilters || hasActiveFilters
              ? "border-foreground/40 bg-white"
              : ""
          }`}
          aria-expanded={showFilters}
        >
          <SlidersHorizontal className="h-4 w-4" />
          Filters
          {hasActiveFilters && (
            <span className="flex h-5 w-5 items-center justify-center rounded-full bg-foreground text-xs text-white">
              !
            </span>
          )}
        </button>

        {hasActiveFilters && (
          <button
            type="button"
            onClick={clearFilters}
            className="inline-flex items-center justify-center gap-1 rounded-full border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-600 hover:bg-red-100"
          >
            <X className="h-3.5 w-3.5" />
            Clear
          </button>
        )}

        {isAfterschoolTab && !showFilters && (
          <input type="hidden" name="type" value={activityType} />
        )}
        <input type="hidden" name="neighborhood" value="all" />

        {showFilters && (
          <div className="grid w-full grid-cols-2 gap-4 rounded-2xl border border-gray-200 bg-white p-4 md:grid-cols-3">
            <div>
              <label className="mb-1.5 block text-center text-xs font-semibold text-gray-600">
                Category
              </label>
              <select
                name="category"
                value={category}
                onChange={(e) => update({ category: e.target.value })}
                className={filterSelectClass}
              >
                <option value="all">Any category</option>
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1.5 block text-center text-xs font-semibold text-gray-600">
                Subcategory
              </label>
              <select
                name="subcategory"
                value={subcategory}
                onChange={(e) => update({ subcategory: e.target.value })}
                className={filterSelectClass}
              >
                <option value="all">Any subcategory</option>
                {SUBCATEGORY_OPTIONS.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1.5 block text-center text-xs font-semibold text-gray-600">
                Day
              </label>
              <select
                name="day"
                value={day}
                onChange={(e) => update({ day: e.target.value })}
                className={filterSelectClass}
              >
                <option value="all">Any day</option>
                {DAY_OPTIONS.map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1.5 block text-center text-xs font-semibold text-gray-600">
                Location
              </label>
              <select
                name="location"
                value={locationBand}
                onChange={(e) => update({ locationBand: e.target.value })}
                className={filterSelectClass}
              >
                <option value="all">Entire UWS</option>
                {LOCATION_BANDS.map((band) => (
                  <option key={band.id} value={band.id}>
                    {band.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1.5 block text-center text-xs font-semibold text-gray-600">
                Age
              </label>
              <select
                name="age"
                value={age ?? ""}
                onChange={(e) =>
                  update({
                    age: e.target.value ? parseInt(e.target.value, 10) : null,
                  })
                }
                className={filterSelectClass}
              >
                <option value="">Any</option>
                {AGE_SELECT_OPTIONS.map((n) => (
                  <option key={n} value={n}>
                    {n}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1.5 block text-center text-xs font-semibold text-gray-600">
                Activity Type
              </label>
              <select
                name="type"
                value={activityType}
                onChange={(e) => update({ activityType: e.target.value })}
                className={filterSelectClass}
              >
                <option value="all">Any type</option>
                {ACTIVITY_TYPES.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1.5 block text-center text-xs font-semibold text-gray-600">
                Month
              </label>
              <select
                name="month"
                value={month}
                onChange={(e) => update({ month: e.target.value })}
                className={filterSelectClass}
              >
                <option value="all">Any month</option>
                {MONTH_OPTIONS.map((m) => (
                  <option key={m} value={m}>
                    {m}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1.5 block text-center text-xs font-semibold text-gray-600">
                Schedule
              </label>
              <select
                name="schedule"
                value={schedulePattern}
                onChange={(e) => update({ schedulePattern: e.target.value })}
                className={filterSelectClass}
              >
                <option value="all">Any schedule</option>
                {SCHEDULE_PATTERNS.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>
          </div>
        )}
      </form>
      )}

      {sortedFiltered.length === 0 ? (
        <div className="text-center py-16">
          <div className="text-5xl mb-3">🔍</div>
          <h3 className="text-lg font-semibold text-gray-700 mb-1">
            {category !== "all" || subcategory !== "all"
              ? "Check back soon…"
              : "No activities found"}
          </h3>
          <p className="text-sm text-gray-500 mb-4">
            {category !== "all" || subcategory !== "all"
              ? "We’re still adding programs in this category. Try another interest or clear filters."
              : "Try a different search term or clear filters"}
          </p>
          <button
            type="button"
            onClick={clearFilters}
            className="px-4 py-2 rounded-full bg-green-700 text-white text-sm font-semibold hover:bg-green-800 transition-colors"
          >
            Clear filters
          </button>
        </div>
      ) : (
        <div
          className={
            groupedCards
              ? "grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4"
              : "grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3"
          }
        >
          {sortedFiltered.map((activity) => {
            const activityId = activity["Activity ID"];
            return groupedCards ? (
              <GroupedActivityCard
                key={activityId}
                activity={activity}
                expanded={expandedActivityId === activityId}
                onToggle={() =>
                  setExpandedActivityId((current) =>
                    current === activityId ? null : activityId
                  )
                }
              />
            ) : (
              <ActivityCard key={activityId} activity={activity} />
            );
          })}
        </div>
      )}

      <MobileFilterSheet
        open={mobileSheetOpen}
        onClose={() => setMobileSheetOpen(false)}
        filters={filters}
        onUpdate={update}
        onClearAll={clearSheetFilters}
        matchingCount={sortedFiltered.length}
        defaultType={defaultType}
        activityTypeOptions={
          isAfterschoolTab ? AFTERSCHOOL_ACTIVITY_TYPES : ACTIVITY_TYPES
        }
        scheduleOptions={
          isAfterschoolTab ? AFTERSCHOOL_SCHEDULE_PATTERNS : SCHEDULE_PATTERNS
        }
        itemNoun={isAfterschoolTab ? "program" : "activity"}
      />
    </div>
  );
}

export type { ActivityFilters };
