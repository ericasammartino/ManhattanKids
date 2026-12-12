import { getEnrichedActivities } from "@/lib/data";
import {
  earliestUpcomingSessionSortKey,
  nextUpcomingSessionDateLabel,
  todayCalendarDay,
} from "@/lib/session-display";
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
