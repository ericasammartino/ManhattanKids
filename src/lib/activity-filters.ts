import type { EnrichedActivity } from "@/types";
import {
  extractSearchDays,
  normalizeDay,
  normalizeMonth,
  sessionRunsOnDay,
  type DayOfWeek,
} from "@/lib/taxonomy";
import { formatFrequencyLabel, minPriceAmount } from "@/lib/session-display";
import { sortActivitiesByDateTimeAge } from "@/lib/listing-sort";
import {
  LOOKING_FOR_OPTIONS,
  PRICE_OPTIONS,
  TIME_OF_DAY_OPTIONS,
  WHEN_PRESET_OPTIONS,
  type LookingFor,
  type PriceBucket,
  type TimeOfDayBucket,
  type WhenPreset,
  type DurationBucket,
} from "@/lib/filter-options";

/** @deprecated Prefer TIME_OF_DAY_OPTIONS; kept for older URLs / call sites. */
export const START_TIME_OPTIONS = [
  { id: "early-morning", label: "Early Morning" },
  { id: "morning", label: "Morning" },
  { id: "midday", label: "Midday" },
  { id: "afterschool", label: "Afterschool" },
  { id: "evening", label: "Evening" },
  // Legacy ids still accepted in URLs
  { id: "2-5pm", label: "2–5 pm" },
  { id: "5pm-plus", label: "5 pm or later" },
] as const;

export type StartTimeBucket = (typeof START_TIME_OPTIONS)[number]["id"];

const LEGACY_TIME_MAP: Record<string, TimeOfDayBucket> = {
  "2-5pm": "afterschool",
  "5pm-plus": "evening",
};

export function normalizeTimeBucket(
  raw: string
): TimeOfDayBucket | StartTimeBucket | null {
  if (TIME_OF_DAY_OPTIONS.some((o) => o.id === raw)) {
    return raw as TimeOfDayBucket;
  }
  if (raw in LEGACY_TIME_MAP) return LEGACY_TIME_MAP[raw];
  if (START_TIME_OPTIONS.some((o) => o.id === raw)) {
    return raw as StartTimeBucket;
  }
  return null;
}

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
  bucket: StartTimeBucket | TimeOfDayBucket
): boolean {
  const mins = parseStartTimeMinutes(startTimeRaw);
  if (mins === null) return false;
  const normalized = normalizeTimeBucket(bucket) ?? bucket;
  if (normalized === "2-5pm") {
    return mins >= 14 * 60 && mins < 17 * 60;
  }
  if (normalized === "5pm-plus") {
    return mins >= 17 * 60;
  }
  const opt = TIME_OF_DAY_OPTIONS.find((o) => o.id === normalized);
  if (!opt) return false;
  return mins >= opt.startMin && mins < opt.endMin;
}

export type ActivityFilters = {
  search: string;
  /** Everything / Activities / Places discovery tab. */
  lookingFor: LookingFor;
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
  /** When preset (Today / This Weekend / …); empty = any date. */
  whenPreset: WhenPreset | "";
  /** Custom date range ISO yyyy-mm-dd (used when whenPreset === "custom"). */
  dateFrom: string;
  dateTo: string;
  /** Custom time-of-day minutes from midnight; null = unset. */
  customTimeFrom: number | null;
  customTimeTo: number | null;
  /** Selected calendar months (e.g. "January"); empty = any month. */
  months: string[];
  /** Price buckets; empty = any price. */
  prices: PriceBucket[];
  /** More-filters multi-selects (spreadsheet-aligned labels). */
  registrations: string[];
  commitments: string[];
  caregivers: string[];
  schoolPickups: string[];
  durations: DurationBucket[];
  accessibility: string[];
  amenities: string[];
  kidFeatures: string[];
  seasons: string[];
  schoolBreaks: string[];
  skillLevels: string[];
  settings: string[];
  venueTypes: string[];
  /** Places: only orgs marked open-now heuristically. */
  openNow: boolean;
  /** Places: free admission only. */
  freeAdmission: boolean;
  /** Selected results sort order; "default" is date, then time, then age. */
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

export function emptyExtendedFilters(): Pick<
  ActivityFilters,
  | "lookingFor"
  | "whenPreset"
  | "dateFrom"
  | "dateTo"
  | "customTimeFrom"
  | "customTimeTo"
  | "prices"
  | "registrations"
  | "commitments"
  | "caregivers"
  | "schoolPickups"
  | "durations"
  | "accessibility"
  | "amenities"
  | "kidFeatures"
  | "seasons"
  | "schoolBreaks"
  | "skillLevels"
  | "settings"
  | "venueTypes"
  | "openNow"
  | "freeAdmission"
> {
  return {
    lookingFor: "everything",
    whenPreset: "",
    dateFrom: "",
    dateTo: "",
    customTimeFrom: null,
    customTimeTo: null,
    prices: [],
    registrations: [],
    commitments: [],
    caregivers: [],
    schoolPickups: [],
    durations: [],
    accessibility: [],
    amenities: [],
    kidFeatures: [],
    seasons: [],
    schoolBreaks: [],
    skillLevels: [],
    settings: [],
    venueTypes: [],
    openNow: false,
    freeAdmission: false,
  };
}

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

function parseLookingFor(raw: string | undefined): LookingFor {
  const v = (raw ?? "").trim().toLowerCase();
  if (LOOKING_FOR_OPTIONS.some((o) => o.id === v)) return v as LookingFor;
  return "everything";
}

function parseWhenPreset(raw: string | undefined): WhenPreset | "" {
  const v = (raw ?? "").trim().toLowerCase();
  if (WHEN_PRESET_OPTIONS.some((o) => o.id === v)) return v as WhenPreset;
  return "";
}

function parseMinutes(raw: string | undefined): number | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  if (/^\d+$/.test(trimmed)) {
    const n = Number(trimmed);
    return Number.isFinite(n) && n >= 0 && n < 24 * 60 ? n : null;
  }
  return parseStartTimeMinutes(trimmed);
}

export function resolveActivityFilters(
  searchParams: Record<string, string | string[] | undefined>,
  options: { defaultType?: string; defaultNeighborhood?: string } = {}
): ActivityFilters {
  const defaultType = options.defaultType ?? "all";
  const search =
    first(searchParams.search)?.trim() ?? first(searchParams.q)?.trim() ?? "";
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
      parseList(searchParams.time)
        .map((t) => normalizeTimeBucket(t))
        .filter((t): t is StartTimeBucket =>
          t !== null && VALID_START_TIME_IDS.has(t)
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

  const validPriceIds = new Set<string>(PRICE_OPTIONS.map((o) => o.id));
  const prices = Array.from(
    new Set(
      parseList(searchParams.price).filter((p): p is PriceBucket =>
        validPriceIds.has(p)
      )
    )
  );

  const lookingFor = parseLookingFor(first(searchParams.looking));
  const whenPreset = parseWhenPreset(first(searchParams.when));

  return {
    search,
    lookingFor,
    categories,
    subcategories,
    neighborhood,
    locationBands,
    activityTypes,
    schedulePatterns,
    ages,
    days,
    startTimes,
    whenPreset,
    dateFrom: first(searchParams.dateFrom)?.trim() ?? "",
    dateTo: first(searchParams.dateTo)?.trim() ?? "",
    customTimeFrom: parseMinutes(first(searchParams.timeFrom)),
    customTimeTo: parseMinutes(first(searchParams.timeTo)),
    months,
    prices,
    registrations: parseList(searchParams.registration),
    commitments: parseList(searchParams.commitment),
    caregivers: parseList(searchParams.caregiver),
    schoolPickups: parseList(searchParams.pickup),
    durations: parseList(searchParams.duration).filter((d): d is DurationBucket =>
      ["under-30", "30-60", "1-2h", "2h-plus", "full-day"].includes(d)
    ),
    accessibility: parseList(searchParams.accessibility),
    amenities: parseList(searchParams.amenity),
    kidFeatures: parseList(searchParams.kidFeature),
    seasons: parseList(searchParams.season),
    schoolBreaks: parseList(searchParams.breaks),
    skillLevels: parseList(searchParams.skill),
    settings: parseList(searchParams.setting),
    venueTypes: parseList(searchParams.venue),
    openNow:
      first(searchParams.openNow) === "1" ||
      first(searchParams.openNow)?.toLowerCase() === "true",
    freeAdmission:
      first(searchParams.free) === "1" ||
      first(searchParams.free)?.toLowerCase() === "true",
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
  if (activities.length <= 1) return activities;
  if (sort === "default") return sortActivitiesByDateTimeAge(activities);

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
