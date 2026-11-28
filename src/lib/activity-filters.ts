import { normalizeMonth } from "@/lib/taxonomy";

export const START_TIME_OPTIONS = [
  { id: "2-5pm", label: "2–5 pm" },
  { id: "5pm-plus", label: "5 pm or later" },
] as const;

export type StartTimeBucket = (typeof START_TIME_OPTIONS)[number]["id"];

const VALID_START_TIME_IDS = new Set<string>(
  START_TIME_OPTIONS.map((o) => o.id)
);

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
  const days = parseList(searchParams.day).filter((d) => d !== "all");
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
