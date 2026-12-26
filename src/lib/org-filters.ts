import type { FilterState } from "@/lib/data";
import { activityTypeMatchesFilter, normalizeSearchText } from "@/lib/data";
import { locationBandIdFromCrossStreets } from "@/lib/location-bands";
import {
  TIME_OF_DAY_OPTIONS,
  type PriceBucket,
} from "@/lib/filter-options";
import type { StartTimeBucket } from "@/lib/activity-filters";
import { resolveWhenPreset } from "@/lib/when-presets";
import {
  buildWeeklyHoursRows,
  type OrganizationProfile,
} from "@/lib/organization-profiles";
import { DAYS_OF_WEEK, normalizePrimaryCategory } from "@/lib/taxonomy";

function orgMatchesSearch(org: OrganizationProfile, query: string): boolean {
  const q = normalizeSearchText(query);
  if (!q) return true;
  const hay = normalizeSearchText(
    [
      org.name,
      org.description,
      org.venueType,
      org.organizationType,
      org.neighborhood,
      org.address,
      org.crossStreets,
      ...org.categories,
      ...org.subcategories,
      ...org.activityTypes,
      ...org.amenities,
      ...org.kidFriendlyFeatures,
      ...org.seasonalTags,
    ]
      .filter(Boolean)
      .join(" ")
  );
  if (hay.includes(q)) return true;
  const tokens = q.split(/\s+/).filter(Boolean);
  return tokens.every((t) => hay.includes(t));
}

function orgMatchesAge(org: OrganizationProfile, age: number): boolean {
  const min = org.minimumAge;
  const max = org.maximumAge;
  if (min === null && max === null) return true;
  if (min !== null && age < min) return false;
  if (max !== null && age > max) return false;
  return true;
}

function parseTimeToken(
  token: string,
  fallbackMeridiem?: string
): number | null {
  const lower = token.trim().toLowerCase();
  if (!lower) return null;
  if (lower === "dawn") return 6 * 60;
  if (lower === "noon") return 12 * 60;
  if (lower === "dusk" || lower === "sunset") return 19 * 60;
  if (lower === "midnight") return 24 * 60;
  const match = lower.match(/^(\d{1,2})(?::(\d{2}))?\s*([ap]m)?$/);
  if (!match) return null;
  let hoursN = Number(match[1]);
  const minutesN = match[2] ? Number(match[2]) : 0;
  const meridiem = (match[3] || fallbackMeridiem)?.toLowerCase();
  if (meridiem === "pm" && hoursN < 12) hoursN += 12;
  if (meridiem === "am" && hoursN === 12) hoursN = 0;
  return hoursN * 60 + minutesN;
}

const TIME_TOKEN_RE =
  /(?:dawn|noon|dusk|sunset|midnight|\d{1,2}(?::\d{2})?\s*(?:[ap]m)?)/i;

function parseHourRange(
  hours: string | null | undefined
): { open: number; close: number } | null {
  if (!hours) return null;
  const rangeRe = new RegExp(
    `(${TIME_TOKEN_RE.source})\\s*(?:[-–—]|\\bto\\b)\\s*(${TIME_TOKEN_RE.source})`,
    "i"
  );
  const m = hours.match(rangeRe);
  if (!m) return null;
  const startMer = m[1].match(/[ap]m/i)?.[0];
  const endMer = m[2].match(/[ap]m/i)?.[0];
  const open = parseTimeToken(m[1], endMer);
  const closeRaw = parseTimeToken(m[2], startMer);
  if (open === null || closeRaw === null) return null;
  const close = closeRaw <= open ? 24 * 60 : closeRaw;
  return { open, close };
}

function orgMatchesStartTimes(
  org: OrganizationProfile,
  startTimes: StartTimeBucket[],
  effectiveDays: string[]
): boolean {
  if (!org.hoursOfOperation) return false;
  const rows = buildWeeklyHoursRows(org).filter((row) => {
    if (row.isClosed) return false;
    if (effectiveDays.length > 0 && !effectiveDays.includes(row.day)) {
      return false;
    }
    return true;
  });
  const ranges = rows
    .map((row) => parseHourRange(row.label))
    .filter((r): r is { open: number; close: number } => r !== null);
  if (ranges.length === 0) return false;

  return startTimes.some((bucketId) => {
    const bucket = TIME_OF_DAY_OPTIONS.find((opt) => opt.id === bucketId);
    if (!bucket) return false;
    return ranges.some(
      (range) => range.open < bucket.endMin && range.close > bucket.startMin
    );
  });
}

export function orgIsOpenNow(
  org: OrganizationProfile,
  now = new Date()
): boolean {
  const jsDay = now.getDay();
  const dayName = DAYS_OF_WEEK[jsDay === 0 ? 6 : jsDay - 1];
  if (org.daysOpen.length > 0 && !org.daysOpen.includes(dayName)) {
    return false;
  }
  const range = parseHourRange(org.hoursOfOperation);
  if (!range) {
    return org.daysOpen.includes(dayName);
  }
  const mins = now.getHours() * 60 + now.getMinutes();
  return mins >= range.open && mins < range.close;
}

function orgMatchesPrice(
  org: OrganizationProfile,
  bucket: PriceBucket
): boolean {
  const admission = (org.admission ?? "").toLowerCase();
  const isFree =
    admission.includes("free") || org.costStructure?.toLowerCase() === "free";
  if (bucket === "free") return Boolean(isFree);
  const nums = [...admission.matchAll(/\$\s*(\d+(?:\.\d+)?)/g)].map((m) =>
    Number(m[1])
  );
  if (nums.length === 0) return false;
  const min = Math.min(...nums);
  if (bucket === "under-25") return min > 0 && min < 25;
  if (bucket === "25-75") return min >= 25 && min <= 75;
  if (bucket === "75-150") return min > 75 && min <= 150;
  if (bucket === "150-plus") return min > 150;
  return false;
}

/** Filter organization profiles for Places / Everything discovery. */
export function filterOrganizations(
  orgs: OrganizationProfile[],
  filters: Partial<FilterState>
): OrganizationProfile[] {
  if (filters.lookingFor === "activities") return [];

  return orgs.filter((org) => {
    if (filters.search && !orgMatchesSearch(org, filters.search)) return false;

    const categories =
      filters.categories && filters.categories.length > 0
        ? filters.categories
        : filters.category && filters.category !== "all"
          ? [filters.category]
          : [];
    if (categories.length > 0) {
      const selected = categories.map(
        (c) => normalizePrimaryCategory(c) ?? c
      );
      const orgCategories = org.categories.map(
        (c) => normalizePrimaryCategory(c) ?? c
      );
      const matches = selected.some((c) => {
        if (orgCategories.includes(c)) return true;
        if (c === "Arts & Crafts" || c === "Arts & Creativity") {
          return orgCategories.some(
            (item) => item === "Arts & Crafts" || item === "Arts & Creativity"
          );
        }
        return false;
      });
      if (!matches) return false;
    }

    const subcategories =
      filters.subcategories && filters.subcategories.length > 0
        ? filters.subcategories
        : filters.subcategory && filters.subcategory !== "all"
          ? [filters.subcategory]
          : [];
    if (subcategories.length > 0) {
      if (!subcategories.some((s) => org.subcategories.includes(s))) {
        return false;
      }
    }

    if (filters.neighborhood && filters.neighborhood !== "all") {
      if (org.neighborhood !== filters.neighborhood) return false;
    }

    const locationBands =
      filters.locationBands && filters.locationBands.length > 0
        ? filters.locationBands
        : filters.locationBand && filters.locationBand !== "all"
          ? [filters.locationBand]
          : [];
    if (locationBands.length > 0) {
      const band = locationBandIdFromCrossStreets(org.crossStreets);
      if (!band || !locationBands.includes(band)) return false;
    }

    const ages =
      filters.ages && filters.ages.length > 0
        ? filters.ages
        : filters.age !== null && filters.age !== undefined
          ? [filters.age]
          : [];
    if (ages.length > 0) {
      if (!ages.some((a) => orgMatchesAge(org, a))) return false;
    }

    const activityTypes =
      filters.activityTypes && filters.activityTypes.length > 0
        ? filters.activityTypes
        : filters.activityType && filters.activityType !== "all"
          ? [filters.activityType]
          : [];
    if (activityTypes.length > 0) {
      if (
        !activityTypes.some((filterType) =>
          org.activityTypes.some((orgType) =>
            activityTypeMatchesFilter(orgType, filterType)
          )
        )
      ) {
        return false;
      }
    }

    const days =
      filters.days && filters.days.length > 0
        ? filters.days
        : filters.day && filters.day !== "all"
          ? [filters.day]
          : [];
    const when = resolveWhenPreset(filters.whenPreset);
    const effectiveDays = days.length > 0 ? days : when.days;
    if (effectiveDays.length > 0 && org.daysOpen.length > 0) {
      if (!effectiveDays.some((d) => org.daysOpen.includes(d))) return false;
    }

    const startTimes =
      filters.startTimes && filters.startTimes.length > 0
        ? filters.startTimes
        : filters.startTime && filters.startTime !== "all"
          ? [filters.startTime]
          : [];
    if (startTimes.length > 0) {
      if (!orgMatchesStartTimes(org, startTimes, effectiveDays)) return false;
    }

    if (filters.prices && filters.prices.length > 0) {
      if (!filters.prices.some((p) => orgMatchesPrice(org, p))) return false;
    }

    if (filters.freeAdmission) {
      if (!orgMatchesPrice(org, "free")) return false;
    }

    if (filters.settings && filters.settings.length > 0) {
      const setting = (org.setting ?? "").toLowerCase();
      if (
        !setting ||
        !filters.settings.some(
          (s) =>
            s.toLowerCase() === setting ||
            setting === "both" ||
            (s.toLowerCase() === "indoor" && setting.includes("indoor")) ||
            (s.toLowerCase() === "outdoor" && setting.includes("outdoor"))
        )
      ) {
        return false;
      }
    }

    if (filters.venueTypes && filters.venueTypes.length > 0) {
      const venue = org.venueType ?? "";
      if (
        !filters.venueTypes.some((v) =>
          venue.toLowerCase().includes(v.toLowerCase())
        )
      ) {
        return false;
      }
    }

    if (filters.accessibility && filters.accessibility.length > 0) {
      if (
        !filters.accessibility.some((a) =>
          org.amenities.some((x) => x.toLowerCase() === a.toLowerCase())
        )
      ) {
        return false;
      }
    }
    if (filters.amenities && filters.amenities.length > 0) {
      if (
        !filters.amenities.some((a) =>
          org.amenities.some((x) => x.toLowerCase() === a.toLowerCase())
        )
      ) {
        return false;
      }
    }
    if (filters.kidFeatures && filters.kidFeatures.length > 0) {
      if (
        !filters.kidFeatures.some((a) =>
          org.kidFriendlyFeatures.some(
            (x) => x.toLowerCase() === a.toLowerCase()
          )
        )
      ) {
        return false;
      }
    }

    if (filters.seasons && filters.seasons.length > 0) {
      if (
        !filters.seasons.some((s) =>
          org.seasonalTags.some((t) => t.toLowerCase() === s.toLowerCase())
        )
      ) {
        return false;
      }
    }
    if (filters.schoolBreaks && filters.schoolBreaks.length > 0) {
      if (
        !filters.schoolBreaks.some((s) =>
          org.seasonalTags.some(
            (t) =>
              t.toLowerCase() === s.toLowerCase() ||
              (s === "Summer Break" &&
                (t.toLowerCase() === "summer camp" ||
                  t.toLowerCase() === "summer" ||
                  t.toLowerCase() === "school break"))
          )
        )
      ) {
        return false;
      }
    }

    if (filters.registrations && filters.registrations.length > 0) {
      const reg = org.reservationRequired ?? "";
      if (!filters.registrations.includes(reg)) return false;
    }

    if (filters.openNow && !orgIsOpenNow(org)) return false;

    return true;
  });
}
