import { parseStartTimeMinutes } from "@/lib/activity-filters";
import { getEnrichedActivities } from "@/lib/data";
import {
  formatCompactStartTime,
  resolveSessionOccurrenceDay,
  sessionOccursOnCalendarDay,
  todayCalendarDay,
  withoutPastActivitySessions,
  type CalendarDay,
} from "@/lib/session-display";
import { resolveWhenPreset } from "@/lib/when-presets";
import type { EnrichedActivity, Session } from "@/types";

/**
 * Activity Types for the home / activities "Upcoming events" section.
 * Event, Performance, and Workshop only (filters/chips match).
 */
const UPCOMING_EVENTS_ACTIVITY_TYPES = new Set([
  "event",
  "events",
  "performance",
  "workshop",
]);

/**
 * Activity Types for the home "Things to do" section.
 * Drop-in Class (incl. "Drop in class") and Open Play.
 */
const THINGS_TO_DO_ACTIVITY_TYPES = new Set([
  "drop-in class",
  "drop in class",
  "open play",
]);

/** Quick date-range chips (legacy; home section now uses type filters + 7-day strip). */
export const UPCOMING_EVENTS_RANGE_OPTIONS = [
  { id: "all", label: "All Events" },
  { id: "this-week", label: "This Week" },
  { id: "this-weekend", label: "This Weekend" },
  { id: "next-2-weeks", label: "Next 2 Weeks" },
  { id: "this-month", label: "This Month" },
] as const;

export type UpcomingEventsRangeId =
  (typeof UPCOMING_EVENTS_RANGE_OPTIONS)[number]["id"];

/** Activity-type chips on the home Upcoming Events section. */
export const UPCOMING_EVENTS_TYPE_OPTIONS = [
  { id: "all", label: "All" },
  { id: "event", label: "Event" },
  { id: "performance", label: "Performance" },
  { id: "workshop", label: "Workshop" },
] as const;

export type UpcomingEventsTypeId =
  (typeof UPCOMING_EVENTS_TYPE_OPTIONS)[number]["id"];

/** Activity-type chips on the home Things to do section. */
export const THINGS_TO_DO_TYPE_OPTIONS = [
  { id: "all", label: "All" },
  { id: "drop-in", label: "Drop-in Class" },
  { id: "open-play", label: "Open Play" },
] as const;

export type ThingsToDoTypeId =
  (typeof THINGS_TO_DO_TYPE_OPTIONS)[number]["id"];

/**
 * Combined home calendar chips: Upcoming events + Things to do types.
 */
export const HOME_CALENDAR_TYPE_OPTIONS = [
  { id: "all", label: "All" },
  { id: "event", label: "Event" },
  { id: "performance", label: "Performance" },
  { id: "workshop", label: "Workshop" },
  { id: "drop-in", label: "Drop-in Class" },
  { id: "open-play", label: "Open Play" },
] as const;

export type HomeCalendarTypeId =
  (typeof HOME_CALENDAR_TYPE_OPTIONS)[number]["id"];

/** One day in the home Upcoming Events / Things to do 7-day strip. */
export type UpcomingEventDayChip = {
  sortKey: number;
  iso: string;
  weekday: string;
  day: number;
  eventCount: number;
};

function normalizeActivityType(
  activityType: string | null | undefined
): string {
  return (activityType ?? "").trim().toLowerCase();
}

/** True when Activity Type belongs in Upcoming events. */
export function isUpcomingEventsActivityType(
  activityType: string | null | undefined
): boolean {
  const lower = normalizeActivityType(activityType);
  if (!lower) return false;
  if (UPCOMING_EVENTS_ACTIVITY_TYPES.has(lower)) return true;
  if (lower.includes("workshop")) return true;
  if (lower.includes("performance")) return true;
  // Require "event" as its own token (avoid matching unrelated labels).
  if (/(^|[\s/&-])events?($|[\s/&-])/.test(lower)) return true;
  return false;
}

/** @deprecated Prefer {@link isUpcomingEventsActivityType}. */
export function isUpcomingActivityType(
  activityType: string | null | undefined
): boolean {
  return isUpcomingEventsActivityType(activityType);
}

/** True when Activity Type belongs in Things to do. */
export function isThingsToDoActivityType(
  activityType: string | null | undefined
): boolean {
  const lower = normalizeActivityType(activityType);
  if (!lower) return false;
  if (THINGS_TO_DO_ACTIVITY_TYPES.has(lower)) return true;
  if (lower.includes("drop-in") || lower.includes("drop in")) return true;
  if (lower.includes("open play") || lower.includes("playspace")) return true;
  return false;
}

export type UpcomingEventItem = {
  activity: EnrichedActivity;
  /** Session this listing represents (one card per upcoming session). */
  sessionId: string;
  sortKey: number;
  dateLabel: string;
  /** Compact start time for the next upcoming session (closed card). */
  timeLabel: string | null;
  /** Compact end time when the session has one. */
  endTimeLabel: string | null;
  /** Minutes from midnight for chronological ordering within a day. */
  timeMinutes: number | null;
  /** Minutes from midnight for the session end time. */
  endTimeMinutes: number | null;
  /** Optional destination when the card is not an activity page. */
  href?: string;
  /** Museum visits and similar all-day walk-in listings. */
  allDay?: boolean;
};

/** Destination for a listing card: organization page or activity page. */
export function listingHref(item: {
  href?: string | null;
  activity: { "Activity ID": string };
}): string {
  const href = item.href?.trim();
  if (href) return href;
  return `/activities/${item.activity["Activity ID"]}`;
}

export type UpcomingEventDateGroup = {
  sortKey: number;
  dateLabel: string;
  events: UpcomingEventItem[];
};

/** Parts for the left-rail day block (from YYYYMMDD sortKey). */
export type UpcomingEventDateParts = {
  weekday: string;
  month: string;
  day: number;
};

/** Split a YYYYMMDD sort key into short weekday / month / day numerals. */
export function upcomingEventDateParts(
  sortKey: number
): UpcomingEventDateParts | null {
  const raw = String(sortKey);
  if (!/^\d{8}$/.test(raw)) return null;
  const year = Number(raw.slice(0, 4));
  const monthIndex = Number(raw.slice(4, 6)) - 1;
  const day = Number(raw.slice(6, 8));
  if (
    !Number.isFinite(year) ||
    monthIndex < 0 ||
    monthIndex > 11 ||
    day < 1 ||
    day > 31
  ) {
    return null;
  }
  const date = new Date(year, monthIndex, day);
  if (
    date.getFullYear() !== year ||
    date.getMonth() !== monthIndex ||
    date.getDate() !== day
  ) {
    return null;
  }
  return {
    weekday: date.toLocaleDateString("en-US", { weekday: "short" }),
    month: date.toLocaleDateString("en-US", { month: "short" }),
    day,
  };
}

function isoToSortKey(iso: string): number {
  return Number(iso.replace(/-/g, ""));
}

function endOfMonthIso(now: Date): string {
  const last = new Date(now.getFullYear(), now.getMonth() + 1, 0);
  const y = last.getFullYear();
  const m = String(last.getMonth() + 1).padStart(2, "0");
  const d = String(last.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function addDaysIso(now: Date, days: number): string {
  const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() + days);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

function todayIso(now: Date): string {
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function calendarDayToSortKey(day: CalendarDay): number {
  return day.year * 10000 + (day.month + 1) * 100 + day.day;
}

function compareCalendarDays(a: CalendarDay, b: CalendarDay): number {
  if (a.year !== b.year) return a.year - b.year;
  if (a.month !== b.month) return a.month - b.month;
  return a.day - b.day;
}

function formatCardDate(day: CalendarDay, opts?: { weekday?: boolean }): string {
  const date = new Date(day.year, day.month, day.day);
  return date.toLocaleDateString("en-US", {
    weekday: opts?.weekday ? "short" : undefined,
    month: "short",
    day: "numeric",
  });
}

/**
 * Next upcoming session on or after `today`, earliest by date then start time.
 * Uses concrete dates when present; otherwise projects weekdays for recurring /
 * year-round / still-active date-range schedules.
 */
export function nextUpcomingSession(
  sessions: Session[],
  today: CalendarDay = todayCalendarDay()
): Session | null {
  let best: Session | null = null;
  let bestDay: CalendarDay | null = null;
  let bestMinutes: number | null = null;

  for (const session of sessions) {
    const day = resolveSessionOccurrenceDay(session, today);
    if (!day || compareCalendarDays(day, today) < 0) continue;
    const minutes = parseStartTimeMinutes(session["Start Time"]);
    if (!best || !bestDay) {
      best = session;
      bestDay = day;
      bestMinutes = minutes;
      continue;
    }
    const dayCmp = compareCalendarDays(day, bestDay);
    if (dayCmp < 0) {
      best = session;
      bestDay = day;
      bestMinutes = minutes;
      continue;
    }
    if (dayCmp > 0) continue;
    const a = minutes ?? Number.POSITIVE_INFINITY;
    const b = bestMinutes ?? Number.POSITIVE_INFINITY;
    if (a < b) {
      best = session;
      bestDay = day;
      bestMinutes = minutes;
    }
  }

  return best;
}

/**
 * Inclusive YYYYMMDD bounds for a home Upcoming Events quick filter.
 * `null` means no date constraint (All Events).
 */
export function resolveUpcomingEventsRange(
  rangeId: UpcomingEventsRangeId,
  now = new Date()
): { from: number; to: number } | null {
  if (rangeId === "all") return null;

  if (rangeId === "this-week" || rangeId === "this-weekend") {
    const { range } = resolveWhenPreset(rangeId, now);
    if (!range) return null;
    return { from: isoToSortKey(range.from), to: isoToSortKey(range.to) };
  }

  if (rangeId === "next-2-weeks") {
    return {
      from: isoToSortKey(todayIso(now)),
      to: isoToSortKey(addDaysIso(now, 13)),
    };
  }

  if (rangeId === "this-month") {
    return {
      from: isoToSortKey(todayIso(now)),
      to: isoToSortKey(endOfMonthIso(now)),
    };
  }

  return null;
}

/** Keep events whose next session falls inside an inclusive YYYYMMDD window. */
export function filterUpcomingEventsByRange(
  events: UpcomingEventItem[],
  rangeId: UpcomingEventsRangeId,
  now = new Date()
): UpcomingEventItem[] {
  const bounds = resolveUpcomingEventsRange(rangeId, now);
  if (!bounds) return events;
  return events.filter(
    (item) => item.sortKey >= bounds.from && item.sortKey <= bounds.to
  );
}

/** Map an activity type into one of the home Upcoming type chips. */
export function upcomingEventTypeBucket(
  activityType: string | null | undefined
): Exclude<UpcomingEventsTypeId, "all"> | null {
  const lower = normalizeActivityType(activityType);
  if (!lower) return null;
  if (lower.includes("workshop")) return "workshop";
  if (lower.includes("performance")) return "performance";
  if (/(^|[\s/&-])events?($|[\s/&-])/.test(lower) || lower === "event") {
    return "event";
  }
  return null;
}

/** Map an activity type into one of the Things to do type chips. */
export function thingsToDoTypeBucket(
  activityType: string | null | undefined
): Exclude<ThingsToDoTypeId, "all"> | null {
  const lower = normalizeActivityType(activityType);
  if (!lower) return null;
  if (lower.includes("open play") || lower.includes("playspace")) {
    return "open-play";
  }
  if (lower.includes("drop-in") || lower.includes("drop in")) {
    return "drop-in";
  }
  return null;
}

/** Keep events that match a home Upcoming type chip (`all` = no filter). */
export function filterUpcomingEventsByType(
  events: UpcomingEventItem[],
  typeId: UpcomingEventsTypeId
): UpcomingEventItem[] {
  if (typeId === "all") return events;
  return events.filter(
    (item) => upcomingEventTypeBucket(item.activity["Activity Type"]) === typeId
  );
}

/** Keep Things to do items that match a type chip (`all` = no filter). */
export function filterThingsToDoByType(
  events: UpcomingEventItem[],
  typeId: ThingsToDoTypeId
): UpcomingEventItem[] {
  if (typeId === "all") return events;
  return events.filter(
    (item) => thingsToDoTypeBucket(item.activity["Activity Type"]) === typeId
  );
}

/** Map an activity type into a combined home calendar chip. */
export function homeCalendarTypeBucket(
  activityType: string | null | undefined
): Exclude<HomeCalendarTypeId, "all"> | null {
  return (
    upcomingEventTypeBucket(activityType) ??
    thingsToDoTypeBucket(activityType)
  );
}

/** Keep listings that match a combined home calendar type chip. */
export function filterHomeCalendarByType(
  events: UpcomingEventItem[],
  typeId: HomeCalendarTypeId
): UpcomingEventItem[] {
  if (typeId === "all") return events;
  return events.filter(
    (item) => homeCalendarTypeBucket(item.activity["Activity Type"]) === typeId
  );
}

/** Merge Upcoming + Things to do and sort chronologically. */
export function mergeHomeCalendarItems(
  upcoming: UpcomingEventItem[],
  thingsToDo: UpcomingEventItem[]
): UpcomingEventItem[] {
  return [...upcoming, ...thingsToDo].sort((a, b) => {
    if (a.sortKey !== b.sortKey) return a.sortKey - b.sortKey;
    const aMin = a.timeMinutes ?? Number.POSITIVE_INFINITY;
    const bMin = b.timeMinutes ?? Number.POSITIVE_INFINITY;
    if (aMin !== bMin) return aMin - bMin;
    const nameCmp = (a.activity["Activity Name"] ?? "").localeCompare(
      b.activity["Activity Name"] ?? "",
      "en",
      { sensitivity: "base", numeric: true }
    );
    if (nameCmp !== 0) return nameCmp;
    return a.sessionId.localeCompare(b.sessionId);
  });
}

/** Build the next 7 consecutive calendar days with per-day event counts. */
export function buildUpcomingEventDayChips(
  events: UpcomingEventItem[],
  now = new Date(),
  dayCount = 7
): UpcomingEventDayChip[] {
  const counts = new Map<number, number>();
  for (const item of events) {
    counts.set(item.sortKey, (counts.get(item.sortKey) ?? 0) + 1);
  }

  const chips: UpcomingEventDayChip[] = [];
  const today = todayCalendarDay(now);
  for (let offset = 0; offset < dayCount; offset += 1) {
    const date = new Date(today.year, today.month, today.day + offset);
    const iso = todayIso(date);
    const sortKey = isoToSortKey(iso);
    chips.push({
      sortKey,
      iso,
      weekday: date
        .toLocaleDateString("en-US", { weekday: "short" })
        .toUpperCase(),
      day: date.getDate(),
      eventCount: counts.get(sortKey) ?? 0,
    });
  }
  return chips;
}

/** Events whose next session falls on a specific YYYYMMDD day. */
export function filterUpcomingEventsByDay(
  events: UpcomingEventItem[],
  sortKey: number
): UpcomingEventItem[] {
  return events.filter((item) => item.sortKey === sortKey);
}

/** Group chronologically sorted events under shared date headers. */
export function groupUpcomingEventsByDate(
  events: UpcomingEventItem[]
): UpcomingEventDateGroup[] {
  const groups: UpcomingEventDateGroup[] = [];
  for (const item of events) {
    const last = groups[groups.length - 1];
    if (last && last.sortKey === item.sortKey) {
      last.events.push(item);
      continue;
    }
    groups.push({
      sortKey: item.sortKey,
      dateLabel: item.dateLabel,
      events: [item],
    });
  }
  return groups;
}

function compareUpcomingItems(a: UpcomingEventItem, b: UpcomingEventItem): number {
  if (a.sortKey !== b.sortKey) return a.sortKey - b.sortKey;
  const aMin = a.timeMinutes ?? Number.POSITIVE_INFINITY;
  const bMin = b.timeMinutes ?? Number.POSITIVE_INFINITY;
  if (aMin !== bMin) return aMin - bMin;
  const nameCmp = (a.activity["Activity Name"] ?? "").localeCompare(
    b.activity["Activity Name"] ?? "",
    "en",
    { sensitivity: "base", numeric: true }
  );
  if (nameCmp !== 0) return nameCmp;
  return a.sessionId.localeCompare(b.sessionId);
}

/**
 * One listing per upcoming session occurrence (not one per activity), so
 * multi-slot Open Play / multi-date workshops each appear on the day strip.
 */
function collectUpcoming(
  predicate: (activity: EnrichedActivity) => boolean,
  now = new Date()
): UpcomingEventItem[] {
  const today = todayCalendarDay(now);
  const items: UpcomingEventItem[] = [];

  for (const activity of getEnrichedActivities()) {
    const status = (activity.Status ?? "").toString().trim().toLowerCase();
    if (status && status !== "active") continue;
    if (!predicate(activity)) continue;

    for (const session of activity.sessions ?? []) {
      const day = resolveSessionOccurrenceDay(session, today);
      if (!day || compareCalendarDays(day, today) < 0) continue;

      const sortKey = calendarDayToSortKey(day);
      const dateLabel = formatCardDate(day, { weekday: true });
      const timeMinutes = parseStartTimeMinutes(session["Start Time"]);
      const timeLabel = formatCompactStartTime(session["Start Time"]);
      const endTimeMinutes = parseStartTimeMinutes(session["End Time"]);
      const endTimeLabel = formatCompactStartTime(session["End Time"]);

      items.push({
        activity,
        sessionId: session["Session ID"],
        sortKey,
        dateLabel,
        timeLabel,
        endTimeLabel,
        timeMinutes,
        endTimeMinutes,
      });
    }
  }

  items.sort(compareUpcomingItems);
  return items;
}

/**
 * Drop Event / Performance / Workshop activities whose sessions are all
 * in the past. Non-event types are unchanged. Used so past one-offs leave
 * public listings automatically.
 */
export function withoutPastDatedEvents(
  activity: EnrichedActivity,
  now = new Date()
): EnrichedActivity | null {
  const today = todayCalendarDay(now);
  const pruned = withoutPastActivitySessions(activity, today);
  if (!pruned) return null;
  if (!isUpcomingEventsActivityType(pruned["Activity Type"])) {
    return pruned;
  }
  const sessions = (pruned.sessions ?? []).filter(
    (session) => resolveSessionOccurrenceDay(session, today) != null
  );
  if (sessions.length === 0) return null;
  if (sessions.length === (pruned.sessions ?? []).length) return pruned;
  return { ...pruned, sessions };
}

/** Filter a list with {@link withoutPastDatedEvents}. */
export function omitPastDatedEvents(
  activities: EnrichedActivity[],
  now = new Date()
): EnrichedActivity[] {
  const out: EnrichedActivity[] = [];
  for (const activity of activities) {
    const next = withoutPastDatedEvents(activity, now);
    if (next) out.push(next);
  }
  return out;
}

/**
 * Active Upcoming events (Event / Performance / Workshop) with a resolvable
 * upcoming session date, sorted chronologically (soonest date, then time).
 */
function collectTypedUpcoming(
  predicate: (activityType: string | null | undefined) => boolean,
  now = new Date()
): UpcomingEventItem[] {
  return collectUpcoming(
    (activity) => predicate(activity["Activity Type"]),
    now
  );
}

export function getUpcomingEvents(now = new Date()): UpcomingEventItem[] {
  return collectTypedUpcoming(isUpcomingEventsActivityType, now);
}

/**
 * Active Things to do (Drop-in Class / Open Play) with a resolvable upcoming
 * session date, sorted chronologically (soonest date, then time).
 */
export function getThingsToDo(now = new Date()): UpcomingEventItem[] {
  return collectTypedUpcoming(isThingsToDoActivityType, now);
}

/** Formats shown in the daily home and week schedule ("This week on the UWS"). */
export const DAILY_ACTIVITY_TYPES = [
  "Drop-in Class",
  "Event",
  "Exhibit",
  "Facility Rental",
  "Movie Screening",
  "Ongoing Attraction",
  "Open Play",
  "Performance",
  "Tour",
  "Workshop",
] as const;

/**
 * Historical Society museum-hour listings. They are Ongoing Attractions, so
 * the daily schedule would otherwise treat them as timed drop-ins.
 */
const HISTORICAL_SOCIETY_MUSEUM_LISTING_IDS = new Set([
  "ACT-17696", // DiMenna Children’s History Museum
  "ACT-17697", // History Detective Briefcases
]);

const HISTORICAL_SOCIETY_MUSEUM_LISTING_NAMES = new Set([
  "dimenna children’s history museum",
  "dimenna children's history museum",
  "history detective briefcases",
]);

function listingOrganizationBlob(activity: EnrichedActivity): string {
  return [
    activity["Default Location Name"],
    activity.organization?.["Organization Name"],
  ]
    .map((value) => (value ?? "").toString().trim().toLowerCase())
    .join(" ");
}

/** True for the Historical Society museum listings that are not drop-in events. */
export function isHistoricalSocietyMuseumListing(
  activity: EnrichedActivity
): boolean {
  const id = (activity["Activity ID"] ?? "").trim();
  if (HISTORICAL_SOCIETY_MUSEUM_LISTING_IDS.has(id)) return true;

  const typeTokens = weekendActivityTypeTokens(activity["Activity Type"]);
  if (!typeTokens.includes("ongoing attraction")) return false;

  const org = listingOrganizationBlob(activity);
  if (!org.includes("historical")) return false;

  const name = (activity["Activity Name"] ?? "")
    .normalize("NFKC")
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/\s+/g, " ")
    .trim()
    .toLowerCase();
  return HISTORICAL_SOCIETY_MUSEUM_LISTING_NAMES.has(name);
}

function isDailyScheduleActivity(activity: EnrichedActivity): boolean {
  if (isHistoricalSocietyMuseumListing(activity)) return false;
  return isDailyActivityType(activity["Activity Type"]);
}

/** True when an activity format belongs in Today / This week on the UWS. */
export function isDailyActivityType(
  activityType: string | null | undefined
): boolean {
  const tokens = weekendActivityTypeTokens(activityType);
  if (tokens.length === 0) return false;
  return DAILY_ACTIVITY_TYPES.some((allowed) => {
    const needle = allowed.toLowerCase();
    return tokens.some((token) => {
      if (token === needle) return true;
      if (needle === "drop-in class") {
        return token === "drop in class" || token === "drop-in";
      }
      if (needle === "event") return token === "events";
      return false;
    });
  });
}

/**
 * Daily home and week listings: active sessions across the next 7 days for
 * drop-in, event, exhibit, screening, attraction, open play, performance,
 * tour, workshop, and facility rental formats.
 */
export function getDailyActivityListings(
  now = new Date()
): UpcomingEventItem[] {
  return dedupeSameTimeListings(
    getUpcomingListings(isDailyScheduleActivity, now, 7)
  );
}

/**
 * Daily listings across every day of a given calendar month (0-indexed month).
 * Powers the interactive full monthly calendar page.
 */
export function getDailyActivityListingsForMonth(
  year: number,
  monthIndex0: number
): UpcomingEventItem[] {
  const daysInMonth = new Date(year, monthIndex0 + 1, 0).getDate();
  const days: CalendarDay[] = [];
  for (let day = 1; day <= daysInMonth; day += 1) {
    days.push({ year, month: monthIndex0, day });
  }

  const items: UpcomingEventItem[] = [];
  for (const activity of getEnrichedActivities()) {
    if (!isActiveActivity(activity)) continue;
    if (!isDailyScheduleActivity(activity)) continue;
    for (const session of activity.sessions ?? []) {
      for (const day of days) {
        if (!sessionOccursOnCalendarDay(session, day)) continue;
        items.push(listingFromSession(activity, session, day));
      }
    }
  }

  items.sort(compareUpcomingItems);
  return dedupeSameTimeListings(items);
}

function normalizeListingName(value: string | null | undefined): string {
  return (value ?? "")
    .normalize("NFKC")
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/\s+/g, " ")
    .trim()
    .toLowerCase();
}

/** Keep one row when the same activity is listed twice at the same time. */
function dedupeSameTimeListings(
  items: UpcomingEventItem[]
): UpcomingEventItem[] {
  const best = new Map<string, UpcomingEventItem>();
  for (const item of items) {
    const org =
      item.activity.organization?.["Organization Name"] ??
      item.activity["Default Location Name"];
    const location =
      item.activity.location?.["Location ID"] ??
      item.activity.location?.["Street Address"] ??
      "";
    const key = [
      item.sortKey,
      normalizeListingName(org),
      normalizeListingName(item.activity["Activity Name"]),
      normalizeListingName(location),
      item.timeMinutes ?? "",
      item.endTimeMinutes ?? "",
    ].join("|");
    const current = best.get(key);
    if (!current) {
      best.set(key, item);
      continue;
    }
    const currentSessions = current.activity.sessions?.length ?? 0;
    const nextSessions = item.activity.sessions?.length ?? 0;
    if (nextSessions > currentSessions) best.set(key, item);
  }
  return [...best.values()].sort(compareUpcomingItems);
}

function isActiveActivity(activity: EnrichedActivity): boolean {
  const status = (activity.Status ?? "").toString().trim().toLowerCase();
  return !status || status === "active";
}

function addDays(day: CalendarDay, delta: number): CalendarDay {
  const date = new Date(day.year, day.month, day.day + delta);
  return {
    year: date.getFullYear(),
    month: date.getMonth(),
    day: date.getDate(),
  };
}

function listingFromSession(
  activity: EnrichedActivity,
  session: Session,
  day: CalendarDay
): UpcomingEventItem {
  return {
    activity,
    sessionId: session["Session ID"],
    sortKey: calendarDayToSortKey(day),
    dateLabel: formatCardDate(day, { weekday: true }),
    timeLabel: formatCompactStartTime(session["Start Time"]),
    endTimeLabel: formatCompactStartTime(session["End Time"]),
    timeMinutes: parseStartTimeMinutes(session["Start Time"]),
    endTimeMinutes: parseStartTimeMinutes(session["End Time"]),
  };
}

/** Formats shown on the This Weekend page. */
export const WEEKEND_ACTIVITY_TYPES = [
  "Drop-in Class",
  "Event",
  "Exhibit",
  "Movie Screening",
  "Ongoing Attraction",
  "Open Play",
  "Performance",
  "Tour",
  "Workshop",
] as const;

function weekendActivityTypeTokens(
  activityType: string | null | undefined
): string[] {
  return (activityType ?? "")
    .split(",")
    .map((token) => token.trim().toLowerCase())
    .filter(Boolean);
}

/** True when an activity belongs on the This Weekend list. */
export function isWeekendActivityType(
  activityType: string | null | undefined
): boolean {
  const tokens = weekendActivityTypeTokens(activityType);
  if (tokens.length === 0) return false;
  return WEEKEND_ACTIVITY_TYPES.some((allowed) => {
    const needle = allowed.toLowerCase();
    return tokens.some((token) => {
      if (token === needle) return true;
      if (needle === "drop-in class") {
        return token === "drop in class" || token === "drop-in";
      }
      if (needle === "event") return token === "events";
      return false;
    });
  });
}

/**
 * Friday, Saturday, and Sunday for the current weekend when today is Fri–Sun,
 * otherwise the upcoming Friday–Sunday.
 */
export function thisWeekendDays(now = new Date()): CalendarDay[] {
  const today = todayCalendarDay(now);
  const jsDay = new Date(today.year, today.month, today.day).getDay();
  let fridayOffset = 5 - jsDay;
  if (jsDay === 0) fridayOffset = -2;
  if (jsDay === 6) fridayOffset = -1;
  if (jsDay === 5) fridayOffset = 0;
  const friday = addDays(today, fridayOffset);
  return [friday, addDays(friday, 1), addDays(friday, 2)];
}

/** YYYYMMDD keys for this weekend's Friday, Saturday, and Sunday. */
export function thisWeekendDaySortKeys(now = new Date()): number[] {
  return thisWeekendDays(now).map(calendarDayToSortKey);
}

function calendarDayMonthName(day: CalendarDay): string {
  return new Date(day.year, day.month, day.day).toLocaleDateString("en-US", {
    month: "long",
  });
}

/** Weekend date span for page copy, such as "December 25–27". */
export function formatThisWeekendDateRange(now = new Date()): string {
  const days = thisWeekendDays(now);
  const first = days[0]!;
  const last = days[days.length - 1]!;
  if (first.year === last.year && first.month === last.month) {
    return `${calendarDayMonthName(first)} ${first.day}–${last.day}`;
  }
  if (first.year === last.year) {
    return `${calendarDayMonthName(first)} ${first.day}–${calendarDayMonthName(last)} ${last.day}`;
  }
  return `${calendarDayMonthName(first)} ${first.day}, ${first.year}–${calendarDayMonthName(last)} ${last.day}, ${last.year}`;
}

/**
 * This weekend's Friday–Sunday sessions for drop-in, event, exhibit,
 * screening, attraction, open play, performance, tour, and workshop listings.
 */
export function getThisWeekendListings(now = new Date()): UpcomingEventItem[] {
  const days = thisWeekendDays(now);
  const items: UpcomingEventItem[] = [];

  for (const activity of getEnrichedActivities()) {
    if (!isActiveActivity(activity)) continue;
    if (isHistoricalSocietyMuseumListing(activity)) continue;
    if (!isWeekendActivityType(activity["Activity Type"])) continue;
    for (const session of activity.sessions ?? []) {
      for (const day of days) {
        if (!sessionOccursOnCalendarDay(session, day)) continue;
        items.push(listingFromSession(activity, session, day));
      }
    }
  }

  items.sort(compareUpcomingItems);
  return dedupeSameTimeListings(items);
}

/**
 * Upcoming occurrences for matching activities, from today through `horizonDays`.
 * Recurring sessions appear on each matching date in the window.
 */
export function getUpcomingListings(
  predicate: (activity: EnrichedActivity) => boolean,
  now = new Date(),
  horizonDays = 60
): UpcomingEventItem[] {
  const today = todayCalendarDay(now);
  const items: UpcomingEventItem[] = [];

  for (const activity of getEnrichedActivities()) {
    if (!isActiveActivity(activity)) continue;
    if (!predicate(activity)) continue;
    for (const session of activity.sessions ?? []) {
      for (let offset = 0; offset < horizonDays; offset += 1) {
        const day = addDays(today, offset);
        if (!sessionOccursOnCalendarDay(session, day)) continue;
        items.push(listingFromSession(activity, session, day));
      }
    }
  }

  items.sort(compareUpcomingItems);
  return items;
}

/** One upcoming listing per matching activity, ordered by the next start. */
export function getNextOccurrenceListings(
  predicate: (activity: EnrichedActivity) => boolean,
  now = new Date()
): UpcomingEventItem[] {
  const today = todayCalendarDay(now);
  const items: UpcomingEventItem[] = [];

  for (const activity of getEnrichedActivities()) {
    if (!isActiveActivity(activity)) continue;
    if (!predicate(activity)) continue;
    const session = nextUpcomingSession(activity.sessions ?? [], today);
    if (!session) continue;
    const day = resolveSessionOccurrenceDay(session, today);
    if (!day) continue;
    items.push(listingFromSession(activity, session, day));
  }

  items.sort(compareUpcomingItems);
  return dedupeSameTimeListings(items);
}

/** Occurrences of matching activities on one calendar day. */
export function getListingsOnDay(
  predicate: (activity: EnrichedActivity) => boolean,
  day: CalendarDay
): UpcomingEventItem[] {
  const items: UpcomingEventItem[] = [];
  for (const activity of getEnrichedActivities()) {
    if (!isActiveActivity(activity)) continue;
    if (!predicate(activity)) continue;
    for (const session of activity.sessions ?? []) {
      if (!sessionOccursOnCalendarDay(session, day)) continue;
      items.push(listingFromSession(activity, session, day));
    }
  }
  items.sort(compareUpcomingItems);
  return items;
}
