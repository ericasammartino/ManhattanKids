import { parseStartTimeMinutes } from "@/lib/activity-filters";
import { normalizeSearchText } from "@/lib/data";
import { locationBandIdFromCrossStreets } from "@/lib/location-bands";
import type { EnrichedActivity, Session } from "@/types";

export const SUMMER_CAMP_WEEKS = [
  { id: "2027-06-14", label: "Jun 14–18", start: 614, end: 618 },
  { id: "2027-06-21", label: "Jun 21–25", start: 621, end: 625 },
  { id: "2027-06-28", label: "Jun 28–Jul 2", start: 628, end: 702 },
  { id: "2027-07-05", label: "Jul 5–9", start: 705, end: 709 },
  { id: "2027-07-12", label: "Jul 12–16", start: 712, end: 716 },
  { id: "2027-07-19", label: "Jul 19–23", start: 719, end: 723 },
  { id: "2027-07-26", label: "Jul 26–30", start: 726, end: 730 },
  { id: "2027-08-02", label: "Aug 2–6", start: 802, end: 806 },
  { id: "2027-08-09", label: "Aug 9–13", start: 809, end: 813 },
  { id: "2027-08-16", label: "Aug 16–20", start: 816, end: 820 },
  { id: "2027-08-23", label: "Aug 23–27", start: 823, end: 827 },
  { id: "2027-08-30", label: "Aug 30–Sep 3", start: 830, end: 903 },
] as const;

export type SummerCampWeekId = (typeof SUMMER_CAMP_WEEKS)[number]["id"];

export const SUMMER_CAMP_HOURS_OPTIONS = [
  { id: "half-day", label: "Half day" },
  { id: "full-day", label: "Full day" },
  { id: "extended-care", label: "Extended care available" },
] as const;

export type SummerCampHoursId =
  (typeof SUMMER_CAMP_HOURS_OPTIONS)[number]["id"];

export const SUMMER_CAMP_TYPE_OPTIONS = [
  { id: "sports", label: "Sports" },
  { id: "arts", label: "Arts" },
  { id: "stem", label: "STEM" },
  { id: "theater-music", label: "Theater & music" },
  { id: "nature-outdoors", label: "Nature & outdoors" },
  { id: "traditional-day-camp", label: "Traditional day camp" },
  { id: "academic", label: "Academic" },
  { id: "swim", label: "Swim" },
] as const;

export type SummerCampTypeId = (typeof SUMMER_CAMP_TYPE_OPTIONS)[number]["id"];

export const SUMMER_CAMP_PRICE_OPTIONS = [
  { id: "under-500", label: "Under $500" },
  { id: "500-800", label: "$500–$800" },
  { id: "800-1200", label: "$800–$1,200" },
  { id: "1200-plus", label: "$1,200+" },
] as const;

export type SummerCampPriceId =
  (typeof SUMMER_CAMP_PRICE_OPTIONS)[number]["id"];

export interface SummerCampFilters {
  search: string;
  ages: number[];
  weeks: SummerCampWeekId[];
  hours: SummerCampHoursId[];
  types: SummerCampTypeId[];
  locationBands: string[];
  weeklyPrices: SummerCampPriceId[];
}

const MONTH_NUM: Record<string, number> = {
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

const MONTH_PATTERN =
  "jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|jun(?:e)?|jul(?:y)?|aug(?:ust)?|sep(?:t(?:ember)?)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?";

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

function mdCode(month: number, day: number): number {
  return month * 100 + day;
}

function daysBetweenMd(startMd: number, endMd: number): number {
  const sM = Math.floor(startMd / 100);
  const sD = startMd % 100;
  const eM = Math.floor(endMd / 100);
  const eD = endMd % 100;
  const start = Date.UTC(2027, sM - 1, sD);
  const end = Date.UTC(2027, eM - 1, eD);
  return Math.max(0, Math.round((end - start) / 86_400_000));
}

/**
 * Parse a summer date span from Price Notes (or Start/End Date) into MMDD
 * inclusive bounds, including Excel-mangled week strings like "Jul 5, 2009".
 */
export function parseCampDateRange(
  raw: string | null | undefined
): { start: number; end: number } | null {
  const text = (raw ?? "").trim();
  if (!text) return null;

  // Two explicit months: "Jun 28–Jul 2, 2027" or "August 16 – August 27, 2027"
  const twoMonthRe = new RegExp(
    `\\b(${MONTH_PATTERN})\\.?\\s+(\\d{1,2})\\s*[–—-]\\s*(${MONTH_PATTERN})\\.?\\s+(\\d{1,2})\\b`,
    "i"
  );
  const twoM = text.match(twoMonthRe);
  if (twoM) {
    const m1 = MONTH_NUM[twoM[1].toLowerCase()];
    const d1 = Number(twoM[2]);
    const m2 = MONTH_NUM[twoM[3].toLowerCase()];
    const d2 = Number(twoM[4]);
    if (m1 && m2 && d1 >= 1 && d1 <= 31 && d2 >= 1 && d2 <= 31) {
      return { start: mdCode(m1, d1), end: mdCode(m2, d2) };
    }
  }

  // Same-month range: "Jul 5–9, 2027" or "June 21–25, 2027"
  const sameMonthRe = new RegExp(
    `\\b(${MONTH_PATTERN})\\.?\\s+(\\d{1,2})\\s*[–—-]\\s*(\\d{1,2})\\b`,
    "i"
  );
  const sameM = text.match(sameMonthRe);
  if (sameM) {
    const m1 = MONTH_NUM[sameM[1].toLowerCase()];
    const d1 = Number(sameM[2]);
    const d2 = Number(sameM[3]);
    if (m1 && d1 >= 1 && d1 <= 31 && d2 >= d1 && d2 <= 31) {
      return { start: mdCode(m1, d1), end: mdCode(m1, d2) };
    }
  }

  // Excel-mangled single-week string like "Jul 5, 2009" (= Jul 5–9) or "Aug 23, 2027" (= Aug 23–27)
  const mangledRe = new RegExp(
    `^(${MONTH_PATTERN})\\.?\\s+(\\d{1,2}),\\s*20(\\d{2})$`,
    "i"
  );
  const mangled = text.match(mangledRe);
  if (mangled) {
    const m1 = MONTH_NUM[mangled[1].toLowerCase()];
    const d1 = Number(mangled[2]);
    const endDay = Number(mangled[3]);
    if (m1 && d1 >= 1 && d1 <= 31) {
      const d2 = endDay > d1 && endDay <= 31 ? endDay : Math.min(31, d1 + 4);
      return { start: mdCode(m1, d1), end: mdCode(m1, d2) };
    }
  }

  return null;
}

function sessionDateRanges(activity: EnrichedActivity): { start: number; end: number }[] {
  const ranges: { start: number; end: number }[] = [];
  for (const s of activity.sessions ?? []) {
    const parsed = parseCampDateRange(s["Price Notes"]);
    if (parsed) {
      ranges.push(parsed);
      continue;
    }
    const startRaw = (s["Start Date"] ?? "").trim();
    const endRaw = (s["End Date"] ?? "").trim();
    const isoRe = /^(\d{4})-(\d{2})-(\d{2})$/;
    const sm = startRaw.match(isoRe);
    const em = endRaw.match(isoRe);
    if (sm && em) {
      ranges.push({
        start: mdCode(Number(sm[2]), Number(sm[3])),
        end: mdCode(Number(em[2]), Number(em[3])),
      });
    }
  }
  return ranges;
}

function campMatchesWeeks(
  activity: EnrichedActivity,
  selectedWeekIds: SummerCampWeekId[]
): boolean {
  const ranges = sessionDateRanges(activity);
  if (ranges.length === 0) return false;
  return selectedWeekIds.some((weekId) => {
    const week = SUMMER_CAMP_WEEKS.find((w) => w.id === weekId);
    if (!week) return false;
    return ranges.some((r) => r.start <= week.end && r.end >= week.start);
  });
}

function sessionDurationMins(session: Session): number | null {
  const start = parseStartTimeMinutes(session["Start Time"]);
  const end = parseStartTimeMinutes(session["End Time"]);
  if (start === null || end === null || end <= start) return null;
  return end - start;
}

const EXTENDED_CARE_RE =
  /\b(extended\s*(day|care|hours|pm|am)|early\s*drop[\s-]*off|late\s*pick[\s-]*up|after\s*care|before\s*care|aftercare|care\s+to\s+[456]\s*pm)\b/i;

function campHoursBuckets(
  activity: EnrichedActivity,
  orgsWithExtendedCare: Set<string>
): Set<SummerCampHoursId> {
  const out = new Set<SummerCampHoursId>();
  const name = (activity["Activity Name"] ?? "").toLowerCase();
  const orgName = (
    activity.organization?.["Organization Name"] ?? ""
  ).toLowerCase();
  const textBlob = [
    activity["Activity Name"],
    activity.Description,
    activity.Notes,
    ...(activity.sessions ?? []).map(
      (s) =>
        `${s["Session Name"] ?? ""} ${s["Price Notes"] ?? ""} ${s.Notes ?? ""} ${s["Option Label"] ?? ""}`
    ),
  ].join(" ");

  if (
    EXTENDED_CARE_RE.test(textBlob) ||
    (orgName && orgsWithExtendedCare.has(orgName))
  ) {
    out.add("extended-care");
  }

  // Standalone "Extended PM" add-on should not count as a half-day camp.
  const isExtendedAddon = /\bextended\s*(pm|am|care|day)\b/i.test(name);

  if (!isExtendedAddon) {
    if (/\bhalf[\s-]*day\b|\bmini\s+camp\b|\bmorning\b|\bafternoon\b/.test(name)) {
      out.add("half-day");
    }
    if (/\bfull[\s-]*day\b/.test(name)) {
      out.add("full-day");
    }

    for (const s of activity.sessions ?? []) {
      const mins = sessionDurationMins(s);
      if (mins === null) continue;
      if (mins <= 270) out.add("half-day");
      if (mins >= 330) out.add("full-day");
    }
  }

  return out;
}

export function campTypeBuckets(activity: EnrichedActivity): Set<SummerCampTypeId> {
  const out = new Set<SummerCampTypeId>();
  const cat = (activity["Primary Category"] ?? "").toLowerCase();
  const sub = (activity.Subcategory ?? "").toLowerCase();
  const name = (activity["Activity Name"] ?? "").toLowerCase();
  const desc = (activity.Description ?? "").toLowerCase();
  const setting = (activity.Setting ?? "").toLowerCase();
  const org = (activity.organization?.["Organization Name"] ?? "").toLowerCase();
  const blob = `${name} ${desc} ${sub} ${cat}`;

  if (
    cat.includes("sports") ||
    /\b(soccer|baseball|softball|fencing|taekwondo|jiu[\s-]*jitsu|martial\s*arts|tennis|basketball|gymnastics|multi[\s-]*sport|sports)\b/.test(
      blob
    )
  ) {
    out.add("sports");
  }

  if (
    cat.includes("arts") ||
    /\b(painting|drawing|crafts?|visual\s*arts?|art\s+safari|cooking|baking|pottery|ceramics)\b/.test(
      blob
    )
  ) {
    out.add("arts");
  }

  if (
    cat.includes("stem") ||
    /\b(robotics?|engineering|coding|python|minecraft|circuits?|science|stem|steam)\b/.test(
      blob
    )
  ) {
    out.add("stem");
  }

  if (
    cat.includes("performing") ||
    /\b(theater|theatre|acting|drama|musical|broadway|dance|music|singing)\b/.test(
      blob
    )
  ) {
    out.add("theater-music");
  }

  if (
    setting === "outdoor" ||
    setting === "both" ||
    /\b(outdoor|outdoors|nature|central\s+park|riverside\s+park|park\s+play|garden)\b/.test(
      blob
    )
  ) {
    out.add("nature-outdoors");
  }

  if (
    cat.includes("play & exploration") ||
    /\b(day\s+camp|early\s+childhood\s+camp|kinder\s+camp|summer\s+rising|camp\s+kidville|multi[\s-]*sport|counselors\s+in\s+training)\b/.test(
      blob
    ) ||
    org.includes("kidville") ||
    org.includes("goddard riverside") ||
    org.includes("children’s aid") ||
    org.includes("children's aid") ||
    (org.includes("jcc") && name.includes("day camp"))
  ) {
    out.add("traditional-day-camp");
  }

  if (
    cat.includes("learning & enrichment") ||
    cat.includes("games & strategy") ||
    /\b(french|spanish|russian|language|immersion|literacy|reading|book\s+club|tutoring|academic|math|chess|early\s+learning)\b/.test(
      blob
    )
  ) {
    // Don't double-tag pure JCC Day Camp as academic unless it has academic cues
    if (!(org.includes("jcc") && name.includes("day camp"))) {
      out.add("academic");
    }
  }

  if (
    sub.includes("swim") ||
    /\b(swim|swimming|pool|aquatic)\b/.test(blob)
  ) {
    out.add("swim");
  }

  return out;
}

/** Estimate weekly cost in USD from activity/session pricing and duration. */
export function campWeeklyPrice(activity: EnrichedActivity): number | null {
  const sessions = activity.sessions ?? [];
  const name = activity["Activity Name"] ?? "";

  // Check explicit N-week wording in title: "3 Weeks", "6 weeks", "3-Week Pass"
  const titleWeeksMatch = name.match(/\b(\d+)\s*[–—-]?\s*weeks?\b/i);
  const titleWeeks = titleWeeksMatch ? Number(titleWeeksMatch[1]) : null;

  const weeklyAmounts: number[] = [];

  for (const s of sessions) {
    const freq = (s.Frequency ?? "").trim().toLowerCase();
    const amount = s["Price Amount"];
    if (freq === "free" || amount === 0) {
      weeklyAmounts.push(0);
      continue;
    }
    if (typeof amount !== "number" || !Number.isFinite(amount) || amount <= 0) {
      continue;
    }
    if (freq === "week") {
      weeklyAmounts.push(amount);
      continue;
    }
    if (titleWeeks && titleWeeks > 1) {
      weeklyAmounts.push(amount / titleWeeks);
      continue;
    }
    const range = parseCampDateRange(s["Price Notes"]);
    if (range) {
      const spanDays = daysBetweenMd(range.start, range.end);
      if (spanDays >= 10) {
        const weeks = Math.max(1, Math.round((spanDays + 2) / 7));
        weeklyAmounts.push(amount / weeks);
        continue;
      }
    }
    weeklyAmounts.push(amount);
  }

  if (weeklyAmounts.length > 0) {
    return Math.min(...weeklyAmounts);
  }

  const minRaw = activity["Price Minimum"];
  if (typeof minRaw === "number" && Number.isFinite(minRaw)) {
    if (titleWeeks && titleWeeks > 1) return minRaw / titleWeeks;
    return minRaw;
  }

  return null;
}

function campMatchesWeeklyPrice(
  activity: EnrichedActivity,
  bucket: SummerCampPriceId
): boolean {
  const weekly = campWeeklyPrice(activity);
  if (weekly === null) return false;
  if (bucket === "under-500") return weekly < 500;
  if (bucket === "500-800") return weekly >= 500 && weekly <= 800;
  if (bucket === "800-1200") return weekly > 800 && weekly <= 1200;
  if (bucket === "1200-plus") return weekly > 1200;
  return false;
}

function campMatchesAge(activity: EnrichedActivity, age: number): boolean {
  const min = activity["Age Minimum"];
  const max = activity["Age Maximum"];
  if (min == null && max == null) return true;
  if (min != null && age < min) return false;
  if (max != null && age > max) return false;
  return true;
}

function campMatchesSearch(activity: EnrichedActivity, query: string): boolean {
  const q = normalizeSearchText(query);
  if (!q) return true;
  const hay = normalizeSearchText(
    [
      activity["Activity Name"],
      activity.Description,
      activity["Primary Category"],
      activity.Subcategory,
      activity.Notes,
      activity.organization?.["Organization Name"],
      activity.location?.["Location Name"],
      activity.location?.["Cross Streets"],
      activity.location?.["Street Address"],
      ...(activity.sessions ?? []).map((s) => s["Price Notes"]),
      ...(activity.sessions ?? []).map((s) => s["Option Label"]),
    ]
      .filter(Boolean)
      .join(" ")
  );
  if (hay.includes(q)) return true;
  const tokens = q.split(/\s+/).filter(Boolean);
  return tokens.every((t) => hay.includes(t));
}

export function filterSummerCamps(
  activities: EnrichedActivity[],
  filters: SummerCampFilters
): EnrichedActivity[] {
  // Detect orgs that list a dedicated "Extended PM" / extended-care add-on
  const orgsWithExtendedCare = new Set<string>();
  for (const a of activities) {
    const org = (a.organization?.["Organization Name"] ?? "").toLowerCase();
    if (!org) continue;
    if (/\bextended\s*(pm|am|care|day)\b/i.test(a["Activity Name"] ?? "")) {
      orgsWithExtendedCare.add(org);
    }
  }

  return activities.filter((activity) => {
    if (filters.search.trim() && !campMatchesSearch(activity, filters.search)) {
      return false;
    }

    if (filters.ages.length > 0) {
      if (!filters.ages.some((age) => campMatchesAge(activity, age))) {
        return false;
      }
    }

    if (filters.weeks.length > 0) {
      if (!campMatchesWeeks(activity, filters.weeks)) {
        return false;
      }
    }

    if (filters.hours.length > 0) {
      const buckets = campHoursBuckets(activity, orgsWithExtendedCare);
      if (!filters.hours.some((h) => buckets.has(h))) {
        return false;
      }
    }

    if (filters.types.length > 0) {
      const buckets = campTypeBuckets(activity);
      if (!filters.types.some((t) => buckets.has(t))) {
        return false;
      }
    }

    if (filters.locationBands.length > 0) {
      const band = locationBandIdFromCrossStreets(
        activity.location?.["Cross Streets"] ||
          activity.location?.["Street Address"]
      );
      if (!band || !filters.locationBands.includes(band)) {
        return false;
      }
    }

    if (filters.weeklyPrices.length > 0) {
      if (
        !filters.weeklyPrices.some((p) => campMatchesWeeklyPrice(activity, p))
      ) {
        return false;
      }
    }

    return true;
  });
}
