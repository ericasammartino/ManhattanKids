import type { EnrichedActivity } from "@/types";
import {
  extractSearchDays,
  normalizeDay,
  normalizeMonth,
  sessionRunsOnDay,
  type DayOfWeek,
} from "@/lib/taxonomy";
import { formatFrequencyLabel, minPriceAmount } from "@/lib/session-display";

export const START_TIME_OPTIONS = [
  { id: "2-5pm", label: "2–5 pm" },
  { id: "5pm-plus", label: "5 pm or later" },
] as const;

export type StartTimeBucket = (typeof START_TIME_OPTIONS)[number]["id"];

export const SORT_OPTIONS = [
  { id: "default", label: "Recommended" },
  { id: "start-asc", label: "Start time: earliest" },
  { id: "start-desc", label: "Start time: latest" },
  { id: "age-asc", label: "Age: youngest first" },
  { id: "price-asc", label: "Price: low to high" },
  { id: "name-asc", label: "Name: A–Z" },
] as const;

export type ActivitySort = (typeof SORT_OPTIONS)[number]["id"];

const VALID_START_TIME_IDS = new Set<string>(
  START_TIME_OPTIONS.map((o) => o.id)
);

const VALID_SORT_IDS = new Set<string>(SORT_OPTIONS.map((o) => o.id));

export function parseStartTimeMinutes(
  raw: string | null | undefined
): number | null {
  if (!raw) return null;
  const trimmed = String(raw).trim();
  const match = trimmed.match(/^(\d{1,2}):(\d{2})(?:\s*([AaPp][Mm]))?$/);
  if (!match) return null;
  let hours = Number(match[1]);
  const minutes = Number(match[2]);
  if (!Number.isFinite(hours) || !Number.isFinite(minutes)) return null;
  if (minutes < 0 || minutes > 59) return null;
  const meridiem = match[3]?.toLowerCase();
  if (meridiem === "pm") {
    if (hours < 1 || hours > 12) return null;
    if (hours < 12) hours += 12;
  } else if (meridiem === "am") {
    if (hours < 1 || hours > 12) return null;
    if (hours === 12) hours = 0;
  } else if (hours < 0 || hours > 23) {
    return null;
  }
  return hours * 60 + minutes;
}

export function sessionMatchesStartTime(
  startTimeRaw: string | null | undefined,
  bucket: StartTimeBucket
): boolean {
  const mins = parseStartTimeMinutes(startTimeRaw);
  if (mins === null) return false;
  if (bucket === "2-5pm") {
    return mins >= 14 * 60 && mins < 17 * 60;
  }
  if (bucket === "5pm-plus") {
    return mins >= 17 * 60;
  }
  return false;
}

export type ActivityFilters = {
  search: string;
  /** Empty array means all categories. */
  categories: string[];
  subcategories: string[];
  neighborhood: string;
  /** UWS cross-street band ids; empty = Entire UWS. */
  locationBands: string[];
  activityTypes: string[];
  schedulePatterns: string[];
  /** Selected ages; empty = all ages. */
  ages: number[];
  days: string[];
  /** Selected session start-time buckets; empty = any start time. */
  startTimes: StartTimeBucket[];
  /** Selected calendar months (e.g. "January"); empty = any month. */
  months: string[];
  /** Selected results sort order; "default" preserves daily-shuffled order. */
  sort: ActivitySort;
  /** @deprecated Prefer `ages`. */
  age: number | null;
  ageMin: number | null;
  ageMax: number | null;
  /** Legacy single-value mirrors for older callers. */
  category: string;
  subcategory: string;
  locationBand: string;
  activityType: string;
  schedulePattern: string;
  day: string;
  startTime: StartTimeBucket | "all";
  month: string;
};

function first(
  value: string | string[] | undefined
): string | undefined {
  if (Array.isArray(value)) return value[0];
  return value;
}

function parseList(raw: string | string[] | undefined): string[] {
  if (Array.isArray(raw)) {
    return raw
      .flatMap((v) => String(v).split(","))
      .map((s) => s.trim())
      .filter(Boolean);
  }
  if (!raw) return [];
  return String(raw)
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
}

function parseAge(raw: string | undefined): number | null {
  if (!raw) return null;
  const n = parseInt(raw, 10);
  return Number.isFinite(n) ? n : null;
}

function parseAges(raw: string | string[] | undefined): number[] {
  return parseList(raw)
    .map((s) => parseInt(s, 10))
    .filter((n) => Number.isFinite(n));
}

export function resolveActivityFilters(
  searchParams: Record<string, string | string[] | undefined>,
  options: { defaultType?: string; defaultNeighborhood?: string } = {}
): ActivityFilters {
  const defaultType = options.defaultType ?? "all";
  const search = first(searchParams.search)?.trim() ?? "";
  const fromUrlNeighborhood = first(searchParams.neighborhood);
  const neighborhood =
    fromUrlNeighborhood ??
    (search
      ? "all"
      : (options.defaultNeighborhood ?? "all"));

  const categories = parseList(searchParams.category).filter((c) => c !== "all");
  const subcategories = parseList(searchParams.subcategory).filter(
    (s) => s !== "all"
  );
  const days = Array.from(
    new Set(
      parseList(searchParams.day)
        .filter((d) => d !== "all")
        .map((d) => normalizeDay(d))
        .filter((d): d is DayOfWeek => Boolean(d))
    )
  );
  const startTimes = Array.from(
    new Set(
      parseList(searchParams.time).filter((t): t is StartTimeBucket =>
        VALID_START_TIME_IDS.has(t)
      )
    )
  );
  const months = Array.from(
    new Set(
      parseList(searchParams.month)
        .filter((m) => m !== "all")
        .map((m) => normalizeMonth(m))
        .filter((m): m is NonNullable<typeof m> => Boolean(m))
    )
  );
  const locationBands = parseList(searchParams.location).filter(
    (l) => l !== "all"
  );
  const ages: number[] = parseAges(searchParams.age);

  let activityTypes = parseList(searchParams.type).filter((t) => t !== "all");
  if (activityTypes.length === 0 && defaultType !== "all") {
    activityTypes = [defaultType];
  }
  const schedulePatterns = parseList(searchParams.schedule).filter(
    (s) => s !== "all"
  );

  const ageRaw = first(searchParams.age);
  const ageMinRaw = first(searchParams.ageMin);
  const ageMaxRaw = first(searchParams.ageMax);

  let age = ages.length === 1 ? ages[0] : parseAge(ageRaw);
  const ageMin = parseAge(ageMinRaw);
  const ageMax = parseAge(ageMaxRaw);
  if (age === null && ageMin !== null && ageMax === null) {
    age = ageMin;
  }
  if (ages.length === 0 && age !== null) {
    ages.push(age);
  }

  const rawSort = first(searchParams.sort)?.trim();
  const sort: ActivitySort =
    rawSort && VALID_SORT_IDS.has(rawSort)
      ? (rawSort as ActivitySort)
      : "default";

  return {
    search,
    categories,
    subcategories,
    neighborhood,
    locationBands,
    activityTypes,
    schedulePatterns,
    ages,
    days,
    startTimes,
    months,
    sort,
    age,
    ageMin,
    ageMax,
    category: categories[0] ?? "all",
    subcategory: subcategories[0] ?? "all",
    locationBand: locationBands[0] ?? "all",
    activityType: activityTypes[0] ?? defaultType,
    schedulePattern: schedulePatterns[0] ?? "all",
    day: days[0] ?? "all",
    startTime: startTimes[0] ?? "all",
    month: months[0] ?? "all",
  };
}

export function encodeFilterList(values: string[]): string | null {
  const cleaned = values.filter(Boolean);
  return cleaned.length ? cleaned.join(",") : null;
}

function asFiniteNumber(value: unknown): number | null {
  if (value === null || value === undefined || value === "") return null;
  const n = typeof value === "number" ? value : Number(value);
  return Number.isFinite(n) ? n : null;
}

export function getActiveStartTimes(
  filters?: Partial<Pick<ActivityFilters, "startTimes" | "startTime">>
): StartTimeBucket[] {
  if (filters?.startTimes && filters.startTimes.length > 0) {
    return filters.startTimes;
  }
  if (filters?.startTime && filters.startTime !== "all") {
    return [filters.startTime];
  }
  return [];
}

/**
 * Resolve active day constraints from both the explicit Day filter and any
 * day names typed in the search bar.
 */
export function getActiveFilterDays(
  filters?: Partial<Pick<ActivityFilters, "days" | "day" | "search">>
): DayOfWeek[] {
  const rawExplicit =
    filters?.days && filters.days.length > 0
      ? filters.days
      : filters?.day && filters.day !== "all"
        ? [filters.day]
        : [];
  const explicitDays = Array.from(
    new Set(
      rawExplicit
        .map((d) => normalizeDay(d))
        .filter((d): d is DayOfWeek => Boolean(d))
    )
  );
  const searchDays = extractSearchDays(filters?.search).days;

  if (explicitDays.length > 0 && searchDays.length > 0) {
    const overlap = explicitDays.filter((d) => searchDays.includes(d));
    if (overlap.length > 0) return overlap;
    return Array.from(new Set([...explicitDays, ...searchDays]));
  }
  return explicitDays.length > 0 ? explicitDays : searchDays;
}

function relevantStartTimeMinutes(
  activity: EnrichedActivity,
  filters?: Partial<ActivityFilters>
): number[] {
  const allSessions = activity.sessions ?? [];
  if (allSessions.length === 0) return [];

  const activeDays = getActiveFilterDays(filters);
  const activeStartTimes = getActiveStartTimes(filters);

  if (activeDays.length > 0 || activeStartTimes.length > 0) {
    const matchingMins = allSessions
      .filter(
        (s) =>
          (activeDays.length === 0 ||
            activeDays.some((d) => sessionRunsOnDay(s["Days of the Week"], d))) &&
          (activeStartTimes.length === 0 ||
            activeStartTimes.some((t) =>
              sessionMatchesStartTime(s["Start Time"], t)
            ))
      )
      .map((s) => parseStartTimeMinutes(s["Start Time"]))
      .filter((m): m is number => m !== null);
    if (matchingMins.length > 0) return matchingMins;
  }

  return allSessions
    .map((s) => parseStartTimeMinutes(s["Start Time"]))
    .filter((m): m is number => m !== null);
}

function activitySortAgeBounds(activity: EnrichedActivity): {
  min: number | null;
  max: number | null;
} {
  let min = asFiniteNumber(activity["Age Minimum"]);
  let max = asFiniteNumber(activity["Age Maximum"]);
  if (min !== null || max !== null) return { min, max };

  for (const session of activity.sessions ?? []) {
    const sMin = asFiniteNumber(session["Minimum Age Override"]);
    const sMax = asFiniteNumber(session["Maximum Age Override"]);
    if (sMin !== null) min = min === null ? sMin : Math.min(min, sMin);
    if (sMax !== null) max = max === null ? sMax : Math.max(max, sMax);
  }
  return { min, max };
}

function activitySortMinPrice(activity: EnrichedActivity): number | null {
  const sessions = activity.sessions ?? [];
  const sessionMin = minPriceAmount(sessions);
  if (sessionMin !== null) return sessionMin;
  if (sessions.some((s) => formatFrequencyLabel(s.Frequency) === "free")) {
    return 0;
  }
  return asFiniteNumber(activity["Price Minimum"]);
}

function compareNullableAsc(a: number | null, b: number | null): number {
  if (a === null && b === null) return 0;
  if (a === null) return 1;
  if (b === null) return -1;
  return a - b;
}

function compareNullableDesc(a: number | null, b: number | null): number {
  if (a === null && b === null) return 0;
  if (a === null) return 1;
  if (b === null) return -1;
  return b - a;
}

function compareActivityNames(a: EnrichedActivity, b: EnrichedActivity): number {
  const nameA = (a["Activity Name"] ?? "").trim();
  const nameB = (b["Activity Name"] ?? "").trim();
  return nameA.localeCompare(nameB, "en", {
    sensitivity: "base",
    numeric: true,
  });
}

export function sortActivities(
  activities: EnrichedActivity[],
  sort: ActivitySort,
  filters?: Partial<ActivityFilters>
): EnrichedActivity[] {
  if (sort === "default" || activities.length <= 1) return activities;

  if (sort === "name-asc") {
    return [...activities].sort(compareActivityNames);
  }

  if (sort === "start-asc" || sort === "start-desc") {
    const keyed = activities.map((activity) => {
      const mins = relevantStartTimeMinutes(activity, filters);
      const value =
        mins.length === 0
          ? null
          : sort === "start-asc"
            ? Math.min(...mins)
            : Math.max(...mins);
      return { activity, value };
    });
    keyed.sort((a, b) => {
      const cmp =
        sort === "start-asc"
          ? compareNullableAsc(a.value, b.value)
          : compareNullableDesc(a.value, b.value);
      return cmp !== 0 ? cmp : compareActivityNames(a.activity, b.activity);
    });
    return keyed.map((k) => k.activity);
  }

  if (sort === "age-asc") {
    const keyed = activities.map((activity) => ({
      activity,
      bounds: activitySortAgeBounds(activity),
    }));
    keyed.sort((a, b) => {
      const minCmp = compareNullableAsc(a.bounds.min, b.bounds.min);
      if (minCmp !== 0) return minCmp;
      const maxCmp = compareNullableAsc(a.bounds.max, b.bounds.max);
      if (maxCmp !== 0) return maxCmp;
      return compareActivityNames(a.activity, b.activity);
    });
    return keyed.map((k) => k.activity);
  }

  if (sort === "price-asc") {
    const keyed = activities.map((activity) => ({
      activity,
      price: activitySortMinPrice(activity),
    }));
    keyed.sort((a, b) => {
      const cmp = compareNullableAsc(a.price, b.price);
      return cmp !== 0 ? cmp : compareActivityNames(a.activity, b.activity);
    });
    return keyed.map((k) => k.activity);
  }

  return activities;
}
