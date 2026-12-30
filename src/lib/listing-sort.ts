import {
  resolveSessionOccurrenceDay,
  sessionStartTimeMinutes,
  todayCalendarDay,
  type CalendarDay,
} from "@/lib/session-display";
import type { EnrichedActivity, Session } from "@/types";

function calendarDayToSortKey(day: CalendarDay): number {
  return day.year * 10000 + (day.month + 1) * 100 + day.day;
}

function asFiniteNumber(value: unknown): number | null {
  return typeof value === "number" && Number.isFinite(value) ? value : null;
}

function compareNullableAsc(a: number | null, b: number | null): number {
  if (a === null && b === null) return 0;
  if (a === null) return 1;
  if (b === null) return -1;
  return a - b;
}

function compareActivityNames(a: EnrichedActivity, b: EnrichedActivity): number {
  return (a["Activity Name"] ?? "").localeCompare(b["Activity Name"] ?? "", "en", {
    sensitivity: "base",
    numeric: true,
  });
}

/** Youngest minimum age, falling back to session overrides. */
export function activitySortAgeMin(activity: EnrichedActivity): number | null {
  const listed = asFiniteNumber(activity["Age Minimum"]);
  if (listed !== null) return listed;
  let min: number | null = null;
  for (const session of activity.sessions ?? []) {
    const sessionMin = asFiniteNumber(session["Minimum Age Override"]);
    if (sessionMin !== null) {
      min = min === null ? sessionMin : Math.min(min, sessionMin);
    }
  }
  return min;
}

function sessionAgeMin(
  activity: EnrichedActivity,
  session: Session
): number | null {
  return (
    asFiniteNumber(session["Minimum Age Override"]) ??
    activitySortAgeMin(activity)
  );
}

/**
 * Next occurrence for an activity: soonest date, then earliest start that day,
 * then youngest age on that slot.
 */
export function activityDateTimeAgeKey(
  activity: EnrichedActivity,
  today: CalendarDay = todayCalendarDay()
): { dateKey: number | null; timeMinutes: number | null; ageMin: number | null } {
  let bestDate: CalendarDay | null = null;
  let bestTime: number | null = null;
  let bestAge: number | null = null;

  for (const session of activity.sessions ?? []) {
    const day = resolveSessionOccurrenceDay(session, today);
    if (!day) continue;
    const time = sessionStartTimeMinutes(session["Start Time"]);
    const age = sessionAgeMin(activity, session);
    if (!bestDate) {
      bestDate = day;
      bestTime = time;
      bestAge = age;
      continue;
    }
    const dateCmp =
      calendarDayToSortKey(day) - calendarDayToSortKey(bestDate);
    if (dateCmp < 0) {
      bestDate = day;
      bestTime = time;
      bestAge = age;
      continue;
    }
    if (dateCmp > 0) continue;
    const timeCmp = compareNullableAsc(time, bestTime);
    if (timeCmp < 0) {
      bestTime = time;
      bestAge = age;
      continue;
    }
    if (timeCmp > 0) continue;
    if (compareNullableAsc(age, bestAge) < 0) bestAge = age;
  }

  return {
    dateKey: bestDate ? calendarDayToSortKey(bestDate) : null,
    timeMinutes: bestTime,
    ageMin: bestAge ?? activitySortAgeMin(activity),
  };
}

/** Date, then time, then age from youngest to oldest. Undated listings last. */
export function compareActivitiesByDateTimeAge(
  a: EnrichedActivity,
  b: EnrichedActivity,
  today: CalendarDay = todayCalendarDay()
): number {
  const left = activityDateTimeAgeKey(a, today);
  const right = activityDateTimeAgeKey(b, today);
  const dateCmp = compareNullableAsc(left.dateKey, right.dateKey);
  if (dateCmp !== 0) return dateCmp;
  const timeCmp = compareNullableAsc(left.timeMinutes, right.timeMinutes);
  if (timeCmp !== 0) return timeCmp;
  const ageCmp = compareNullableAsc(left.ageMin, right.ageMin);
  if (ageCmp !== 0) return ageCmp;
  return compareActivityNames(a, b);
}

export function sortActivitiesByDateTimeAge(
  activities: readonly EnrichedActivity[],
  today: CalendarDay = todayCalendarDay()
): EnrichedActivity[] {
  return [...activities].sort((a, b) =>
    compareActivitiesByDateTimeAge(a, b, today)
  );
}

