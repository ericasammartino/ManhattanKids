import {
  getEnrichedActivities,
  isAfterschoolProgram,
} from "@/lib/data";
import { sortActivities } from "@/lib/activity-filters";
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

/** Active afterschool programs for the home Afterschool strip. */
export function getHomeAfterschoolActivities(): EnrichedActivity[] {
  return sortActivities(
    getEnrichedActivities().filter(
      (activity) => isActive(activity) && isAfterschoolProgram(activity)
    ),
    "name-asc"
  );
}

/**
 * Holiday camps + seasonal holiday workshops/events/performances for the
 * home Holiday Happenings strip (excludes bare Summer Camp).
 */
export function isHolidayHappening(activity: EnrichedActivity): boolean {
  const type = (activity["Activity Type"] ?? "").trim().toLowerCase();
  if (type === "holiday camp") return true;
  if (type === "summer camp") return false;

  const blob = textBlob(activity);
  if (/\bholiday\s+camp\b/i.test(blob)) return true;
  if (HOLIDAY_NAME_RE.test(blob)) return true;

  const seasonal = (activity["Seasonal Tags"] ?? "")
    .toString()
    .toLowerCase();
  if (
    seasonal.includes("holiday") ||
    seasonal.includes("thanksgiving") ||
    seasonal.includes("halloween") ||
    seasonal.includes("winter")
  ) {
    return true;
  }

  return false;
}

/** Active holiday listings for the home Holiday Happenings strip. */
export function getHomeHolidayHappenings(): EnrichedActivity[] {
  return sortActivities(
    getEnrichedActivities().filter(
      (activity) => isActive(activity) && isHolidayHappening(activity)
    ),
    "name-asc"
  );
}
