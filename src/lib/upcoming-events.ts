import { getEnrichedActivities } from "@/lib/data";
import {
  earliestUpcomingSessionSortKey,
  nextUpcomingSessionDateLabel,
  todayCalendarDay,
} from "@/lib/session-display";
import type { EnrichedActivity } from "@/types";

/** True for Activity Type "Event" (and spreadsheet variants containing event). */
function isEventActivityType(
  activityType: string | null | undefined
): boolean {
  const lower = (activityType ?? "").trim().toLowerCase();
  // Avoid matching non-event types; require "event" as its own type token.
  return (
    lower === "event" ||
    lower === "events" ||
    /(^|[\s/&-])events?($|[\s/&-])/.test(lower)
  );
}

export type UpcomingEventItem = {
  activity: EnrichedActivity;
  sortKey: number;
  dateLabel: string;
};

/**
 * Active Event listings with a resolvable upcoming session date,
 * sorted chronologically (soonest first).
 */
export function getUpcomingEvents(now = new Date()): UpcomingEventItem[] {
  const today = todayCalendarDay(now);
  const items: UpcomingEventItem[] = [];

  for (const activity of getEnrichedActivities()) {
    const status = (activity.Status ?? "").toString().trim().toLowerCase();
    if (status && status !== "active") continue;
    if (!isEventActivityType(activity["Activity Type"])) continue;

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
