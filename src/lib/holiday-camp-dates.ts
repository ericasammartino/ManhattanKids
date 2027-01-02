import { calendarDayKey } from "@/lib/daily-shuffle";
import {
  activitySortAgeMin,
  activityDateTimeAgeKey,
} from "@/lib/listing-sort";
import type { EnrichedActivity, Session } from "@/types";

type DateInterval = {
  start: string;
  end: string;
};

const MONTHS: Record<string, number> = {
  jan: 1,
  january: 1,
  feb: 2,
  february: 2,
  mar: 3,
  march: 3,
  apr: 4,
  april: 4,
  may: 5,
  jun: 6,
  june: 6,
  jul: 7,
  july: 7,
  aug: 8,
  august: 8,
  sep: 9,
  sept: 9,
  september: 9,
  oct: 10,
  october: 10,
  nov: 11,
  november: 11,
  dec: 12,
  december: 12,
};

const MONTH =
  "Jan(?:uary)?|Feb(?:ruary)?|Mar(?:ch)?|Apr(?:il)?|May|Jun(?:e)?|Jul(?:y)?|Aug(?:ust)?|Sep(?:t(?:ember)?)?|Oct(?:ober)?|Nov(?:ember)?|Dec(?:ember)?";

const DASH = "[\\u2013\\u2014-]";

function pad(value: number): string {
  return String(value).padStart(2, "0");
}

function toDayKey(year: number, month: number, day: number): string | null {
  if (!Number.isInteger(year) || !Number.isInteger(month) || !Number.isInteger(day)) {
    return null;
  }
  const date = new Date(Date.UTC(year, month - 1, day));
  if (
    date.getUTCFullYear() !== year ||
    date.getUTCMonth() !== month - 1 ||
    date.getUTCDate() !== day
  ) {
    return null;
  }
  return `${year}-${pad(month)}-${pad(day)}`;
}

function expandYear(raw: string): number {
  const year = Number(raw);
  return raw.length === 2 ? 2000 + year : year;
}

function monthNumber(raw: string): number | null {
  return MONTHS[raw.trim().toLowerCase().replace(/\.$/, "")] ?? null;
}

function interval(
  startYear: number,
  startMonth: number,
  startDay: number,
  endYear: number,
  endMonth: number,
  endDay: number
): DateInterval | null {
  const start = toDayKey(startYear, startMonth, startDay);
  const end = toDayKey(endYear, endMonth, endDay);
  if (!start || !end) return null;
  return start <= end ? { start, end } : { start: end, end: start };
}

/**
 * Camp dates live in session Price Notes, session names, and activity names.
 * Registration deadlines in Notes are ignored. A year is required so unverified
 * month/day leftovers do not jump the list.
 */
export function parseCampDateIntervals(text: string): DateInterval[] {
  if (!text.trim()) return [];
  const found: { index: number; endIndex: number; value: DateInterval }[] = [];

  const add = (match: RegExpExecArray, value: DateInterval | null) => {
    if (!value) return;
    const start = match.index;
    const endIndex = start + match[0].length;
    if (found.some((item) => start < item.endIndex && endIndex > item.index)) {
      return;
    }
    found.push({ index: start, endIndex, value });
  };

  const rangedMonthYear = new RegExp(
    `\\b(${MONTH})\\.?\\s+(\\d{1,2}),\\s*(\\d{4})\\s*${DASH}\\s*(${MONTH})\\.?\\s+(\\d{1,2}),\\s*(\\d{4})\\b`,
    "gi"
  );
  for (const match of text.matchAll(rangedMonthYear)) {
    const startMonth = monthNumber(match[1]);
    const endMonth = monthNumber(match[4]);
    if (!startMonth || !endMonth) continue;
    add(
      match as RegExpExecArray,
      interval(
        Number(match[3]),
        startMonth,
        Number(match[2]),
        Number(match[6]),
        endMonth,
        Number(match[5])
      )
    );
  }

  const crossMonth = new RegExp(
    `\\b(${MONTH})\\.?\\s+(\\d{1,2})\\s*${DASH}\\s*(${MONTH})\\.?\\s+(\\d{1,2}),\\s*(\\d{4})\\b`,
    "gi"
  );
  for (const match of text.matchAll(crossMonth)) {
    const startMonth = monthNumber(match[1]);
    const endMonth = monthNumber(match[3]);
    if (!startMonth || !endMonth) continue;
    const endYear = Number(match[5]);
    const startYear = startMonth > endMonth ? endYear - 1 : endYear;
    add(
      match as RegExpExecArray,
      interval(
        startYear,
        startMonth,
        Number(match[2]),
        endYear,
        endMonth,
        Number(match[4])
      )
    );
  }

  const sameMonth = new RegExp(
    `\\b(${MONTH})\\.?\\s+(\\d{1,2})\\s*${DASH}\\s*(\\d{1,2}),\\s*(\\d{4})\\b`,
    "gi"
  );
  for (const match of text.matchAll(sameMonth)) {
    const month = monthNumber(match[1]);
    if (!month) continue;
    add(
      match as RegExpExecArray,
      interval(
        Number(match[4]),
        month,
        Number(match[2]),
        Number(match[4]),
        month,
        Number(match[3])
      )
    );
  }

  const singleMonth = new RegExp(
    `\\b(${MONTH})\\.?\\s+(\\d{1,2}),\\s*(\\d{4})\\b`,
    "gi"
  );
  for (const match of text.matchAll(singleMonth)) {
    const month = monthNumber(match[1]);
    if (!month) continue;
    add(
      match as RegExpExecArray,
      interval(
        Number(match[3]),
        month,
        Number(match[2]),
        Number(match[3]),
        month,
        Number(match[2])
      )
    );
  }

  const numericRange =
    /\b(\d{1,2})\/(\d{1,2})\/(\d{2}|\d{4})\s*[\u2013\u2014-]\s*(\d{1,2})\/(\d{1,2})\/(\d{2}|\d{4})\b/g;
  for (const match of text.matchAll(numericRange)) {
    add(
      match as RegExpExecArray,
      interval(
        expandYear(match[3]),
        Number(match[1]),
        Number(match[2]),
        expandYear(match[6]),
        Number(match[4]),
        Number(match[5])
      )
    );
  }

  const numeric = /\b(\d{1,2})\/(\d{1,2})\/(\d{2}|\d{4})\b/g;
  for (const match of text.matchAll(numeric)) {
    const year = expandYear(match[3]);
    add(
      match as RegExpExecArray,
      interval(
        year,
        Number(match[1]),
        Number(match[2]),
        year,
        Number(match[1]),
        Number(match[2])
      )
    );
  }

  const iso = /\b(\d{4})-(\d{2})-(\d{2})\b/g;
  for (const match of text.matchAll(iso)) {
    add(
      match as RegExpExecArray,
      interval(
        Number(match[1]),
        Number(match[2]),
        Number(match[3]),
        Number(match[1]),
        Number(match[2]),
        Number(match[3])
      )
    );
  }

  return found
    .sort((a, b) => a.index - b.index)
    .map((item) => item.value);
}

function sessionTexts(session: Session): string[] {
  return [
    session["Start Date"],
    session["End Date"],
    session["Session Name"],
    session["Price Notes"],
  ]
    .map((value) => (value ?? "").toString().trim())
    .filter(Boolean);
}

export function campDateIntervals(activity: EnrichedActivity): DateInterval[] {
  const texts = [
    activity["Activity Name"],
    ...(activity.sessions ?? []).flatMap(sessionTexts),
  ]
    .map((value) => (value ?? "").toString())
    .filter(Boolean);

  const intervals: DateInterval[] = [];
  const seen = new Set<string>();
  for (const text of texts) {
    for (const item of parseCampDateIntervals(text)) {
      const key = `${item.start}:${item.end}`;
      if (seen.has(key)) continue;
      seen.add(key);
      intervals.push(item);
    }
  }

  // Start/End Date pairs on a session are one interval when both exist.
  for (const session of activity.sessions ?? []) {
    const start = (session["Start Date"] ?? "").toString().trim();
    const end = (session["End Date"] ?? "").toString().trim() || start;
    if (!/^\d{4}-\d{2}-\d{2}$/.test(start) || !/^\d{4}-\d{2}-\d{2}$/.test(end)) {
      continue;
    }
    const key = `${start}:${end}`;
    if (seen.has(key)) continue;
    seen.add(key);
    intervals.push(start <= end ? { start, end } : { start: end, end: start });
  }

  return intervals;
}

function compareNames(a: EnrichedActivity, b: EnrichedActivity): number {
  return (a["Activity Name"] ?? "").localeCompare(b["Activity Name"] ?? "", "en", {
    sensitivity: "base",
    numeric: true,
  });
}

function formatCampDay(iso: string, withWeekday: boolean): string {
  const [year, month, day] = iso.split("-").map(Number);
  const date = new Date(year!, month! - 1, day!);
  return date.toLocaleDateString("en-US", {
    weekday: withWeekday ? "short" : undefined,
    month: "short",
    day: "numeric",
  });
}

function isoDay(raw: string): string {
  return /^\d{4}-\d{2}-\d{2}$/.test(raw) ? raw : "";
}

function intervalsOverlap(
  start: string,
  end: string,
  from: string,
  to: string
): boolean {
  return start <= to && end >= from;
}

/**
 * Whether a camp runs on any day in [from, to].
 * Returns null when the listing has no parseable camp dates.
 */
export function campOverlapsDateRange(
  activity: EnrichedActivity,
  from: string,
  to: string
): boolean | null {
  const start = isoDay(from) || isoDay(to);
  const end = isoDay(to) || isoDay(from);
  if (!start || !end) return null;
  const rangeFrom = start <= end ? start : end;
  const rangeTo = start <= end ? end : start;
  const intervals = campDateIntervals(activity);
  if (intervals.length === 0) return null;
  return intervals.some((item) =>
    intervalsOverlap(item.start, item.end, rangeFrom, rangeTo)
  );
}

/** Next camp date or date range for square cards. */
export function campCardDateLabel(
  activity: EnrichedActivity,
  today: string = calendarDayKey()
): string | null {
  const intervals = campDateIntervals(activity).filter(
    (item) => item.end >= today
  );
  if (intervals.length === 0) return null;
  intervals.sort((a, b) => (a.start < b.start ? -1 : a.start > b.start ? 1 : 0));
  const next = intervals[0]!;
  if (next.start === next.end) return formatCampDay(next.start, true);
  const start = formatCampDay(next.start, false);
  const end = formatCampDay(next.end, false);
  if (next.start.slice(0, 7) === next.end.slice(0, 7)) {
    return `${start}–${Number(next.end.slice(8))}`;
  }
  return `${start} – ${end}`;
}

/**
 * Current and upcoming camps first, earliest start date first, then start time.
 * Fully past camps follow, then camps with no reliable date.
 */
export function sortHolidayCampsByDate(
  activities: readonly EnrichedActivity[],
  today: string = calendarDayKey()
): EnrichedActivity[] {
  return [...activities].sort((a, b) => {
    const left = campSortParts(a, today);
    const right = campSortParts(b, today);
    if (left.bucket !== right.bucket) return left.bucket - right.bucket;
    if (left.date !== right.date) {
      if (!left.date) return 1;
      if (!right.date) return -1;
      return left.date < right.date ? -1 : 1;
    }
    const leftSchedule = activityDateTimeAgeKey(a);
    const rightSchedule = activityDateTimeAgeKey(b);
    const leftTime = leftSchedule.timeMinutes;
    const rightTime = rightSchedule.timeMinutes;
    if (leftTime !== rightTime) {
      if (leftTime === null) return 1;
      if (rightTime === null) return -1;
      return leftTime - rightTime;
    }
    const leftAge = activitySortAgeMin(a);
    const rightAge = activitySortAgeMin(b);
    if (leftAge !== rightAge) {
      if (leftAge === null) return 1;
      if (rightAge === null) return -1;
      return leftAge - rightAge;
    }
    return compareNames(a, b);
  });
}

export type SchoolBreak = {
  id: string;
  label: string;
  start: string;
  end: string;
};

/**
 * Upper West Side school breaks for the 2026–27 year, using the dates
 * listed for the School Break Camps page.
 */
export const SCHOOL_BREAKS: readonly SchoolBreak[] = [
  { id: "mlk-day", label: "MLK Day (1/18)", start: "2027-01-18", end: "2027-01-18" },
  {
    id: "mid-winter-break",
    label: "Mid-Winter Break (2/15-2/19)",
    start: "2027-02-15",
    end: "2027-02-19",
  },
  { id: "eid-mar", label: "Eid (3/9)", start: "2027-03-09", end: "2027-03-09" },
  {
    id: "good-friday",
    label: "Good Friday (3/26)",
    start: "2027-03-26",
    end: "2027-03-26",
  },
  {
    id: "spring-recess",
    label: "Spring Recess (4/22-4/30)",
    start: "2027-04-22",
    end: "2027-04-30",
  },
  { id: "eid-may", label: "Eid (5/17)", start: "2027-05-17", end: "2027-05-17" },
  {
    id: "memorial-day",
    label: "Memorial Day (5/31)",
    start: "2027-05-31",
    end: "2027-05-31",
  },
];

export const OTHER_DATES_BREAK_ID = "other-dates";
export const UNDATED_BREAK_ID = "dates-not-listed";

export type HolidayCampBreakGroup = {
  id: string;
  label: string;
  activities: EnrichedActivity[];
};

/** Breaks whose day or range overlaps any parsed camp date. */
export function schoolBreaksForCamp(
  activity: EnrichedActivity
): SchoolBreak[] {
  const intervals = campDateIntervals(activity);
  if (intervals.length === 0) return [];
  return SCHOOL_BREAKS.filter((schoolBreak) =>
    intervals.some((item) =>
      intervalsOverlap(item.start, item.end, schoolBreak.start, schoolBreak.end)
    )
  );
}

function breakOverlapsRange(
  schoolBreak: SchoolBreak,
  from: string,
  to: string
): boolean {
  return intervalsOverlap(schoolBreak.start, schoolBreak.end, from, to);
}

/**
 * Keep the incoming camp order, then split into the listed breaks.
 * A listing that overlaps more than one break appears in each matching
 * section. Dated listings that miss every listed break go under Other dates.
 * Listings with no parseable date go under Dates not listed.
 *
 * When a date filter is active, only breaks that overlap that range are
 * shown, so a camp that spans several breaks stays under the filtered break.
 */
export function groupHolidayCampsByBreak(
  activities: readonly EnrichedActivity[],
  visibleRange?: { from: string; to: string } | null
): HolidayCampBreakGroup[] {
  const rangeFrom = visibleRange?.from || visibleRange?.to || "";
  const rangeTo = visibleRange?.to || visibleRange?.from || "";
  const hasRange = Boolean(rangeFrom && rangeTo);
  const from = hasRange && rangeFrom <= rangeTo ? rangeFrom : rangeTo;
  const to = hasRange && rangeFrom <= rangeTo ? rangeTo : rangeFrom;

  const byBreak = new Map<string, EnrichedActivity[]>(
    SCHOOL_BREAKS.map((schoolBreak) => [schoolBreak.id, []])
  );
  const otherDates: EnrichedActivity[] = [];
  const undated: EnrichedActivity[] = [];

  for (const activity of activities) {
    const matches = schoolBreaksForCamp(activity).filter(
      (schoolBreak) => !hasRange || breakOverlapsRange(schoolBreak, from, to)
    );
    if (matches.length > 0) {
      for (const match of matches) {
        byBreak.get(match.id)?.push(activity);
      }
      continue;
    }
    if (campDateIntervals(activity).length === 0) undated.push(activity);
    else otherDates.push(activity);
  }

  const groups: HolidayCampBreakGroup[] = [];
  for (const schoolBreak of SCHOOL_BREAKS) {
    const items = byBreak.get(schoolBreak.id) ?? [];
    if (items.length === 0) continue;
    groups.push({
      id: schoolBreak.id,
      label: schoolBreak.label,
      activities: items,
    });
  }
  if (otherDates.length > 0) {
    groups.push({
      id: OTHER_DATES_BREAK_ID,
      label: "Other dates",
      activities: otherDates,
    });
  }
  if (undated.length > 0) {
    groups.push({
      id: UNDATED_BREAK_ID,
      label: "Dates not listed",
      activities: undated,
    });
  }
  return groups;
}

function campSortParts(
  activity: EnrichedActivity,
  today: string
): { bucket: number; date: string | null } {
  const intervals = campDateIntervals(activity);
  if (intervals.length === 0) return { bucket: 2, date: null };

  let nextDate: string | null = null;
  let lastEnd: string | null = null;
  for (const item of intervals) {
    if (!lastEnd || item.end > lastEnd) lastEnd = item.end;
    if (item.end < today) continue;
    // Chronological by the camp session start date, including camps already underway.
    if (!nextDate || item.start < nextDate) nextDate = item.start;
  }

  if (nextDate) return { bucket: 0, date: nextDate };
  return { bucket: 1, date: lastEnd };
}
