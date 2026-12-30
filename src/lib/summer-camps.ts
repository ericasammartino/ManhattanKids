import type { EnrichedActivity } from "@/types";

/** True when an active activity belongs on the Summer Camps page. */
export function isSummerCampActivity(activity: EnrichedActivity): boolean {
  const status = (activity.Status ?? "").toString().trim().toLowerCase();
  if (status && status !== "active") return false;
  const type = (activity["Activity Type"] ?? "").trim().toLowerCase();
  if (type !== "summer camp" && type !== "summer camps") return false;

  // Exclude winter MLK Day camps accidentally tagged as Summer Camp.
  const name = (activity["Activity Name"] ?? "").toLowerCase();
  if (/\bmartin\s+luther\s+king\b|\bmlk\b/.test(name)) return false;
  return true;
}
