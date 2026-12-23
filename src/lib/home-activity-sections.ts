import {
  getEnrichedActivities,
  isAfterschoolSearchActivity,
} from "@/lib/data";
import { sortActivities } from "@/lib/activity-filters";
import { omitPastDatedEvents } from "@/lib/upcoming-events";
import type { EnrichedActivity } from "@/types";

const HOLIDAY_NAME_RE =
  /\b(holiday|hanukkah|chanukah|christmas|xmas|new\s*year'?s?|nye|gingerbread|dreidel|santa|kwanzaa|thanksgiving|winter\s+break|school'?s?\s+out)\b/i;

function isActive(activity: EnrichedActivity): boolean {
  const status = (activity.Status ?? "").toString().trim().toLowerCase();
  return !status || status === "active";
}

function textBlob(activity: EnrichedActivity): string {
  return [
    activity["Activity Name"],
    activity["Activity Type"],
    activity["Seasonal Tags"],
    activity.Notes,
    activity.Description,
  ]
    .map((v) => (v ?? "").toString())
    .join(" ");
}

function holidayMatchBlob(activity: EnrichedActivity): string {
  return [
    activity["Activity Name"],
    activity["Activity Type"],
    activity["Seasonal Tags"],
    activity.Description,
  ]
    .map((v) => (v ?? "").toString())
    .join(" ");
}

/** Active afterschool programs for the home Afterschool strip. */
export function getHomeAfterschoolActivities(): EnrichedActivity[] {
  return sortActivities(
    getEnrichedActivities().filter(
      (activity) => isActive(activity) && isAfterschoolSearchActivity(activity)
    ),
    "name-asc"
  );
}

/** True when Activity Type is a School Break Camp (not Summer Camp). */
export function isHolidayCamp(activity: EnrichedActivity): boolean {
  const type = (activity["Activity Type"] ?? "").trim().toLowerCase();
  if (
    type === "school break camp" ||
    type === "school break camps" ||
    type === "holiday camp" ||
    type === "holiday camps"
  ) {
    return true;
  }
  if (type === "summer camp") return false;
  return /\b(holiday|school\s+break)\s+camps?\b/i.test(textBlob(activity));
}

/**
 * Seasonal holiday workshops/events/performances for the home Holiday
 * Happenings strip. Excludes Holiday Camp (own strip) and Summer Camp.
 */
export function isHolidayHappening(activity: EnrichedActivity): boolean {
  if (isHolidayCamp(activity)) return false;
  const type = (activity["Activity Type"] ?? "").trim().toLowerCase();
  if (type === "summer camp") return false;

  if (HOLIDAY_NAME_RE.test(holidayMatchBlob(activity))) return true;

  const seasonal = (activity["Seasonal Tags"] ?? "").toString().trim();
  if (seasonal) return true;

  return false;
}

const OPEN_ON_CHRISTMAS_RE =
  /\b(open\s+on\s+christmas|christmas\s+day\s+hours|open\s+christmas)\b/i;

/** Christmas Day for the current or upcoming year. */
export function christmasCalendarDay(now = new Date()): {
  year: number;
  month: number;
  day: number;
} {
  const year = now.getFullYear();
  const christmasThisYear = new Date(year, 11, 25);
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const useYear =
    today.getTime() > christmasThisYear.getTime() ? year + 1 : year;
  return { year: useYear, month: 11, day: 25 };
}

/** Activities marked as open on Christmas, for the later-populated list. */
export function isOpenOnChristmas(activity: EnrichedActivity): boolean {
  return OPEN_ON_CHRISTMAS_RE.test(textBlob(activity));
}

/** Active holiday camp listings for the home Holiday Camps strip. */
export function getHomeHolidayCamps(): EnrichedActivity[] {
  return sortActivities(
    getEnrichedActivities().filter(
      (activity) => isActive(activity) && isHolidayCamp(activity)
    ),
    "name-asc"
  );
}

/** Active holiday listings for the home Holiday Happenings strip. */
export function getHomeHolidayHappenings(): EnrichedActivity[] {
  return sortActivities(
    omitPastDatedEvents(
      getEnrichedActivities().filter(
        (activity) => isActive(activity) && isHolidayHappening(activity)
      )
    ),
    "name-asc"
  );
}
