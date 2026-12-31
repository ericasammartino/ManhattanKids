import type { EnrichedActivity, Session } from "@/types";
import {
  formatDayRange,
  MONTHS_OF_YEAR,
  normalizeDay,
  normalizeMonth,
  parseDaysOfWeek,
  sessionRunsOnDay,
  type MonthOfYear,
} from "@/lib/taxonomy";

const PLACEHOLDER_TIME_RE = /^(?:[-–—−]+|n\/?a|none|tbd|tba)$/i;

export function isPlaceholderTime(time: string | null | undefined): boolean {
  if (!time) return true;
  const trimmed = String(time).trim();
  if (!trimmed) return true;
  return PLACEHOLDER_TIME_RE.test(trimmed);
}

function formatClock(time: string | null | undefined): string {
  if (isPlaceholderTime(time)) return "";
  const trimmed = String(time).trim();
  if (!/^\d{1,2}:\d{2}(\s*[AaPp][Mm])?$/.test(trimmed)) return trimmed;
  const [hRaw, mRaw] = trimmed.split(":");
  const h = Number(hRaw);
  const m = Number(mRaw.replace(/\D/g, ""));
  if (!Number.isFinite(h) || !Number.isFinite(m)) return trimmed;
  const ampm = h >= 12 ? "PM" : "AM";
  const hour = h > 12 ? h - 12 : h === 0 ? 12 : h;
  return m === 0
    ? `${hour}:00 ${ampm}`
    : `${hour}:${m.toString().padStart(2, "0")} ${ampm}`;
}

/** Compact start time for closed-card metadata lines (e.g. "15:30" → "3:30pm", "16:00" → "4pm"). */
export function formatCompactStartTime(
  time: string | null | undefined
): string | null {
  if (isPlaceholderTime(time)) return null;
  const trimmed = String(time).trim();
  const match = trimmed.match(/^(\d{1,2}):(\d{2})(?:\s*([AaPp][Mm]))?$/);
  if (!match) return trimmed;
  const h = Number(match[1]);
  const m = Number(match[2]);
  const explicitMeridiem = match[3]?.toLowerCase() ?? null;
  if (!Number.isFinite(h) || !Number.isFinite(m) || m < 0 || m > 59) {
    return null;
  }
  let ampm: string;
  let hour: number;
  if (explicitMeridiem) {
    if (h < 1 || h > 12) return null;
    ampm = explicitMeridiem;
    hour = h;
  } else {
    if (h < 0 || h > 23) return null;
    ampm = h >= 12 ? "pm" : "am";
    hour = h > 12 ? h - 12 : h === 0 ? 12 : h;
  }
  return m === 0
    ? `${hour}${ampm}`
    : `${hour}:${m.toString().padStart(2, "0")}${ampm}`;
}

/** Summarize valid start times across sessions for closed activity cards, ignoring placeholder times. */
export function closedCardStartTimeSummary(sessions: Session[]): {
  singleStartTime: string | null;
  hasMultipleStartTimes: boolean;
  validTimeSessionCount: number;
  distinctStartTimes: string[];
} {
  const times = new Set<string>();
  let validTimeSessionCount = 0;
  for (const session of sessions) {
    const formatted = formatCompactStartTime(session["Start Time"]);
    if (!formatted) continue;
    validTimeSessionCount += 1;
    times.add(formatted);
  }
  const distinctStartTimes = [...times];
  return {
    singleStartTime:
      distinctStartTimes.length === 1 ? distinctStartTimes[0] : null,
    hasMultipleStartTimes: distinctStartTimes.length > 1,
    validTimeSessionCount,
    distinctStartTimes,
  };
}

/**
 * Scope closed-card sessions and displayed days when one or more specific days
 * are filtered or searched. When no days are active, returns all sessions and
 * their full day list unchanged.
 */
export function scopeSessionsForClosedCard(
  sessions: Session[],
  options?: {
    selectedDays?: string[];
    matchesStartTime?: (startTime: string | null | undefined) => boolean;
  }
): {
  sessions: Session[];
  days: string[];
} {
  const normalizedDays = Array.from(
    new Set(
      (options?.selectedDays ?? [])
        .map((d) => normalizeDay(d))
        .filter((d): d is NonNullable<typeof d> => Boolean(d))
    )
  );

  if (normalizedDays.length === 0) {
    return {
      sessions,
      days: collectSessionDays(sessions),
    };
  }

  const dayMatched = sessions.filter((s) =>
    normalizedDays.some((d) => sessionRunsOnDay(s["Days of the Week"], d))
  );
  if (dayMatched.length === 0) {
    return {
      sessions,
      days: collectSessionDays(sessions),
    };
  }

  const timeMatched = options?.matchesStartTime
    ? dayMatched.filter((s) => options.matchesStartTime!(s["Start Time"]))
    : [];
  const scoped = timeMatched.length > 0 ? timeMatched : dayMatched;

  const matchedDays = collectSessionDays(scoped).filter((d) =>
    normalizedDays.includes(d as (typeof normalizedDays)[number])
  );
  return {
    sessions: scoped,
    days: matchedDays.length > 0 ? matchedDays : collectSessionDays(scoped),
  };
}

const MONTHS: Record<string, number> = {
  jan: 0,
  january: 0,
  feb: 1,
  february: 1,
  mar: 2,
  march: 2,
  apr: 3,
  april: 3,
  may: 4,
  jun: 5,
  june: 5,
  jul: 6,
  july: 6,
  aug: 7,
  august: 7,
  sep: 8,
  sept: 8,
  september: 8,
  oct: 9,
  october: 9,
  nov: 10,
  november: 10,
  dec: 11,
  december: 11,
};

const MONTH_NAMES = MONTHS_OF_YEAR;

const MONTH_TOKEN_PATTERN =
  "(?:jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|jun(?:e)?|jul(?:y)?|aug(?:ust)?|sep(?:t(?:ember)?)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)";

const MONTH_RANGE_RE = new RegExp(
  `\\b(${MONTH_TOKEN_PATTERN})(?:\\s+\\d{1,2}(?:,?\\s*\\d{4})?)?\\s*[–—-]\\s*(${MONTH_TOKEN_PATTERN})(?:\\s+\\d{1,2}(?:,?\\s*\\d{4})?)?\\b`,
  "gi"
);

const SINGLE_MONTH_DATE_RE = new RegExp(
  `\\b(${MONTH_TOKEN_PATTERN})\\s+\\d{1,2}(?:,?\\s*\\d{4})?\\b`,
  "gi"
);

function expandMonthIndices(startMonth: number, endMonth: number): number[] {
  const out: number[] = [];
  let m = startMonth;
  for (let i = 0; i < 12; i++) {
    out.push(m);
    if (m === endMonth) break;
    m = (m + 1) % 12;
  }
  return out;
}

function parseIsoOrUsDate(
  raw: string | null | undefined
): { year: number | null; month: number } | null {
  if (!raw) return null;
  const trimmed = String(raw).trim();
  if (!trimmed) return null;

  const iso = trimmed.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);
  if (iso) {
    const month = Number(iso[2]) - 1;
    if (month >= 0 && month <= 11) {
      return { year: Number(iso[1]), month };
    }
  }

  const us = trimmed.match(/^(\d{1,2})\/(\d{1,2})\/(\d{2,4})$/);
  if (us) {
    const month = Number(us[1]) - 1;
    const yr = Number(us[3]);
    if (month >= 0 && month <= 11) {
      return { year: yr < 100 ? 2000 + yr : yr, month };
    }
  }

  const loose = parseLooseDate(trimmed);
  if (loose) {
    return { year: loose.year ?? null, month: loose.month };
  }
  return null;
}

/**
 * Extract active calendar months (0–11) from freeform session date/term text
 * such as "Jan 18 – Jun 4", "Sep - Jun", "Jul – Jun", "Jan 11, 2027",
 * "Winter/Spring", or "school year".
 */
export function parseMonthsFromText(
  raw: string | null | undefined
): MonthOfYear[] {
  if (!raw) return [];
  const text = String(raw).trim();
  if (!text || /^[-–—]+$/.test(text)) return [];

  const found = new Set<number>();
  let match: RegExpExecArray | null;

  MONTH_RANGE_RE.lastIndex = 0;
  while ((match = MONTH_RANGE_RE.exec(text)) !== null) {
    const s = MONTHS[match[1].toLowerCase()];
    const e = MONTHS[match[2].toLowerCase()];
    if (s !== undefined && e !== undefined) {
      for (const m of expandMonthIndices(s, e)) found.add(m);
    }
  }
  if (found.size > 0) {
    return [...found].sort((a, b) => a - b).map((m) => MONTH_NAMES[m]);
  }

  SINGLE_MONTH_DATE_RE.lastIndex = 0;
  while ((match = SINGLE_MONTH_DATE_RE.exec(text)) !== null) {
    const s = MONTHS[match[1].toLowerCase()];
    if (s !== undefined) found.add(s);
  }
  if (found.size > 0) {
    return [...found].sort((a, b) => a - b).map((m) => MONTH_NAMES[m]);
  }

  if (/\bschool\s*year\b/i.test(text)) {
    for (const m of expandMonthIndices(8, 5)) found.add(m);
  }
  if (/\b(?:year[\s-]*round|all[\s-]*year)\b/i.test(text)) {
    for (let m = 0; m < 12; m++) found.add(m);
  }
  if (/\bwinter\b/i.test(text)) {
    for (const m of [0, 1, 2]) found.add(m);
  }
  if (/\bspring\b/i.test(text)) {
    for (const m of [2, 3, 4, 5]) found.add(m);
  }
  if (/\bsummer\b/i.test(text)) {
    for (const m of [5, 6, 7]) found.add(m);
  }
  if (/\bfall\b/i.test(text)) {
    for (const m of [8, 9, 10, 11]) found.add(m);
  }

  return [...found].sort((a, b) => a - b).map((m) => MONTH_NAMES[m]);
}

/** Return the active calendar months for a single session. */
export function sessionActiveMonths(session: Session): MonthOfYear[] {
  const start = parseIsoOrUsDate(session["Start Date"]);
  const end = parseIsoOrUsDate(session["End Date"]);

  if (start && end) {
    if (
      start.year !== null &&
      end.year !== null &&
      (end.year - start.year) * 12 + (end.month - start.month) >= 11
    ) {
      return [...MONTH_NAMES];
    }
    return expandMonthIndices(start.month, end.month)
      .sort((a, b) => a - b)
      .map((m) => MONTH_NAMES[m]);
  }
  if (start) return [MONTH_NAMES[start.month]];
  if (end) return [MONTH_NAMES[end.month]];

  const fromPriceNotes = parseMonthsFromText(session["Price Notes"]);
  if (fromPriceNotes.length > 0) return fromPriceNotes;

  return parseMonthsFromText(session.Notes);
}

export function sessionRunsInMonth(session: Session, month: string): boolean {
  const canonical = normalizeMonth(month);
  if (!canonical) return false;
  return sessionActiveMonths(session).includes(canonical);
}

export function collectSessionDays(sessions: Session[]): string[] {
  const found = new Set<string>();
  for (const session of sessions) {
    for (const day of parseDaysOfWeek(session["Days of the Week"])) {
      found.add(day);
    }
  }
  return [...found];
}

export function formatSessionsDaySummary(sessions: Session[]): string | null {
  const days = collectSessionDays(sessions);
  const range = formatDayRange(days);
  if (!range) return null;
  const n = sessions.length;
  if (n <= 1) return range;
  return `${range} · ${n} class times`;
}

export function minPriceAmount(sessions: Session[]): number | null {
  const amounts = sessions
    .map((s) => s["Price Amount"])
    .filter((n): n is number => typeof n === "number" && Number.isFinite(n));
  if (amounts.length === 0) return null;
  return Math.min(...amounts);
}

/** True when Frequency/notes mean the activity is covered by general admission. */
export function isIncludedWithAdmissionLabel(
  raw: string | null | undefined
): boolean {
  if (!raw) return false;
  return /included\s+with\s+admission/i.test(String(raw).trim());
}

/** True when Frequency means covered by membership (not free). */
export function isIncludedWithMembershipLabel(
  raw: string | null | undefined
): boolean {
  if (!raw) return false;
  return /included\s+with\s+membership/i.test(String(raw).trim());
}

/** Normalize sheet Billing Cycle / Frequency / Priced Per for card display. */
export function formatFrequencyLabel(
  raw: string | null | undefined
): string | null {
  if (!raw) return null;
  const trimmed = String(raw).trim();
  if (!trimmed) return null;
  if (/^free$/i.test(trimmed)) return "free";
  if (isIncludedWithAdmissionLabel(trimmed)) return "included with admission";
  if (isIncludedWithMembershipLabel(trimmed)) {
    return "included with membership";
  }
  if (/^extra\s+ticket/i.test(trimmed)) return "extra ticket";
  if (/^bi[-\s]?monthly$/i.test(trimmed)) return "bi-monthly";
  if (/^month(ly)?$/i.test(trimmed)) return "month";
  if (/^year(ly)?$/i.test(trimmed)) return "year";
  if (/^semester$/i.test(trimmed)) return "semester";
  if (/^term$/i.test(trimmed)) return "term";
  if (/^week(ly)?$/i.test(trimmed)) return "week";
  if (/^package$/i.test(trimmed)) return "package";
  if (/^flat\s*rate$/i.test(trimmed)) return "flat rate";
  if (/^hour(ly)?$/i.test(trimmed)) return "hour";
  if (/^class$/i.test(trimmed)) return "class";
  if (/^session$/i.test(trimmed)) return "session";
  return trimmed.toLowerCase();
}

/** Frequency paired with the lowest priced session (fallback: first non-empty). */
export function frequencyForMinPrice(
  sessions: Session[]
): string | null {
  const priced = sessions
    .filter(
      (s) =>
        typeof s["Price Amount"] === "number" &&
        Number.isFinite(s["Price Amount"])
    )
    .sort(
      (a, b) => (a["Price Amount"] as number) - (b["Price Amount"] as number)
    );
  for (const s of priced) {
    const label = formatFrequencyLabel(s.Frequency);
    if (label) return label;
  }
  for (const s of sessions) {
    const label = formatFrequencyLabel(s.Frequency);
    if (label) return label;
  }
  return null;
}

/** Card price line: "from $925/term" (or "Free" / "Included with admission"). */
export function formatPriceWithFrequency(
  sessions: Session[],
  options?: { dropIn?: boolean }
): string {
  const amount = minPriceAmount(sessions);
  const frequency = frequencyForMinPrice(sessions);
  const includedWithAdmission =
    isIncludedWithAdmissionLabel(frequency) ||
    sessions.some((s) => isIncludedWithAdmissionLabel(s.Frequency));
  const includedWithMembership =
    isIncludedWithMembershipLabel(frequency) ||
    sessions.some((s) => isIncludedWithMembershipLabel(s.Frequency));

  // Cost Type Included… wins over any listed price (never "from $35/included…").
  if (includedWithAdmission) {
    return "Included with admission";
  }
  if (includedWithMembership) {
    return "Included with membership";
  }

  if (frequency === "free") {
    return "Free";
  }
  if (amount == null) {
    return "Pricing varies";
  }

  const pretty =
    Number.isInteger(amount) ? String(amount) : amount.toFixed(2);
  if (frequency === "flat rate") {
    return `from $${pretty}`;
  }
  const unit =
    options?.dropIn && (frequency === "class" || frequency == null)
      ? "visit"
      : (frequency ?? "session");
  return `from $${pretty}/${unit}`;
}

/** Prefer member / from-price wording when Cost Structure mentions members. */
export function pricingFootnote(sessions: Session[]): string | null {
  const cost = sessions.map((s) => s["Cost Structure"] ?? "").join(" ");
  const notes = sessions.map((s) => s.Notes ?? "").join(" ");
  const blob = `${cost} ${notes}`.toLowerCase();
  if (blob.includes("ymca") && blob.includes("member")) {
    return "YMCA member pricing";
  }
  if (/\bmember\b/.test(blob)) return "Member pricing";
  return null;
}

export function sessionDurationMinutes(
  start: string | null | undefined,
  end: string | null | undefined
): number | null {
  if (!start || !end) return null;
  const toMins = (t: string) => {
    const m = t.trim().match(/^(\d{1,2}):(\d{2})/);
    if (!m) return null;
    return Number(m[1]) * 60 + Number(m[2]);
  };
  const a = toMins(start);
  const b = toMins(end);
  if (a === null || b === null || b <= a) return null;
  return b - a;
}

/** "6:00–6:30 PM" style range. */
export function formatSessionTimeRange(
  start: string | null | undefined,
  end: string | null | undefined
): string {
  const startFmt = formatClock(start);
  const endFmt = formatClock(end);
  if (!startFmt && !endFmt) return "";
  if (!endFmt) return startFmt;
  if (!startFmt) return endFmt;

  const stripMeridiem = (t: string) => t.replace(/\s*(AM|PM)$/i, "").trim();
  const meridiem = (t: string) => {
    const m = t.match(/(AM|PM)$/i);
    return m ? m[1].toUpperCase() : "";
  };
  const startM = meridiem(startFmt);
  const endM = meridiem(endFmt);
  if (startM && endM && startM === endM) {
    return `${stripMeridiem(startFmt)}–${stripMeridiem(endFmt)} ${endM}`;
  }
  return `${startFmt}–${endFmt}`;
}

export function maxSelectableClassTimes(sessions: Session[]): number {
  const notes = sessions.map((s) => s.Notes ?? "").join(" ");
  const match = notes.match(/select up to\s+(\d+)\s+days?/i);
  if (match) return Math.max(1, Number(match[1]));
  if (/up to\s+2\s+days/i.test(notes)) return 2;
  return 1;
}

export function memberPricesByDayCount(
  sessions: Session[]
): { oneDay: number | null; twoDay: number | null } {
  const notes = sessions.map((s) => s.Notes ?? "").join(" ");
  const memberBlock = notes.match(
    /Member:\s*\$?([\d,]+)\s+for\s+1\s+day(?:,\s*\$?([\d,]+)\s+for\s+2\s+days?)?/i
  );
  if (memberBlock) {
    return {
      oneDay: Number(memberBlock[1].replace(/,/g, "")) || null,
      twoDay: memberBlock[2]
        ? Number(memberBlock[2].replace(/,/g, "")) || null
        : null,
    };
  }
  const min = minPriceAmount(sessions);
  return { oneDay: min, twoDay: null };
}

export function estimatedPriceForSelection(
  sessions: Session[],
  selectedCount: number
): { amount: number | null; label: string } {
  const prices = memberPricesByDayCount(sessions);
  if (selectedCount >= 2 && prices.twoDay != null) {
    return { amount: prices.twoDay, label: "2 days per week" };
  }
  if (prices.oneDay != null) {
    return {
      amount: prices.oneDay,
      label: selectedCount <= 1 ? "1 day per week" : `${selectedCount} days per week`,
    };
  }
  return { amount: null, label: "Session price" };
}

type DateParts = { month: number; day: number; year?: number };

function parseLooseDate(token: string): DateParts | null {
  const t = token.trim();
  const mdy = t.match(/^([A-Za-z]+)\s+(\d{1,2})(?:,?\s*(\d{4}))?$/);
  if (!mdy) return null;
  const month = MONTHS[mdy[1].toLowerCase()];
  if (month === undefined) return null;
  return {
    month,
    day: Number(mdy[2]),
    year: mdy[3] ? Number(mdy[3]) : undefined,
  };
}

/** Local calendar date (avoids UTC midnight shifting the day). */
export type CalendarDay = { year: number; month: number; day: number };

export function calendarDayKey(d: CalendarDay): string {
  return `${d.year}-${String(d.month + 1).padStart(2, "0")}-${String(d.day).padStart(2, "0")}`;
}

export function compareCalendarDays(a: CalendarDay, b: CalendarDay): number {
  if (a.year !== b.year) return a.year - b.year;
  if (a.month !== b.month) return a.month - b.month;
  return a.day - b.day;
}

function parseCalendarDay(raw: string | null | undefined): CalendarDay | null {
  if (!raw) return null;
  const trimmed = String(raw).trim();
  if (!trimmed) return null;

  const iso = trimmed.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);
  if (iso) {
    const year = Number(iso[1]);
    const month = Number(iso[2]) - 1;
    const day = Number(iso[3]);
    if (month >= 0 && month <= 11 && day >= 1 && day <= 31) {
      return { year, month, day };
    }
  }

  const us = trimmed.match(/^(\d{1,2})\/(\d{1,2})\/(\d{2,4})$/);
  if (us) {
    const month = Number(us[1]) - 1;
    const day = Number(us[2]);
    const yr = Number(us[3]);
    const year = yr < 100 ? 2000 + yr : yr;
    if (month >= 0 && month <= 11 && day >= 1 && day <= 31) {
      return { year, month, day };
    }
  }

  const loose = parseLooseDate(trimmed);
  if (loose?.year != null && loose.day >= 1 && loose.day <= 31) {
    return { year: loose.year, month: loose.month, day: loose.day };
  }

  return null;
}

function extractDateFromUrl(url: string | null | undefined): CalendarDay | null {
  if (!url) return null;
  const match = String(url).match(/\/(20\d{2})-(\d{2})-(\d{2})(?:\/|$)/);
  if (!match) return null;
  return parseCalendarDay(`${match[1]}-${match[2]}-${match[3]}`);
}

/** Resolve a calendar date for one session (Start Date → Price Notes → URL). */
export function sessionCalendarDay(session: Session): CalendarDay | null {
  const fromStart = parseCalendarDay(session["Start Date"]);
  if (fromStart) return fromStart;

  const fromPriceNotes = parseCalendarDay(session["Price Notes"]);
  if (fromPriceNotes) return fromPriceNotes;

  return (
    extractDateFromUrl(session["Registration URL"]) ??
    extractDateFromUrl(session["Source URL"])
  );
}

const WEEKDAY_JS_INDEX: Record<string, number> = {
  Sunday: 0,
  Monday: 1,
  Tuesday: 2,
  Wednesday: 3,
  Thursday: 4,
  Friday: 5,
  Saturday: 6,
};

function addCalendarDays(day: CalendarDay, delta: number): CalendarDay {
  const date = new Date(day.year, day.month, day.day + delta);
  return {
    year: date.getFullYear(),
    month: date.getMonth(),
    day: date.getDate(),
  };
}

function calendarWeekdayIndex(day: CalendarDay): number {
  return new Date(day.year, day.month, day.day).getDay();
}

function isYearRoundNotes(raw: string | null | undefined): boolean {
  if (!raw) return false;
  return /year[\s-]*round|ongoing|continuous/i.test(String(raw).trim());
}

/** First Monday in September for the given year. */
function laborDay(year: number): CalendarDay {
  const sept1 = new Date(year, 8, 1);
  const weekday = sept1.getDay();
  const day = weekday === 1 ? 1 : ((8 - weekday) % 7) + 1;
  return { year, month: 8, day };
}

/**
 * Seasonal hours written as "Labor Day–June 30" or "July 1–Labor Day".
 * Bounds follow the season that contains `ref`, or the season that just ended
 * when `ref` falls in the gap, so the other season stays off the calendar.
 */
function laborDayScheduleBounds(
  notes: string,
  ref: CalendarDay
): { start: CalendarDay; end: CalendarDay } | null {
  const schoolYear = /^labor\s*day\s*[–—-]\s*june\s*30$/i.test(notes);
  const summer = /^july\s*1\s*[–—-]\s*labor\s*day$/i.test(notes);
  if (!schoolYear && !summer) return null;

  if (schoolYear) {
    const thisLaborDay = laborDay(ref.year);
    if (compareCalendarDays(ref, thisLaborDay) >= 0) {
      return {
        start: thisLaborDay,
        end: { year: ref.year + 1, month: 5, day: 30 },
      };
    }
    if (ref.month < 5 || (ref.month === 5 && ref.day <= 30)) {
      return {
        start: laborDay(ref.year - 1),
        end: { year: ref.year, month: 5, day: 30 },
      };
    }
    return {
      start: laborDay(ref.year - 1),
      end: { year: ref.year, month: 5, day: 30 },
    };
  }

  const thisLaborDay = laborDay(ref.year);
  const summerStart = { year: ref.year, month: 6, day: 1 };
  if (
    compareCalendarDays(ref, summerStart) >= 0 &&
    compareCalendarDays(ref, thisLaborDay) <= 0
  ) {
    return { start: summerStart, end: thisLaborDay };
  }
  if (compareCalendarDays(ref, summerStart) < 0) {
    return {
      start: { year: ref.year - 1, month: 6, day: 1 },
      end: laborDay(ref.year - 1),
    };
  }
  return { start: summerStart, end: thisLaborDay };
}

/**
 * Inclusive schedule bounds from Start/End Date fields or a Price Notes range
 * like "Sep 15, 2026 - Jan 12, 2027".
 */
export function sessionScheduleBounds(
  session: Session,
  ref: CalendarDay = todayCalendarDay()
): { start: CalendarDay; end: CalendarDay } | null {
  const startField = parseCalendarDay(session["Start Date"]);
  const endField = parseCalendarDay(session["End Date"]);
  if (startField && endField) {
    return { start: startField, end: endField };
  }

  const notes = String(session["Price Notes"] ?? "").trim();
  if (!notes) return null;

  const seasonal = laborDayScheduleBounds(notes, ref);
  if (seasonal) return seasonal;

  const rangeMatch = notes.match(
    /([A-Za-z]+\s+\d{1,2}(?:,?\s*\d{4})?)\s*[–—-]\s*([A-Za-z]+\s+\d{1,2}(?:,?\s*\d{4})?)/
  );
  if (!rangeMatch) return null;

  const startParts = parseLooseDate(rangeMatch[1]);
  const endParts = parseLooseDate(rangeMatch[2]);
  if (!startParts || !endParts) return null;

  let startYear = startParts.year;
  let endYear = endParts.year;
  if (startYear == null && endYear != null) {
    // End year known; if end month/day is before start, start is prior year.
    startYear =
      endParts.month < startParts.month ||
      (endParts.month === startParts.month && endParts.day < startParts.day)
        ? endYear - 1
        : endYear;
  }
  if (endYear == null && startYear != null) {
    endYear =
      endParts.month < startParts.month ||
      (endParts.month === startParts.month && endParts.day < startParts.day)
        ? startYear + 1
        : startYear;
  }
  if (startYear == null || endYear == null) return null;

  return {
    start: {
      year: startYear,
      month: startParts.month,
      day: startParts.day,
    },
    end: { year: endYear, month: endParts.month, day: endParts.day },
  };
}

/** Next calendar day on or after `from` matching any of the given weekdays. */
function projectNextWeekday(
  weekdays: string[],
  from: CalendarDay
): CalendarDay | null {
  const targets = new Set<number>();
  for (const day of weekdays) {
    const idx = WEEKDAY_JS_INDEX[day];
    if (idx != null) targets.add(idx);
  }
  if (targets.size === 0) return null;

  for (let offset = 0; offset < 14; offset += 1) {
    const candidate = addCalendarDays(from, offset);
    if (targets.has(calendarWeekdayIndex(candidate))) return candidate;
  }
  return null;
}

/**
 * Next occurrence day for home Upcoming / Things to do listings.
 * Prefers a concrete future date; otherwise projects the next weekday for
 * year-round, open-ended, or still-active date-range schedules.
 */
const WEEKDAY_NAMES = [
  "Sunday",
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
] as const;

/**
 * True when a session runs on a specific calendar day, including days that
 * have already passed. Used for weekend and holiday date lists.
 */
export function sessionOccursOnCalendarDay(
  session: Session,
  day: CalendarDay
): boolean {
  const concrete = sessionCalendarDay(session);
  const weekdays = parseDaysOfWeek(session["Days of the Week"]);
  const bounds = sessionScheduleBounds(session, day);

  if (bounds) {
    if (compareCalendarDays(day, bounds.start) < 0) return false;
    if (compareCalendarDays(day, bounds.end) > 0) return false;
  }

  if (concrete && compareCalendarDays(concrete, day) === 0) return true;

  if (weekdays.length === 0) return false;

  if (concrete && compareCalendarDays(concrete, day) !== 0) {
    if (!isYearRoundNotes(session["Price Notes"]) && !bounds) return false;
  }

  const weekday = WEEKDAY_NAMES[calendarWeekdayIndex(day)];
  return weekdays.includes(weekday);
}

export function resolveSessionOccurrenceDay(
  session: Session,
  today: CalendarDay = todayCalendarDay()
): CalendarDay | null {
  const concrete = sessionCalendarDay(session);
  const weekdays = parseDaysOfWeek(session["Days of the Week"]);
  const bounds = sessionScheduleBounds(session, today);

  if (bounds && compareCalendarDays(today, bounds.end) > 0) {
    return null;
  }

  if (concrete && compareCalendarDays(concrete, today) >= 0) {
    return concrete;
  }

  if (weekdays.length === 0) return null;

  // Past one-off dated sessions stay off the board unless they look recurring.
  if (concrete && compareCalendarDays(concrete, today) < 0) {
    if (!isYearRoundNotes(session["Price Notes"]) && !bounds) {
      return null;
    }
  }

  const from =
    bounds && compareCalendarDays(today, bounds.start) < 0
      ? bounds.start
      : today;
  const projected = projectNextWeekday(weekdays, from);
  if (!projected) return null;
  if (bounds && compareCalendarDays(projected, bounds.end) > 0) {
    return null;
  }
  return projected;
}

/**
 * True when a weekday session repeats across dates, rather than landing on
 * one concrete day. Used to summarize ongoing classes by day and time.
 */
export function sessionRepeatsWeekly(
  session: Session,
  today: CalendarDay = todayCalendarDay()
): boolean {
  const weekdays = parseDaysOfWeek(session["Days of the Week"]);
  if (weekdays.length === 0) return false;
  if (isYearRoundNotes(session["Price Notes"])) return true;
  const bounds = sessionScheduleBounds(session, today);
  if (bounds) return compareCalendarDays(bounds.start, bounds.end) !== 0;
  return sessionCalendarDay(session) == null;
}

const MONTH_ONLY_YEAR_RANGE_RE = new RegExp(
  `\\b(${MONTH_TOKEN_PATTERN})\\s*[–—-]\\s*(${MONTH_TOKEN_PATTERN}),?\\s*(20\\d{2})\\b`,
  "i"
);

function monthOnlyRangeEnd(notes: string): CalendarDay | null {
  const match = notes.match(MONTH_ONLY_YEAR_RANGE_RE);
  if (!match) return null;
  const endMonth = MONTHS[match[2].toLowerCase()];
  const endYear = Number(match[3]);
  if (endMonth === undefined || !Number.isFinite(endYear)) return null;
  const lastDay = new Date(endYear, endMonth + 1, 0).getDate();
  return { year: endYear, month: endMonth, day: lastDay };
}

/**
 * True when a session has an explicit calendar date or date range (year >= 2025)
 * that ended strictly before `today`. Ongoing exhibits ("Opened ..."),
 * year-round schedules, annual seasonal bounds, yearless ranges, and undated
 * sessions are never considered past.
 */
export function isSessionPast(
  session: Session,
  today: CalendarDay = todayCalendarDay()
): boolean {
  const notes = String(session["Price Notes"] ?? "").trim();
  if (/^opened\b/i.test(notes) || isYearRoundNotes(notes)) return false;
  if (laborDayScheduleBounds(notes, today)) return false;

  const bounds = sessionScheduleBounds(session, today);
  if (bounds) {
    return (
      bounds.end.year >= 2025 && compareCalendarDays(bounds.end, today) < 0
    );
  }

  const monthEnd = monthOnlyRangeEnd(notes);
  if (monthEnd) {
    return monthEnd.year >= 2025 && compareCalendarDays(monthEnd, today) < 0;
  }

  const concrete = sessionCalendarDay(session);
  if (concrete) {
    return (
      concrete.year >= 2025 && compareCalendarDays(concrete, today) < 0
    );
  }

  return false;
}

/**
 * Drop expired sessions from an activity; returns null when an activity had
 * sessions and every single one of them is in the past.
 */
export function withoutPastActivitySessions(
  activity: EnrichedActivity,
  today: CalendarDay = todayCalendarDay()
): EnrichedActivity | null {
  const sessions = activity.sessions ?? [];
  if (sessions.length === 0) return activity;
  const activeSessions = sessions.filter(
    (session) => !isSessionPast(session, today)
  );
  if (activeSessions.length === 0) return null;
  if (activeSessions.length === sessions.length) return activity;
  return { ...activity, sessions: activeSessions };
}

/** Filter out activities whose dated sessions have all passed. */
export function omitPastActivities(
  activities: EnrichedActivity[],
  now = new Date()
): EnrichedActivity[] {
  const today = todayCalendarDay(now);
  const out: EnrichedActivity[] = [];
  for (const activity of activities) {
    const next = withoutPastActivitySessions(activity, today);
    if (next) out.push(next);
  }
  return out;
}

function formatCardDate(day: CalendarDay, opts?: { weekday?: boolean }): string {
  const date = new Date(day.year, day.month, day.day);
  return date.toLocaleDateString("en-US", {
    weekday: opts?.weekday ? "short" : undefined,
    month: "short",
    day: "numeric",
  });
}

/** Single-session date label for Upcoming Sessions rows (e.g. "Sun, Dec 6"). */
export function sessionDateLabel(session: Session): string | null {
  const day = resolveSessionOccurrenceDay(session);
  if (!day) return null;
  return formatCardDate(day, { weekday: true });
}

/** Next upcoming calendar date for a listing card (e.g. "Sat, Jan 16"). */
export function nextUpcomingListingDateLabel(
  sessions: Session[],
  today: CalendarDay = todayCalendarDay()
): string | null {
  let earliest: CalendarDay | null = null;
  for (const session of sessions) {
    const day = resolveSessionOccurrenceDay(session, today);
    if (!day || compareCalendarDays(day, today) < 0) continue;
    if (!earliest || compareCalendarDays(day, earliest) < 0) earliest = day;
  }
  if (!earliest) return null;
  return formatCardDate(earliest, { weekday: true });
}

/** Minutes from midnight for session start time; null when missing/placeholder. */
export function sessionStartTimeMinutes(
  time: string | null | undefined
): number | null {
  if (isPlaceholderTime(time)) return null;
  const trimmed = String(time).trim();
  const match = trimmed.match(/^(\d{1,2}):(\d{2})(?:\s*([AaPp][Mm]))?$/);
  if (!match) return null;
  let h = Number(match[1]);
  const m = Number(match[2]);
  const meridiem = match[3]?.toLowerCase() ?? null;
  if (!Number.isFinite(h) || !Number.isFinite(m) || m < 0 || m > 59) return null;
  if (meridiem) {
    if (h < 1 || h > 12) return null;
    if (meridiem === "am") {
      if (h === 12) h = 0;
    } else if (h !== 12) {
      h += 12;
    }
  } else if (h < 0 || h > 23) {
    return null;
  }
  return h * 60 + m;
}

/**
 * Compact, scannable date (+ start time) label for organization program cards.
 * Prefers concrete session calendar dates over day-of-week-only schedules.
 */
export function programCardDateLabel(sessions: Session[]): string | null {
  type Dated = { day: CalendarDay; session: Session; timeMin: number | null };
  const byDay = new Map<string, Dated>();
  for (const session of sessions) {
    const day = sessionCalendarDay(session);
    if (!day) continue;
    const key = calendarDayKey(day);
    const timeMin = sessionStartTimeMinutes(session["Start Time"]);
    const existing = byDay.get(key);
    if (
      !existing ||
      (timeMin !== null &&
        (existing.timeMin === null || timeMin < existing.timeMin))
    ) {
      byDay.set(key, { day, session, timeMin });
    }
  }

  const dated = [...byDay.values()].sort((a, b) =>
    compareCalendarDays(a.day, b.day)
  );
  if (dated.length === 0) return null;

  const earliestTime = formatCompactStartTime(dated[0].session["Start Time"]);

  if (dated.length === 1) {
    const datePart = formatCardDate(dated[0].day, { weekday: true });
    return earliestTime ? `${datePart} · ${earliestTime}` : datePart;
  }

  const first = dated[0].day;
  const last = dated[dated.length - 1].day;
  let datePart: string;
  if (first.year === last.year && first.month === last.month) {
    const month = formatCardDate(first).replace(/\s+\d+$/, "");
    datePart = `${month} ${first.day}–${last.day}`;
  } else {
    datePart = `${formatCardDate(first)} – ${formatCardDate(last)}`;
  }
  return earliestTime ? `${datePart} · ${earliestTime}` : datePart;
}

function calendarDayToSortKey(day: CalendarDay): number {
  return day.year * 10000 + (day.month + 1) * 100 + day.day;
}

/** Upper West Side "today" in America/New_York, so UTC midnight does not skip the local day. */
export function todayCalendarDay(now = new Date()): CalendarDay {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: "America/New_York",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(now);
  const value = (type: Intl.DateTimeFormatPartTypes) =>
    Number(parts.find((part) => part.type === type)?.value ?? "");
  return {
    year: value("year"),
    month: value("month") - 1,
    day: value("day"),
  };
}

/**
 * Earliest resolvable session/event as YYYYMMDD * 10000 + minutes for sorting.
 * Uses the same Start Date → Price Notes → URL resolution as card labels.
 * Time-of-day is included so same-day events order chronologically.
 */
export function earliestSessionSortKey(sessions: Session[]): number | null {
  let bestDay: CalendarDay | null = null;
  let bestTime = Number.POSITIVE_INFINITY;
  for (const session of sessions) {
    const day = sessionCalendarDay(session);
    if (!day) continue;
    const timeMin = sessionStartTimeMinutes(session["Start Time"]);
    const minutes = timeMin ?? 24 * 60;
    if (
      !bestDay ||
      compareCalendarDays(day, bestDay) < 0 ||
      (compareCalendarDays(day, bestDay) === 0 && minutes < bestTime)
    ) {
      bestDay = day;
      bestTime = minutes;
    }
  }
  if (!bestDay) return null;
  return calendarDayToSortKey(bestDay) * 10000 + (Number.isFinite(bestTime) ? bestTime : 0);
}

/**
 * Earliest session/event calendar day on or after `today` as YYYYMMDD.
 * Same date resolution as {@link earliestSessionSortKey} / card labels.
 */
export function earliestUpcomingSessionSortKey(
  sessions: Session[],
  today: CalendarDay = todayCalendarDay()
): number | null {
  let earliest: CalendarDay | null = null;
  for (const session of sessions) {
    const day = sessionCalendarDay(session);
    if (!day || compareCalendarDays(day, today) < 0) continue;
    if (!earliest || compareCalendarDays(day, earliest) < 0) {
      earliest = day;
    }
  }
  if (!earliest) return null;
  return calendarDayToSortKey(earliest);
}

/** Next upcoming session date label (e.g. "Wed, Dec 31"), or null if none. */
export function nextUpcomingSessionDateLabel(
  sessions: Session[],
  today: CalendarDay = todayCalendarDay()
): string | null {
  let earliest: CalendarDay | null = null;
  for (const session of sessions) {
    const day = sessionCalendarDay(session);
    if (!day || compareCalendarDays(day, today) < 0) continue;
    if (!earliest || compareCalendarDays(day, earliest) < 0) {
      earliest = day;
    }
  }
  if (!earliest) return null;
  return formatCardDate(earliest, { weekday: true });
}

/** "Jan 4- Feb 28" / "January 4 – February 28, 2027" → display bits. */
export function sessionSeasonMeta(sessions: Session[]): {
  seasonBadge: string | null;
  dateRange: string | null;
} {
  const notes = [
    ...sessions.map((s) => s["Price Notes"] ?? ""),
    ...sessions.map((s) => s.Notes ?? ""),
  ].join(" | ");

  const rangeMatch = notes.match(
    /([A-Za-z]+\s+\d{1,2})\s*[–—-]\s*([A-Za-z]+\s+\d{1,2}(?:,?\s*\d{4})?)/
  );
  if (!rangeMatch) {
    return { seasonBadge: null, dateRange: null };
  }

  const start = parseLooseDate(rangeMatch[1]);
  const end = parseLooseDate(rangeMatch[2]);
  if (!start || !end) return { seasonBadge: null, dateRange: null };

  const year =
    end.year ??
    start.year ??
    (() => {
      const reg = notes.match(
        /(?:registration|member registration)\s+(\d{1,2})\/(\d{1,2})\/(\d{4})/i
      );
      if (reg) {
        const regYear = Number(reg[3]);
        // Jan–Mar sessions after Dec registration → next calendar year.
        if (start.month <= 2 && Number(reg[1]) === 12) return regYear + 1;
        return regYear;
      }
      return undefined;
    })();

  const dateRange = `${MONTH_NAMES[start.month]} ${start.day} – ${MONTH_NAMES[end.month]} ${end.day}`;

  const midMonth = Math.round((start.month + end.month) / 2);
  let season = "Session";
  if (midMonth <= 1 || midMonth === 11) season = "Winter";
  else if (midMonth >= 2 && midMonth <= 4) season = "Spring";
  else if (midMonth >= 5 && midMonth <= 7) season = "Summer";
  else season = "Fall";

  const seasonBadge = year ? `${season} ${year}` : season;
  return { seasonBadge, dateRange };
}

export function sortSessionsByDay(sessions: Session[]): Session[] {
  const order = [
    "Monday",
    "Tuesday",
    "Wednesday",
    "Thursday",
    "Friday",
    "Saturday",
    "Sunday",
  ];
  return [...sessions].sort((a, b) => {
    const da = parseDaysOfWeek(a["Days of the Week"])[0] ?? "";
    const db = parseDaysOfWeek(b["Days of the Week"])[0] ?? "";
    const ia = order.indexOf(da);
    const ib = order.indexOf(db);
    if (ia !== ib) return (ia < 0 ? 99 : ia) - (ib < 0 ? 99 : ib);
    return String(a["Start Time"] ?? "").localeCompare(
      String(b["Start Time"] ?? "")
    );
  });
}
