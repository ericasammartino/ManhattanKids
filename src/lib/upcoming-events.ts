import { getEnrichedActivities } from "@/lib/data";
import {
  earliestUpcomingSessionSortKey,
  nextUpcomingSessionDateLabel,
  todayCalendarDay,
} from "@/lib/session-display";
import { resolveWhenPreset } from "@/lib/when-presets";
import type { EnrichedActivity } from "@/types";

/**
 * Activity Types shown in Upcoming Events / Activities on the home page.
 * Includes Holiday Camp but not Summer Camp (seasonal split stays elsewhere).
 */
const UPCOMING_ACTIVITY_TYPES = new Set([
  "drop-in class",
  "event",
  "events",
  "exhibit",
  "holiday camp",
  "movie screening",
  "open play",
  "performance",
  "tour",
  "workshop",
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
  { id: "workshops", label: "Workshops" },
  { id: "performances", label: "Performances" },
  { id: "exhibits-play", label: "Exhibits & play" },
] as const;

export type UpcomingEventsTypeId =
  (typeof UPCOMING_EVENTS_TYPE_OPTIONS)[number]["id"];

/** One day in the home Upcoming Events 7-day strip. */
export type UpcomingEventDayChip = {
  sortKey: number;
  iso: string;
  weekday: string;
  day: number;
  eventCount: number;
};

/** True when Activity Type belongs in the home Upcoming section. */
export function isUpcomingActivityType(
  activityType: string | null | undefined
): boolean {
  const lower = (activityType ?? "").trim().toLowerCase();
  if (!lower) return false;
  if (UPCOMING_ACTIVITY_TYPES.has(lower)) return true;
  // Spreadsheet variants: "Open Play / Playspace", "Family Workshop", etc.
  if (lower.includes("open play") || lower.includes("playspace")) return true;
  if (lower.includes("movie screening")) return true;
  if (lower.includes("drop-in")) return true;
  if (lower.includes("holiday camp")) return true;
  // Require "event" as its own token (avoid matching unrelated labels).
  if (/(^|[\s/&-])events?($|[\s/&-])/.test(lower)) return true;
  return false;
}

export type UpcomingEventItem = {
  activity: EnrichedActivity;
  sortKey: number;
  dateLabel: string;
};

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
  const lower = (activityType ?? "").trim().toLowerCase();
  if (!lower) return null;
  if (lower.includes("workshop")) return "workshops";
  if (lower.includes("performance")) return "performances";
  if (
    lower.includes("exhibit") ||
    lower.includes("open play") ||
    lower.includes("playspace") ||
    lower.includes("tour")
  ) {
    return "exhibits-play";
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
  for (let offset = 0; offset < dayCount; offset += 1) {
    const date = new Date(
      now.getFullYear(),
      now.getMonth(),
      now.getDate() + offset
    );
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

/**
 * Active upcoming listings (events, workshops, open play, holiday camps, …)
 * with a resolvable upcoming session date, sorted chronologically (soonest first).
 */
export function getUpcomingEvents(now = new Date()): UpcomingEventItem[] {
  const today = todayCalendarDay(now);
  const items: UpcomingEventItem[] = [];

  for (const activity of getEnrichedActivities()) {
    const status = (activity.Status ?? "").toString().trim().toLowerCase();
    if (status && status !== "active") continue;
    if (!isUpcomingActivityType(activity["Activity Type"])) continue;

    const sessions = activity.sessions ?? [];
    const sortKey = earliestUpcomingSessionSortKey(sessions, today);
    if (sortKey === null) continue;
    const dateLabel = nextUpcomingSessionDateLabel(sessions, today);
    if (!dateLabel) continue;

    items.push({ activity, sortKey, dateLabel });
  }

  items.sort((a, b) => {
    if (a.sortKey !== b.sortKey) return a.sortKey - b.sortKey;
    return (a.activity["Activity Name"] ?? "").localeCompare(
      b.activity["Activity Name"] ?? "",
      "en",
      { sensitivity: "base", numeric: true }
    );
  });

  return items;
}
