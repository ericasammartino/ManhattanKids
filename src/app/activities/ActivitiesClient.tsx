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
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import type { EnrichedActivity } from "@/types";
import {
  filterActivities,
  CATEGORIES,
  DAY_OPTIONS,
  MONTH_OPTIONS,
} from "@/lib/data";
import {
  encodeFilterList,
  emptyExtendedFilters,
  resolveActivityFilters,
  SORT_OPTIONS,
  sortActivities,
  START_TIME_OPTIONS,
  type ActivityFilters,
  type ActivitySort,
} from "@/lib/activity-filters";
import { activityDetailHref } from "@/lib/activity-detail";
import { filterOrganizations } from "@/lib/org-filters";
import {
  formatOrganizationAgeRange,
  locationHoursSummary,
  type OrganizationProfile,
} from "@/lib/organization-profiles";
import type { OrganizationReviewSummary } from "@/lib/reviews-shared";
import { LOCATION_BANDS } from "@/lib/location-bands";
import { TIME_OF_DAY_OPTIONS } from "@/lib/filter-options";
import { searchResultsCopy } from "@/lib/search-results-copy";
import PageBackLink from "@/components/PageBackLink";
import {
  getCategoryPillStyle,
  normalizePrimaryCategory,
  RESULT_PILL_CATEGORIES,
  subcategoriesPresentOnActivities,
} from "@/lib/taxonomy";
import {
  activityOrgName,
  activitySquareMeta,
  displayPrimaryCategory,
  groupItemsByCategory,
  resolveActivitySquareMedia,
  resolveOrganizationSquareMedia,
} from "@/lib/activity-card-media";
import { calendarDayKey, shuffleForDay } from "@/lib/daily-shuffle";
import { groupHolidayCampsByBreak } from "@/lib/holiday-camp-dates";
import { resolveWhenPreset } from "@/lib/when-presets";
import HandDrawnIcon from "@/components/HandDrawnIcon";
import ListingRail from "@/components/ListingRail";
import {
  DESKTOP_SQUARE_GRID_CLASS,
  DESKTOP_SQUARE_IMAGE_SIZES,
  MOBILE_RAIL_CARD_CLASS,
  MOBILE_RAIL_IMAGE_SIZES,
  MobileListingSquareCard,
  MobileSquareCardRail,
} from "@/components/MobileListingSquareCard";
import MobileFilterSheet from "@/components/MobileFilterSheet";
import {
  ArrowUpDown,
  ChevronDown,
  SlidersHorizontal,
  X,
} from "lucide-react";

/** Cards shown in each homepage preview row (one desktop row at xl). */
const HOME_PREVIEW_COUNT = 4;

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

const AGE_SELECT_OPTIONS = Array.from({ length: 19 }, (_, age) => age);

interface Props {
  activities: EnrichedActivity[];
  organizations?: OrganizationProfile[];
  /** Average rating + count keyed by organization slug. */
  reviewSummaries?: Record<string, OrganizationReviewSummary>;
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
  /** Hide the in-results desktop filter row (homepage uses DiscoverySearchPanel). */
  hideInlineFilters?: boolean;
  /** Hide the duplicate mobile Filters sheet trigger when an inline search/filter bar is already shown above. */
  hideMobileFilterButton?: boolean;
  /**
   * Homepage browse mode: when filters are clear, show a shuffled org row
   * (See all). Also keeps the org strip on activities browse
   * (`looking=activities`) when no real filters are set.
   */
  previewRows?: boolean;
  /**
   * When true with previewRows, render Organizations after Explore results
   * (bottom of the home page) instead of above the activity grid.
   */
  organizationsAtBottom?: boolean;
  /** Match the homepage hero width and side padding. */
  heroAligned?: boolean;
  /** Hide the in-results heading when the page already has its own. */
  hideHeading?: boolean;
  /** Filters resolved on the server from the URL so first paint matches the query. */
  initialFilters: ActivityFilters;
  /** Kept for callers; activity lists default to date, time, then age. */
  listOrder?: "shuffle" | "date";
  /** Split school break camps under each listed break. */
  groupBySchoolBreak?: boolean;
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
  if (filters.lookingFor && filters.lookingFor !== "everything") {
    params.set("looking", filters.lookingFor);
  }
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
  setList("price", filters.prices ?? []);
  setList("registration", filters.registrations ?? []);
  setList("commitment", filters.commitments ?? []);
  setList("caregiver", filters.caregivers ?? []);
  setList("pickup", filters.schoolPickups ?? []);
  setList("duration", filters.durations ?? []);
  setList("accessibility", filters.accessibility ?? []);
  setList("amenity", filters.amenities ?? []);
  setList("kidFeature", filters.kidFeatures ?? []);
  setList("season", filters.seasons ?? []);
  setList("breaks", filters.schoolBreaks ?? []);
  setList("skill", filters.skillLevels ?? []);
  setList("setting", filters.settings ?? []);
  setList("venue", filters.venueTypes ?? []);
  if (filters.whenPreset) params.set("when", filters.whenPreset);
  if (filters.dateFrom) params.set("dateFrom", filters.dateFrom);
  if (filters.dateTo) params.set("dateTo", filters.dateTo);
  if (filters.customTimeFrom != null) {
    params.set("timeFrom", String(filters.customTimeFrom));
  }
  if (filters.customTimeTo != null) {
    params.set("timeTo", String(filters.customTimeTo));
  }
  if (filters.openNow) params.set("openNow", "1");
  if (filters.freeAdmission) params.set("free", "1");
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
  if (filters.sort && filters.sort !== "default") {
    params.set("sort", filters.sort);
  }
  return params.toString();
}

function sameFilters(a: ActivityFilters, b: ActivityFilters): boolean {
  return (
    a.search === b.search &&
    a.lookingFor === b.lookingFor &&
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
    listKey(a.prices ?? []) === listKey(b.prices ?? []) &&
    listKey(a.registrations ?? []) === listKey(b.registrations ?? []) &&
    listKey(a.commitments ?? []) === listKey(b.commitments ?? []) &&
    listKey(a.caregivers ?? []) === listKey(b.caregivers ?? []) &&
    listKey(a.schoolPickups ?? []) === listKey(b.schoolPickups ?? []) &&
    listKey(a.durations ?? []) === listKey(b.durations ?? []) &&
    listKey(a.accessibility ?? []) === listKey(b.accessibility ?? []) &&
    listKey(a.amenities ?? []) === listKey(b.amenities ?? []) &&
    listKey(a.kidFeatures ?? []) === listKey(b.kidFeatures ?? []) &&
    listKey(a.seasons ?? []) === listKey(b.seasons ?? []) &&
    listKey(a.schoolBreaks ?? []) === listKey(b.schoolBreaks ?? []) &&
    listKey(a.skillLevels ?? []) === listKey(b.skillLevels ?? []) &&
    listKey(a.settings ?? []) === listKey(b.settings ?? []) &&
    listKey(a.venueTypes ?? []) === listKey(b.venueTypes ?? []) &&
    a.whenPreset === b.whenPreset &&
    a.dateFrom === b.dateFrom &&
    a.dateTo === b.dateTo &&
    a.customTimeFrom === b.customTimeFrom &&
    a.customTimeTo === b.customTimeTo &&
    a.openNow === b.openNow &&
    a.freeAdmission === b.freeAdmission &&
    a.sort === b.sort &&
    a.age === b.age &&
    a.ageMin === b.ageMin &&
    a.ageMax === b.ageMax
  );
}

export default function ActivitiesClient({
  activities,
  organizations = [],
  reviewSummaries = {},
  title = "Browse Activities",
  subtitle,
  defaultType = "all",
  defaultNeighborhood = "all",
  emptyLabel = "activities",
  groupedCards = false,
  showCategoryPills = false,
  hideInlineFilters = false,
  hideMobileFilterButton = false,
  previewRows = false,
  organizationsAtBottom = false,
  heroAligned = false,
  hideHeading = false,
  initialFilters,
  listOrder = "shuffle",
  groupBySchoolBreak = false,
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
  const [mobileSheetOpen, setMobileSheetOpen] = useState(false);
  const [showFilters, setShowFilters] = useState(
    initialFilters.subcategories.length > 0 ||
      initialFilters.locationBands.length > 0 ||
      initialFilters.days.length > 0 ||
      initialFilters.startTimes.length > 0 ||
      initialFilters.months.length > 0 ||
      initialFilters.ages.length > 0 ||
      initialFilters.age !== null ||
      initialFilters.ageMin !== null ||
      initialFilters.ageMax !== null
  );

  const {
    search,
    categories,
    category,
    subcategory,
    locationBand,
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
    (
      next: ActivityFilters,
      options?: { keepSearchView?: boolean; replace?: boolean }
    ) => {
      const params = new URLSearchParams(buildQuery(next, defaultType));
      const keepSearchView = options?.keepSearchView !== false;
      if (keepSearchView && searchParams.get("searched") === "1") {
        params.set("searched", "1");
      }
      const qs = params.toString();
      const current = searchParams.toString();
      if (qs === current) return;
      setRecentWrittenQs((prev) => [...prev.slice(-8), qs]);
      const href = qs ? `${pathname}?${qs}` : pathname;
      startTransition(() => {
        if (options?.replace) router.replace(href, { scroll: false });
        else router.push(href, { scroll: false });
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
        searchTimer.current = setTimeout(
          () => writeUrl(next, { replace: true }),
          250
        );
        return;
      }
      writeUrl(next);
    },
    [defaultType, writeUrl]
  );

  // Activity lists default to date, then time, then age. Organization
  // strips in search results stay on the daily shuffle.
  const dayKey = useMemo(() => calendarDayKey(), []);
  const orderedActivities = useMemo(() => activities, [activities]);
  const shuffledOrganizations = useMemo(
    () => shuffleForDay(organizations, dayKey),
    [organizations, dayKey]
  );
  const filtered = useMemo(
    () => filterActivities(orderedActivities, filters),
    [orderedActivities, filters]
  );
  const sorted = useMemo(() => {
    // School break camps arrive pre-sorted by start date, then time.
    if (listOrder === "date" && filters.sort === "default") return filtered;
    return sortActivities(filtered, filters.sort, filters);
  }, [filtered, filters, listOrder]);
  const mobileActivityCategoryGroups = useMemo(
    () =>
      groupItemsByCategory(sorted, (activity) =>
        displayPrimaryCategory(activity["Primary Category"])
      ),
    [sorted]
  );
  const schoolBreakGroups = useMemo(() => {
    if (!groupBySchoolBreak) return [];
    const explicitFrom = filters.dateFrom.trim();
    const explicitTo = filters.dateTo.trim();
    const whenRange = resolveWhenPreset(filters.whenPreset).range;
    const from = explicitFrom || explicitTo || whenRange?.from || "";
    const to = explicitTo || explicitFrom || whenRange?.to || "";
    const visibleRange = from || to ? { from: from || to, to: to || from } : null;
    return groupHolidayCampsByBreak(sorted, visibleRange);
  }, [
    filters.dateFrom,
    filters.dateTo,
    filters.whenPreset,
    groupBySchoolBreak,
    sorted,
  ]);
  const filteredOrgs = useMemo(
    () => filterOrganizations(shuffledOrganizations, filters),
    [shuffledOrganizations, filters]
  );
  const totalResultCount = sorted.length + filteredOrgs.length;

  const availableSubcategories = useMemo(
    () => subcategoriesPresentOnActivities(activities, categories),
    [activities, categories]
  );

  const hasActiveFilters =
    Boolean(search.trim()) ||
    categories.length > 0 ||
    filters.subcategories.length > 0 ||
    filters.locationBands.length > 0 ||
    filters.days.length > 0 ||
    filters.startTimes.length > 0 ||
    filters.months.length > 0 ||
    filters.ages.length > 0 ||
    age !== null ||
    ageMin !== null ||
    ageMax !== null;

  const effectiveActivityTypes =
    filters.activityTypes && filters.activityTypes.length > 0
      ? filters.activityTypes
      : filters.activityType && filters.activityType !== "all"
        ? [filters.activityType]
        : [];

  /** Search/category/age/when/price/etc. — not looking-for or afterschool-type alone. */
  const hasRealDiscoveryFilters =
    hasActiveFilters ||
    (filters.prices?.length ?? 0) > 0 ||
    (filters.registrations?.length ?? 0) > 0 ||
    (filters.commitments?.length ?? 0) > 0 ||
    (filters.caregivers?.length ?? 0) > 0 ||
    (filters.schoolPickups?.length ?? 0) > 0 ||
    (filters.durations?.length ?? 0) > 0 ||
    (filters.accessibility?.length ?? 0) > 0 ||
    (filters.amenities?.length ?? 0) > 0 ||
    (filters.kidFeatures?.length ?? 0) > 0 ||
    (filters.seasons?.length ?? 0) > 0 ||
    (filters.schoolBreaks?.length ?? 0) > 0 ||
    (filters.skillLevels?.length ?? 0) > 0 ||
    (filters.settings?.length ?? 0) > 0 ||
    (filters.venueTypes?.length ?? 0) > 0 ||
    Boolean(filters.whenPreset) ||
    Boolean(filters.dateFrom) ||
    Boolean(filters.dateTo) ||
    filters.customTimeFrom != null ||
    filters.customTimeTo != null ||
    Boolean(filters.openNow) ||
    Boolean(filters.freeAdmission);

  const isAfterschoolTypeOnly =
    effectiveActivityTypes.length === 1 &&
    effectiveActivityTypes[0] === "Afterschool Program";

  /**
   * Clear Explore UWS browse: Organizations preview row.
   * Afterschool lives in the dedicated home strips above Explore UWS.
   */
  const showHomepagePreviewRows =
    previewRows &&
    !hasRealDiscoveryFilters &&
    filters.lookingFor === "everything" &&
    effectiveActivityTypes.length === 0;

  /**
   * Activities / afterschool browse without real discovery filters:
   * - `/?looking=activities` (Looking for → Activities)
   * - `/afterschool` → `/?type=Afterschool Program&looking=activities`
   * Keep the Organizations strip (placement: bottom when organizationsAtBottom).
   * Still hide for search/category/when/price/looking=places/other types/etc.
   */
  const showOrganizationsOnActivitiesBrowse =
    previewRows &&
    !hasRealDiscoveryFilters &&
    filters.lookingFor === "activities" &&
    (effectiveActivityTypes.length === 0 || isAfterschoolTypeOnly);

  const showOrganizationsStrip =
    showHomepagePreviewRows || showOrganizationsOnActivitiesBrowse;

  const previewOrgs = useMemo(() => {
    // looking=activities zeroes filteredOrgs — still show the same
    // daily-shuffled org strip as clear home.
    const source = showOrganizationsOnActivitiesBrowse
      ? shuffledOrganizations
      : filteredOrgs;
    return source.slice(0, HOME_PREVIEW_COUNT);
  }, [
    showOrganizationsOnActivitiesBrowse,
    shuffledOrganizations,
    filteredOrgs,
  ]);
  const clearFilters = () => {
    const cleared: ActivityFilters = {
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
      sort: filters.sort,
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
    writeUrl(cleared, { keepSearchView: false });
  };

  const clearSheetFilters = () => {
    const cleared: ActivityFilters = {
      ...filters,
      ...emptyExtendedFilters(),
      lookingFor: filters.lookingFor,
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
  const showPlaces = filters.lookingFor !== "activities" && filteredOrgs.length > 0;
  const showActivities = filters.lookingFor !== "places";
  const resultsCopy = searchResultsCopy({
    search,
    filters,
    programCount: showActivities ? sorted.length : 0,
    placeCount: showPlaces ? filteredOrgs.length : 0,
    defaultTitle: title,
    defaultSubtitle: subtitle,
  });
  const showResultsBack =
    pathname === "/" &&
    (Boolean(search.trim()) || hasRealDiscoveryFilters);
  const hideDefaultBrowseCopy =
    hideHeading && resultsCopy.title === title;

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
    | { key: string; label: string; kind: "month"; value: string };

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
        label: String(a),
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

    return chips;
  }, [filters]);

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
        const allowed = new Set(
          subcategoriesPresentOnActivities(activities, nextCategories)
        );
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
    }
  };

  const activeSheetFilterCount = activeMobileChips.length;
  const mobileCountNoun = isAfterschoolTab
    ? filtered.length === 1
      ? "program"
      : "programs"
    : filtered.length === 1
      ? "activity"
      : "activities";

  const onFormSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (searchTimer.current) clearTimeout(searchTimer.current);
    writeUrl(filters);
  };

  const filterSelectClass =
    "w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-center text-sm focus:outline-none focus:ring-2 focus:ring-[#FFEEAE]";

  return (
    <div
      className={`${
        heroAligned ? "max-w-6xl md:px-6" : groupedCards ? "max-w-7xl" : "max-w-6xl"
      } mx-auto px-5 pt-2 pb-8 ${heroAligned ? "" : "md:px-4"} md:py-8 ${isPending ? "opacity-90" : ""}`}
    >
      {showResultsBack ? (
        <div className="mb-3">
          <PageBackLink href="/" />
        </div>
      ) : null}
      <div className="mb-3 text-left md:mb-5 md:flex md:items-end md:justify-between md:gap-4">
        <div>
          {hideDefaultBrowseCopy ? null : (
          <h1 className="mb-1 text-[26px] font-extrabold tracking-tight text-[#292336] md:text-3xl">
            {resultsCopy.title}
          </h1>
          )}
          {hideDefaultBrowseCopy ? null : resultsCopy.subtitle ? (
            <p className="text-sm text-gray-500">{resultsCopy.subtitle}</p>
          ) : (
            <>
              <p className="hidden text-sm text-gray-500 md:block">
                {totalResultCount} {emptyLabel}
                {filteredOrgs.length > 0 && sorted.length > 0 && (
                  <span className="text-gray-400">
                    {" "}
                    · {sorted.length} {sorted.length === 1 ? "program" : "programs"} ·{" "}
                    {filteredOrgs.length}{" "}
                    {filteredOrgs.length === 1 ? "place" : "places"}
                  </span>
                )}
                {search.trim() && (
                  <span className="text-gray-400"> matching “{search.trim()}”</span>
                )}
              </p>
              <p className="text-[13px] font-medium text-[#6B6578] md:hidden">
                {totalResultCount} {mobileCountNoun}
                {search.trim() && (
                  <span className="text-[#8A8494]"> · matching “{search.trim()}”</span>
                )}
              </p>
            </>
          )}
        </div>

        {/* Desktop sort control */}
        <div className="hidden items-center gap-2 md:flex">
          <label
            htmlFor="desktop-sort-select"
            className="text-[13px] font-semibold text-[#6B6578]"
          >
            Sort by
          </label>
          <div className="relative inline-flex items-center">
            <ArrowUpDown
              className={`pointer-events-none absolute left-3 h-3.5 w-3.5 ${
                filters.sort !== "default" ? "text-[#292336]" : "text-[#6B6578]"
              }`}
              aria-hidden
            />
            <select
              id="desktop-sort-select"
              value={filters.sort}
              onChange={(e) =>
                update({ sort: e.target.value as ActivitySort })
              }
              className={`cursor-pointer appearance-none rounded-full border py-2 pl-8 pr-8 text-[13px] font-semibold text-[#292336] transition-colors focus:border-[#292336]/50 focus:outline-none focus:ring-2 focus:ring-[#FFEEAE] ${
                filters.sort !== "default"
                  ? "border-[#292336]/35 bg-[#FAF5EC] shadow-[0_1px_4px_rgba(41,35,54,0.08)]"
                  : "border-[#EAE1D4]/70 bg-white shadow-[0_1px_4px_rgba(41,35,54,0.05)] hover:border-[#FFD333]/80"
              }`}
            >
              {SORT_OPTIONS.map((opt) => (
                <option key={opt.id} value={opt.id}>
                  {opt.label}
                </option>
              ))}
            </select>
            <ChevronDown
              className="pointer-events-none absolute right-2.5 h-3.5 w-3.5 text-[#6B6578]"
              aria-hidden
            />
          </div>
        </div>
      </div>

      {/* Mobile search input on /activities where there is no HeroSearch */}
      {!isAfterschoolTab && !hideInlineFilters && (
        <form
          method="get"
          action={pathname}
          onSubmit={onFormSubmit}
          className="mb-3 md:hidden"
          role="search"
        >
          <div className="relative">
            <HandDrawnIcon
              name="search"
              className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2"
            />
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

      {/* Compact mobile filter + sort bar (< md) */}
      <div className="mb-4 md:hidden">
        <div className="flex items-center justify-between gap-2">
          {hideMobileFilterButton ? (
            <p className="min-w-0 truncate text-[13px] font-semibold text-[#6B6578]">
              {totalResultCount} {emptyLabel}
              {search.trim() && (
                <span className="text-[#8A8494]">
                  {" "}
                  · “{search.trim()}”
                </span>
              )}
            </p>
          ) : (
            <button
              type="button"
              onClick={() => setMobileSheetOpen(true)}
              aria-haspopup="dialog"
              aria-expanded={mobileSheetOpen}
              className={`inline-flex flex-shrink-0 items-center gap-2 rounded-full border px-4 py-2 text-[14px] font-bold transition-all active:scale-[0.98] ${
                activeSheetFilterCount > 0
                  ? "border-[#292336] bg-[#292336] text-white shadow-[0_2px_8px_rgba(41,35,54,0.2)]"
                  : "border-[#EAE1D4]/70 bg-white text-[#292336] shadow-[0_1px_4px_rgba(41,35,54,0.06)]"
              }`}
            >
              <SlidersHorizontal className="h-4 w-4" aria-hidden />
              <span>Filters</span>
              {activeSheetFilterCount > 0 && (
                <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-white px-1.5 text-[11px] font-extrabold text-[#292336]">
                  {activeSheetFilterCount}
                </span>
              )}
            </button>
          )}

          <div className="relative inline-flex min-w-0 max-w-[60%] items-center">
            <ArrowUpDown
              className={`pointer-events-none absolute left-3 h-3.5 w-3.5 ${
                filters.sort !== "default" ? "text-[#292336]" : "text-[#6B6578]"
              }`}
              aria-hidden
            />
            <select
              id="mobile-sort-select"
              aria-label="Sort programs"
              value={filters.sort}
              onChange={(e) =>
                update({ sort: e.target.value as ActivitySort })
              }
              className={`w-full cursor-pointer appearance-none truncate py-1.5 pl-8 pr-7 text-[12.5px] font-bold text-[#292336] transition-colors focus:border-[#292336]/50 focus:outline-none focus:ring-2 focus:ring-[#FFEEAE] ${
                filters.sort !== "default"
                  ? "sketch-pill-active bg-[#FAF5EC]"
                  : "sketch-pill bg-white"
              }`}
            >
              {SORT_OPTIONS.map((opt) => (
                <option key={opt.id} value={opt.id}>
                  {opt.id === "default" ? `Sort: ${opt.label}` : opt.label}
                </option>
              ))}
            </select>
            <ChevronDown
              className="pointer-events-none absolute right-2.5 h-3.5 w-3.5 text-[#6B6578]"
              aria-hidden
            />
          </div>
        </div>

        {!hideMobileFilterButton && activeMobileChips.length > 0 && (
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
                className="inline-flex items-center gap-1 rounded-full border border-[#292336]/15 bg-[#EFEAE0] px-2.5 py-1 text-[12px] font-semibold text-[#292336] transition-colors active:bg-[#E5DEC9]"
              >
                <span>{chip.label}</span>
                <X className="h-3 w-3 text-[#292336]/70" aria-hidden />
              </button>
            ))}
            <button
              type="button"
              onClick={clearSheetFilters}
              className="px-1.5 py-1 text-[12px] font-semibold text-[#6B6578] underline underline-offset-2 hover:text-[#292336] hover:underline hover:decoration-[#FFD333] hover:decoration-2"
            >
              Clear all
            </button>
          </div>
        )}
      </div>

      {showCategoryPills && (
        <div
          className="no-scrollbar -mx-5 -mt-0.5 mb-2 flex flex-nowrap items-center justify-start gap-2 overflow-x-auto overscroll-x-contain scroll-px-5 px-5 pt-2 pb-3 md:mx-0 md:mt-0 md:mb-4 md:flex-wrap md:gap-2.5 md:overflow-visible md:px-0 md:py-0"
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
            className={`category-pill shrink-0 whitespace-nowrap ${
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
                onClick={() => {
                  const nextCategories = active ? [] : [c];
                  const allowedSubs = new Set(
                    subcategoriesPresentOnActivities(activities, nextCategories)
                  );
                  update({
                    category: active ? "all" : c,
                    // Single-select pills: choosing one replaces any prior set.
                    categories: nextCategories,
                    subcategories: filters.subcategories.filter((s) =>
                      allowedSubs.has(s)
                    ),
                  });
                }}
                className={`category-pill category-pill--colored shrink-0 whitespace-nowrap ${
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

      {/* Inline desktop filters — skipped on homepage (DiscoverySearchPanel). */}
      {!isAfterschoolTab && !hideInlineFilters && (
      <form
        method="get"
        action={pathname}
        onSubmit={onFormSubmit}
        className="mb-5 hidden flex-wrap items-center justify-center gap-3 sm:justify-start md:flex"
        role="search"
      >
        <div className="relative min-w-56 flex-1">
          <HandDrawnIcon
            name="search"
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2"
          />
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
                onChange={(e) => {
                  const nextCat = e.target.value;
                  const nextCategories =
                    nextCat && nextCat !== "all" ? [nextCat] : [];
                  const allowed = new Set(
                    subcategoriesPresentOnActivities(activities, nextCategories)
                  );
                  update({
                    category: nextCat,
                    categories: nextCategories,
                    subcategories: filters.subcategories.filter((s) =>
                      allowed.has(s)
                    ),
                  });
                }}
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
                {availableSubcategories.map((s) => (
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
                <option value="">Age</option>
                {AGE_SELECT_OPTIONS.map((n) => (
                  <option key={n} value={n}>
                    {n}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1.5 block text-center text-xs font-semibold text-gray-600">
                Time
              </label>
              <select
                name="time"
                value={filters.startTimes[0] ?? "all"}
                onChange={(e) => {
                  const value = e.target.value;
                  const bucket = START_TIME_OPTIONS.find(
                    (opt) => opt.id === value
                  )?.id;
                  update({
                    startTimes: bucket ? [bucket] : [],
                    startTime: bucket ?? "all",
                  });
                }}
                className={filterSelectClass}
              >
                <option value="all">Any time</option>
                {TIME_OF_DAY_OPTIONS.map((opt) => (
                  <option key={opt.id} value={opt.id}>
                    {opt.label} ({opt.hint})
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
          </div>
        )}
      </form>
      )}

      {(() => {
        const renderOrgMobileCard = (org: OrganizationProfile) => {
          const media = resolveOrganizationSquareMedia(org);
          const category =
            normalizePrimaryCategory(org.categories[0]) ??
            org.categories[0] ??
            org.venueType ??
            null;
          const ageRange = formatOrganizationAgeRange(
            org.minimumAge,
            org.maximumAge
          );
          const daysSummary = locationHoursSummary(org);
          const meta =
            [
              ageRange !== "All ages" ? ageRange : null,
              org.crossStreets?.trim() || daysSummary || org.venueType || null,
              org.admission || org.costStructure || null,
            ]
              .filter(Boolean)
              .join(" · ") || ageRange;

          return (
            <li key={org.slug} className={MOBILE_RAIL_CARD_CLASS}>
              <MobileListingSquareCard
                title={org.name}
                href={`/organizations/${org.slug}`}
                category={category}
                imageSrc={media.src}
                imageFit={media.fit}
                imageAlt={media.alt}
                textFallback={media.textFallback}
                secondaryMeta={meta}
                reviewSummary={reviewSummaries[org.slug]}
                variant="rail"
                sizes={MOBILE_RAIL_IMAGE_SIZES}
              />
            </li>
          );
        };

        const organizationsSection = showOrganizationsStrip ? (
          <section aria-label="Organizations">
            <div className="mb-3 flex items-end justify-between gap-3">
              <h2 className="text-[12px] font-extrabold uppercase tracking-[0.12em] text-[#8A8494] md:text-sm md:font-bold md:text-[#B86E08]">
                Organizations
              </h2>
              <Link
                href="/organizations"
                className="inline-flex items-center gap-1 text-[13px] font-bold text-[#292336] transition-colors hover:text-[#292336] hover:underline hover:decoration-[#FFD333] hover:decoration-2"
              >
                <span>See all</span>
                <HandDrawnIcon name="arrow-right" className="h-4 w-4 shrink-0" />
              </Link>
            </div>
            <ListingRail
              frameClassName="relative -mx-5 overflow-hidden md:hidden"
              scrollerClassName="no-scrollbar flex flex-nowrap items-stretch gap-3.5 overflow-x-auto px-5 pb-1.5 pt-0.5 scroll-px-5 snap-x snap-proximity"
              ariaLabel="Organizations"
            >
              {previewOrgs.map(renderOrgMobileCard)}
            </ListingRail>
            <ul className={DESKTOP_SQUARE_GRID_CLASS} aria-label="Organizations">
              {previewOrgs.map((org) => {
                const media = resolveOrganizationSquareMedia(org);
                const category =
                  normalizePrimaryCategory(org.categories[0]) ??
                  org.categories[0] ??
                  org.venueType ??
                  null;
                const ageRange = formatOrganizationAgeRange(
                  org.minimumAge,
                  org.maximumAge
                );
                const daysSummary = locationHoursSummary(org);
                const meta =
                  [
                    ageRange !== "All ages" ? ageRange : null,
                    org.crossStreets?.trim() ||
                      daysSummary ||
                      org.venueType ||
                      null,
                    org.admission || org.costStructure || null,
                  ]
                    .filter(Boolean)
                    .join(" · ") || ageRange;
                return (
                  <li key={org.slug}>
                    <MobileListingSquareCard
                      title={org.name}
                      href={`/organizations/${org.slug}`}
                      category={category}
                      imageSrc={media.src}
                      imageFit={media.fit}
                      imageAlt={media.alt}
                      textFallback={media.textFallback}
                      secondaryMeta={meta}
                      reviewSummary={reviewSummaries[org.slug]}
                      variant="rail"
                      sizes={DESKTOP_SQUARE_IMAGE_SIZES}
                    />
                  </li>
                );
              })}
            </ul>
          </section>
        ) : null;

        if (showHomepagePreviewRows) {
          return (
            <div className="space-y-10">{organizationsSection}</div>
          );
        }

        const orgsBeforeResults =
          showOrganizationsStrip && !organizationsAtBottom;
        const orgsAfterResults =
          showOrganizationsStrip && organizationsAtBottom;

        const placesSection = showPlaces ? (
          <section aria-label="Places">
            <div className="md:hidden">
              <MobileSquareCardRail
                title="Places"
                headingId="activities-places-mobile-heading"
                count={filteredOrgs.length}
                ariaLabel="Places"
              >
                {filteredOrgs.map(renderOrgMobileCard)}
              </MobileSquareCardRail>
            </div>
            {showActivities && (
              <h2 className="mb-3 hidden text-sm font-bold uppercase tracking-[0.12em] text-[#B86E08] md:block">
                Places
              </h2>
            )}
            <ul className={DESKTOP_SQUARE_GRID_CLASS} aria-label="Places">
              {filteredOrgs.map((org) => {
                const media = resolveOrganizationSquareMedia(org);
                const category =
                  normalizePrimaryCategory(org.categories[0]) ??
                  org.categories[0] ??
                  org.venueType ??
                  null;
                const ageRange = formatOrganizationAgeRange(
                  org.minimumAge,
                  org.maximumAge
                );
                const daysSummary = locationHoursSummary(org);
                const meta =
                  [
                    ageRange !== "All ages" ? ageRange : null,
                    org.crossStreets?.trim() ||
                      daysSummary ||
                      org.venueType ||
                      null,
                    org.admission || org.costStructure || null,
                  ]
                    .filter(Boolean)
                    .join(" · ") || ageRange;
                return (
                  <li key={org.slug}>
                    <MobileListingSquareCard
                      title={org.name}
                      href={`/organizations/${org.slug}`}
                      category={category}
                      imageSrc={media.src}
                      imageFit={media.fit}
                      imageAlt={media.alt}
                      textFallback={media.textFallback}
                      secondaryMeta={meta}
                      reviewSummary={reviewSummaries[org.slug]}
                      variant="rail"
                      sizes={DESKTOP_SQUARE_IMAGE_SIZES}
                    />
                  </li>
                );
              })}
            </ul>
          </section>
        ) : null;

        const activitiesSection =
          showActivities && sorted.length > 0 ? (
            <section
              aria-label={
                isAfterschoolTypeOnly
                  ? "Afterschool activities"
                  : "Programs and activities"
              }
            >
              {(showPlaces || showOrganizationsStrip) && (
                <h2 className="mb-3 hidden text-sm font-bold uppercase tracking-[0.12em] text-[#B86E08] md:block">
                  {isAfterschoolTypeOnly
                    ? "Afterschool activities"
                    : "Programs & activities"}
                </h2>
              )}

              {groupBySchoolBreak ? (
                <div className="space-y-8">
                  {schoolBreakGroups.map((group) => (
                    <section
                      key={group.id}
                      aria-labelledby={`school-break-${group.id}`}
                    >
                      <h2
                        id={`school-break-${group.id}`}
                        className="mb-3"
                      >
                        <span className="sketch-pill inline-flex bg-[#FFEEAE] px-3.5 py-1.5 text-[13px] font-extrabold text-[#292336]">
                          {group.label}
                        </span>
                      </h2>
                      <ul
                        className="grid grid-cols-2 gap-3 md:hidden"
                        aria-label={`${group.label} camps`}
                      >
                        {group.activities.map((activity) => {
                          const org = activityOrgName(activity);
                          const category = displayPrimaryCategory(
                            activity["Primary Category"]
                          );
                          const media = resolveActivitySquareMedia(
                            activity,
                            org
                          );
                          return (
                            <li key={activity["Activity ID"]}>
                              <MobileListingSquareCard
                                title={activity["Activity Name"]}
                                href={activityDetailHref(activity)}
                                orgName={org}
                                category={category}
                                imageSrc={media.src}
                                imageFit={media.fit}
                                imageAlt={media.alt}
                                textFallback={media.textFallback}
                                secondaryMeta={activitySquareMeta(
                                  activity,
                                  "schedule"
                                )}
                                variant="rail"
                                sizes="(max-width: 767px) 50vw, 200px"
                              />
                            </li>
                          );
                        })}
                      </ul>
                      <ul
                        className={DESKTOP_SQUARE_GRID_CLASS}
                        aria-label={`${group.label} camps`}
                      >
                        {group.activities.map((activity) => {
                          const org = activityOrgName(activity);
                          const category = displayPrimaryCategory(
                            activity["Primary Category"]
                          );
                          const media = resolveActivitySquareMedia(
                            activity,
                            org
                          );
                          return (
                            <li key={activity["Activity ID"]}>
                              <MobileListingSquareCard
                                title={activity["Activity Name"]}
                                href={activityDetailHref(activity)}
                                orgName={org}
                                category={category}
                                imageSrc={media.src}
                                imageFit={media.fit}
                                imageAlt={media.alt}
                                textFallback={media.textFallback}
                                secondaryMeta={activitySquareMeta(
                                  activity,
                                  "schedule"
                                )}
                                variant="rail"
                                sizes={DESKTOP_SQUARE_IMAGE_SIZES}
                              />
                            </li>
                          );
                        })}
                      </ul>
                    </section>
                  ))}
                </div>
              ) : (
                <>
              {listOrder === "date" ? (
                <ul
                  className="grid grid-cols-2 gap-3 md:hidden"
                  aria-label="Programs and activities"
                >
                  {sorted.map((activity) => {
                    const org = activityOrgName(activity);
                    const category = displayPrimaryCategory(
                      activity["Primary Category"]
                    );
                    const media = resolveActivitySquareMedia(activity, org);
                    return (
                      <li key={activity["Activity ID"]}>
                        <MobileListingSquareCard
                          title={activity["Activity Name"]}
                          href={activityDetailHref(activity)}
                          orgName={org}
                          category={category}
                          imageSrc={media.src}
                          imageFit={media.fit}
                          imageAlt={media.alt}
                          textFallback={media.textFallback}
                          secondaryMeta={activitySquareMeta(
                            activity,
                            "schedule"
                          )}
                          variant="rail"
                          sizes="(max-width: 767px) 50vw, 200px"
                        />
                      </li>
                    );
                  })}
                </ul>
              ) : (
              <div className="space-y-6 md:hidden">
                {mobileActivityCategoryGroups.map((group) => (
                  <MobileSquareCardRail
                    key={group.key}
                    title={group.label}
                    headingId={`activities-cat-${group.key}`}
                    count={group.items.length}
                    ariaLabel={`${group.label} programs`}
                  >
                    {group.items.map((activity) => {
                      const org = activityOrgName(activity);
                      const category = displayPrimaryCategory(
                        activity["Primary Category"]
                      );
                      const media = resolveActivitySquareMedia(activity, org);
                      return (
                        <li
                          key={activity["Activity ID"]}
                          className={MOBILE_RAIL_CARD_CLASS}
                        >
                          <MobileListingSquareCard
                            title={activity["Activity Name"]}
                            href={activityDetailHref(activity)}
                            orgName={org}
                            category={category}
                            imageSrc={media.src}
                            imageFit={media.fit}
                            imageAlt={media.alt}
                            textFallback={media.textFallback}
                            secondaryMeta={activitySquareMeta(
                              activity,
                              "schedule"
                            )}
                            variant="rail"
                            sizes={MOBILE_RAIL_IMAGE_SIZES}
                          />
                        </li>
                      );
                    })}
                  </MobileSquareCardRail>
                ))}
              </div>
              )}

              <ul
                className={DESKTOP_SQUARE_GRID_CLASS}
                aria-label={
                  isAfterschoolTypeOnly
                    ? "Afterschool activities"
                    : "Programs and activities"
                }
              >
                {sorted.map((activity) => {
                  const org = activityOrgName(activity);
                  const category = displayPrimaryCategory(
                    activity["Primary Category"]
                  );
                  const media = resolveActivitySquareMedia(activity, org);
                  return (
                    <li key={activity["Activity ID"]}>
                      <MobileListingSquareCard
                        title={activity["Activity Name"]}
                        href={activityDetailHref(activity)}
                        orgName={org}
                        category={category}
                        imageSrc={media.src}
                        imageFit={media.fit}
                        imageAlt={media.alt}
                        textFallback={media.textFallback}
                        secondaryMeta={activitySquareMeta(activity, "schedule")}
                        variant="rail"
                        sizes={DESKTOP_SQUARE_IMAGE_SIZES}
                      />
                    </li>
                  );
                })}
              </ul>
                </>
              )}
            </section>
          ) : null;

        return (
          <div className="space-y-10">
            {orgsBeforeResults && organizationsSection}

            {totalResultCount === 0 ? (
              <div className="text-center py-16">
                <HandDrawnIcon name="search" className="mx-auto mb-3 h-12 w-12" />
                <h3 className="text-lg font-semibold text-gray-700 mb-1">
                  {resultsCopy.title}
                </h3>
                <p className="text-sm text-gray-500 mb-4">
                  {resultsCopy.subtitle || "Try a different search term or clear filters"}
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
              <div className="space-y-8">
                {organizationsAtBottom ? (
                  <>
                    {activitiesSection}
                    {placesSection}
                  </>
                ) : (
                  <>
                    {placesSection}
                    {activitiesSection}
                  </>
                )}
              </div>
            )}

            {orgsAfterResults && organizationsSection}
          </div>
        );
      })()}

      <MobileFilterSheet
        open={mobileSheetOpen}
        onClose={() => setMobileSheetOpen(false)}
        activities={activities}
        filters={filters}
        onUpdate={update}
        onClearAll={clearSheetFilters}
        matchingCount={totalResultCount}
        itemNoun={isAfterschoolTab ? "program" : "activity"}
      />
    </div>
  );
}

export type { ActivityFilters };
