import rawProfiles from "@/data/organization-profiles.json";
import { sortActivities } from "@/lib/activity-filters";
import {
  getEnrichedActivities,
  isAfterschoolProgram,
  normalizeSearchText,
} from "@/lib/data";
import { normalizeRegistrationLabel } from "@/lib/registration";
import { DAYS_OF_WEEK, formatDayRange } from "@/lib/taxonomy";
import { omitPastDatedEvents } from "@/lib/upcoming-events";
import { safeExternalUrl, safeImageUrl } from "@/lib/url";
import type { EnrichedActivity } from "@/types";

export interface OrganizationProfile {
  slug: string;
  organizationId: string;
  name: string;
  organizationType: string | null;
  venueType: string | null;
  description: string;
  categories: string[];
  subcategories: string[];
  activityTypes: string[];
  locationId: string | null;
  locationName: string | null;
  address: string | null;
  crossStreets: string | null;
  neighborhood: string | null;
  borough: string | null;
  zipCode: string | null;
  latitude: number | null;
  longitude: number | null;
  setting: string | null;
  locationNotes: string | null;
  hoursOfOperation: string | null;
  hoursNotes: string | null;
  daysOpen: string[];
  hoursUrl: string | null;
  admission: string | null;
  admissionNotes: string | null;
  costStructure: string | null;
  minimumAge: number | null;
  maximumAge: number | null;
  reservationRequired: string | null;
  amenities: string[];
  kidFriendlyFeatures: string[];
  seasonalTags: string[];
  website: string | null;
  contactEmail: string | null;
  phone: string | null;
  instagramUrl: string | null;
  facebookUrl: string | null;
  featuredImage: string | null;
  featuredImageAlt: string | null;
  logoUrl: string | null;
  logoAlt: string | null;
  logoCaption: string | null;
  status: string | null;
  sourceUrls: string[];
  lastVerified: string | null;
  notes: string | null;
}

const PROFILES: OrganizationProfile[] = (
  rawProfiles as OrganizationProfile[]
).map((profile) => ({
  ...profile,
  featuredImage: safeImageUrl(profile.featuredImage),
  logoUrl: safeImageUrl(profile.logoUrl),
  website: safeExternalUrl(profile.website),
  hoursUrl: safeExternalUrl(profile.hoursUrl),
  instagramUrl: safeExternalUrl(profile.instagramUrl),
  facebookUrl: safeExternalUrl(profile.facebookUrl),
  sourceUrls: profile.sourceUrls
    .map((url) => safeExternalUrl(url))
    .filter((url): url is string => Boolean(url)),
}));

export function getOrganizationProfiles(): OrganizationProfile[] {
  return PROFILES;
}

const VISIT_VENUE_TYPES = new Set([
  "playground",
  "park",
  "museum",
  "library",
  "indoor play center",
  "garden / nature center",
  "historic / landmark site",
  "cultural center",
  "restaurant / café",
  "restaurant / cafe",
  "toy / game store",
  "bookstore",
  "movie theater",
  "recreation center",
  "pool / aquatic center",
  "performance venue",
  "theater",
  "community center",
]);

const VISIT_ACTIVITY_TYPES = new Set([
  "drop-in class",
  "drop in class",
  "drop-in",
  "event",
  "events",
  "exhibit",
  "facility rental",
  "movie screening",
  "ongoing attraction",
  "open play",
  "performance",
  "tour",
  "workshop",
]);

const ADVANCE_CLASS_ACTIVITY_TYPES = new Set([
  "weekly class",
  "class",
  "classes",
  "private lesson",
  "private lessons",
  "preschool program",
  "afterschool program",
  "afterschool",
  "team / league",
]);

function splitProfileTags(value: string | string[] | null | undefined): string[] {
  if (!value) return [];
  const parts = Array.isArray(value) ? value : [value];
  return parts
    .flatMap((part) => String(part).split(","))
    .map((part) => part.trim())
    .filter(Boolean);
}

let cachedDropInActivitySlugs: Set<string> | null = null;
let cachedClassOrganizationSlugs: Set<string> | null = null;

function orgSlugsWithDropInActivities(): Set<string> {
  if (cachedDropInActivitySlugs) return cachedDropInActivitySlugs;
  const slugs = new Set<string>();
  for (const activity of omitPastDatedEvents(getEnrichedActivities())) {
    const status = (activity.Status ?? "").trim().toLowerCase();
    if (status && status !== "active") continue;
    const types = splitProfileTags(activity["Activity Type"]).map((item) =>
      item.toLowerCase()
    );
    const reg = normalizeRegistrationLabel(activity["Registration Requirement"]);
    const hasDropInOption =
      types.some((type) => VISIT_ACTIVITY_TYPES.has(type)) ||
      reg === "No Registration Required" ||
      reg === "Drop-in Optional";
    if (!hasDropInOption) continue;
    const matched = getOrganizationProfileForActivity(activity);
    if (matched) slugs.add(matched.slug);
  }
  cachedDropInActivitySlugs = slugs;
  return slugs;
}

function getClassOrganizationSlugSet(): Set<string> {
  if (cachedClassOrganizationSlugs) return cachedClassOrganizationSlugs;
  const slugs = new Set<string>();

  for (const profile of PROFILES) {
    const status = (profile.status ?? "").toString().trim().toLowerCase();
    if (status && status !== "active") continue;

    const linked = getLinkedActivitiesForOrganization(profile);
    const linkedActivities = [...linked.programs, ...linked.afterschool];

    if (linkedActivities.length > 0) {
      const hasAdvanceClass = linkedActivities.some((activity) => {
        const types = splitProfileTags(activity["Activity Type"]).map((item) =>
          item.toLowerCase()
        );
        if (!types.some((type) => ADVANCE_CLASS_ACTIVITY_TYPES.has(type))) {
          return false;
        }
        const reg = normalizeRegistrationLabel(
          activity["Registration Requirement"]
        );
        return (
          reg !== "No Registration Required" && reg !== "Drop-in Optional"
        );
      });
      if (hasAdvanceClass) slugs.add(profile.slug);
    } else {
      const types = splitProfileTags(profile.activityTypes).map((item) =>
        item.toLowerCase()
      );
      if (types.some((type) => ADVANCE_CLASS_ACTIVITY_TYPES.has(type))) {
        slugs.add(profile.slug);
      }
    }
  }

  cachedClassOrganizationSlugs = slugs;
  return slugs;
}

/**
 * Places families can visit or drop in at — every active organization that
 * isn't exclusively for weekly/enrollment classes.
 */
export function isVisitablePlace(profile: OrganizationProfile): boolean {
  const status = (profile.status ?? "").toString().trim().toLowerCase();
  if (status && status !== "active") return false;

  const venues = splitProfileTags(profile.venueType).map((item) =>
    item.toLowerCase()
  );
  if (venues.some((venue) => VISIT_VENUE_TYPES.has(venue))) return true;

  const types = splitProfileTags(profile.activityTypes).map((item) =>
    item.toLowerCase()
  );
  if (types.some((type) => VISIT_ACTIVITY_TYPES.has(type))) return true;

  const cost = (profile.costStructure ?? "").toLowerCase();
  if (/\bvisit\b/.test(cost)) return true;

  return orgSlugsWithDropInActivities().has(profile.slug);
}

export function getVisitablePlaces(): OrganizationProfile[] {
  return PROFILES.filter(isVisitablePlace);
}

/**
 * Studios, schools, and programs where families sign up for classes in advance
 * rather than simply dropping in. May overlap with visitable places when an
 * organization offers both drop-in play/visits and advance-registration classes.
 */
export function isClassOrganization(profile: OrganizationProfile): boolean {
  return getClassOrganizationSlugSet().has(profile.slug);
}

export function getClassOrganizations(): OrganizationProfile[] {
  return PROFILES.filter(isClassOrganization);
}

export function getOrganizationSlugs(): string[] {
  return PROFILES.map((profile) => profile.slug);
}

export function getOrganizationProfileBySlug(
  slug: string
): OrganizationProfile | undefined {
  return PROFILES.find((profile) => profile.slug === slug);
}

function formatMonthsAge(age: number): string {
  const months = Math.round(age * 12);
  return `${months} mos`;
}

/** Format an age that may be a fractional year from Manual Entry (months/12). */
function formatAgePoint(age: number): string {
  if (!Number.isFinite(age)) return String(age);
  if (Number.isInteger(age)) return String(age);
  const months = Math.round(age * 12);
  if (months < 12) return formatMonthsAge(age);
  const years = Math.floor(months / 12);
  const rem = months % 12;
  if (rem === 0) return String(years);
  return `${years}y ${rem}m`;
}

export function formatOrganizationAgeRange(
  min: number | null,
  max: number | null
): string {
  if (min === null && max === null) return "All ages";
  if (min === 0 && max === null) return "All ages (0+)";
  if (min === null && max !== null) {
    return max > 0 && max < 1
      ? `Up to ${formatMonthsAge(max)}`
      : `Up to age ${formatAgePoint(max)}`;
  }
  if (min !== null && max === null) {
    return min > 0 && min < 1
      ? `Ages ${formatMonthsAge(min)}+`
      : `Ages ${formatAgePoint(min)}+`;
  }
  if (min !== null && min > 0 && min < 1 && max !== null) {
    return `${formatMonthsAge(min)}–${
      max > 0 && max < 1 ? formatMonthsAge(max) : `${formatAgePoint(max)} yrs`
    }`;
  }
  if (min !== null && max !== null && min === max) {
    return `Age ${formatAgePoint(min)}`;
  }
  if (min !== null && max !== null) {
    return `Ages ${formatAgePoint(min)}–${formatAgePoint(max)}`;
  }
  return `Ages ${min}–${max}`;
}

export function formatDaysOpenSummary(daysOpen: string[]): string | null {
  if (daysOpen.length === 0) return null;
  if (daysOpen.length === DAYS_OF_WEEK.length) return "Open daily";
  return formatDayRange(daysOpen);
}

function normalizeStreetToken(value: string): string {
  return value
    .toLowerCase()
    .replace(/\bavenue\b/g, "ave")
    .replace(/\bstreet\b/g, "st")
    .replace(/\bboulevard\b/g, "blvd")
    .replace(/\bdrive\b/g, "dr")
    .replace(/\broad\b/g, "rd")
    .replace(/\bparkway\b/g, "pkwy")
    .replace(/\bcentral park west\b/g, "cpw")
    .replace(/\bwest end\b/g, "westend")
    .replace(/\b(west|east|north|south)\b/g, (match) => match[0] ?? match)
    .replace(/[^a-z0-9]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/** Street portion of an address (drops house number / unit / city). */
function extractAddressStreetName(address: string): string | null {
  let value = address.trim();
  if (!value) return null;
  value = value.replace(
    /,\s*(?:store|suite|ste|fl|floor|#|apt)\b.*$/i,
    ""
  );
  value = value.replace(/,\s*New York\b.*$/i, "");
  const numbered = value.match(/^\d+\S*\s+(.+)$/);
  if (numbered?.[1]) return numbered[1].trim();
  const at = value.match(/\bat\s+(.+)$/i);
  if (at?.[1]) return at[1].trim();
  return value.trim() || null;
}

function streetTokensMatch(a: string, b: string): boolean {
  const left = normalizeStreetToken(a);
  const right = normalizeStreetToken(b);
  if (!left || !right) return false;
  if (left === right) return true;
  if (left.includes(right) || right.includes(left)) return true;

  const leftOrdinal = left.match(/\b(\d+(?:st|nd|rd|th))\b/)?.[1];
  const rightOrdinal = right.match(/\b(\d+(?:st|nd|rd|th))\b/)?.[1];
  if (leftOrdinal && rightOrdinal && leftOrdinal === rightOrdinal) {
    return true;
  }
  return false;
}

/** Split cross-street text into comparable street parts. */
function splitCrossStreetParts(crossStreets: string): string[] {
  const ampersandParts = crossStreets
    .split(/\s*(?:&| and )\s*/i)
    .map((part) => part.trim())
    .filter(Boolean);
  if (ampersandParts.length > 1) return ampersandParts;

  // Avenue spans like "Columbus–Amsterdam Ave" (not numbered block ranges alone).
  if (/[–—]/.test(crossStreets) && !/\d+\s*[–—]\s*\d+/.test(crossStreets)) {
    return crossStreets
      .split(/\s*[–—]\s*/)
      .map((part) => part.trim())
      .filter(Boolean);
  }

  return [crossStreets.trim()].filter(Boolean);
}

/**
 * From cross streets, drop the street the venue is on and keep the other
 * intersecting street(s). Returns null when nothing useful remains.
 */
export function formatCrossStreetsForAddress(
  address: string | null | undefined,
  crossStreets: string | null | undefined
): string | null {
  const cross = crossStreets?.trim() || null;
  if (!cross) return null;

  // "W 86th St between Columbus & Amsterdam Ave" → keep the flanking streets only.
  const betweenMatch = cross.match(/^(.+?)\s+between\s+(.+)$/i);
  if (betweenMatch?.[2]) {
    const flanking = betweenMatch[2]
      .split(/\s*(?:&|and|,)\s*/i)
      .map((part) => part.trim())
      .filter(Boolean);
    if (flanking.length > 0) return flanking.join(" & ");
  }

  const addressStreet = address ? extractAddressStreetName(address) : null;
  if (!addressStreet) return cross;

  const parts = splitCrossStreetParts(cross);
  if (parts.length === 0) return cross;

  const kept = parts.filter((part) => !streetTokensMatch(part, addressStreet));
  if (kept.length === 0) return null;
  // Nothing removed — preserve the original phrasing (ranges, etc.).
  if (kept.length === parts.length) return cross;
  return kept.join(" & ");
}

export type OrganizationAddressParts = {
  street: string | null;
  cross: string | null;
  neighborhood: string | null;
};

/** Structured address parts for styled org-page rendering. */
export function getOrganizationAddressParts(
  profile: Pick<
    OrganizationProfile,
    "address" | "crossStreets" | "neighborhood"
  >
): OrganizationAddressParts {
  const street = profile.address?.trim() || null;
  const cross = formatCrossStreetsForAddress(street, profile.crossStreets);
  const neighborhood = profile.neighborhood?.trim() || null;
  return { street, cross, neighborhood };
}

/** `205 W 88th St @ Amsterdam · Upper West Side` — omit missing parts. */
export function formatOrganizationAddressLine(
  profile: Pick<
    OrganizationProfile,
    "address" | "crossStreets" | "neighborhood"
  >
): string | null {
  const { street, cross, neighborhood } = getOrganizationAddressParts(profile);
  const left: string[] = [];
  if (street) left.push(street);
  if (cross) left.push(`@ ${cross}`);
  const leftText = left.join(" ");
  if (leftText && neighborhood) return `${leftText} · ${neighborhood}`;
  return leftText || neighborhood || null;
}

const DAY_TOKEN_TO_FULL: Record<string, (typeof DAYS_OF_WEEK)[number]> = {
  mon: "Monday",
  monday: "Monday",
  tue: "Tuesday",
  tues: "Tuesday",
  tuesday: "Tuesday",
  wed: "Wednesday",
  wednesday: "Wednesday",
  thu: "Thursday",
  thur: "Thursday",
  thurs: "Thursday",
  thursday: "Thursday",
  fri: "Friday",
  friday: "Friday",
  sat: "Saturday",
  saturday: "Saturday",
  sun: "Sunday",
  sunday: "Sunday",
};

const DAY_TOKEN_PATTERN =
  "Mon(?:day)?|Tue(?:s(?:day)?)?|Wed(?:nesday)?|Thu(?:r(?:s(?:day)?)?)?|Fri(?:day)?|Sat(?:urday)?|Sun(?:day)?";

function expandDayTokenRange(
  startToken: string,
  endToken: string
): (typeof DAYS_OF_WEEK)[number][] {
  const start = DAY_TOKEN_TO_FULL[startToken.toLowerCase()];
  const end = DAY_TOKEN_TO_FULL[endToken.toLowerCase()];
  if (!start || !end) return [];
  const startIdx = DAYS_OF_WEEK.indexOf(start);
  const endIdx = DAYS_OF_WEEK.indexOf(end);
  if (startIdx < 0 || endIdx < 0) return [];
  if (startIdx <= endIdx) {
    return DAYS_OF_WEEK.slice(startIdx, endIdx + 1);
  }
  // Wrap (e.g. Sun–Fri)
  return [
    ...DAYS_OF_WEEK.slice(startIdx),
    ...DAYS_OF_WEEK.slice(0, endIdx + 1),
  ];
}

function parseDaysFromPrefix(
  prefix: string
): (typeof DAYS_OF_WEEK)[number][] | null {
  const cleaned = prefix
    .replace(/\b(?:and|&)\b/gi, " ")
    .replace(/[/,]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  if (!cleaned) return null;

  if (/^daily$/i.test(cleaned) || /^every\s+day$/i.test(cleaned)) {
    return [...DAYS_OF_WEEK];
  }
  if (/^weekdays?$/i.test(cleaned)) {
    return DAYS_OF_WEEK.slice(0, 5);
  }
  if (/^weekends?$/i.test(cleaned)) {
    return DAYS_OF_WEEK.slice(5);
  }

  const days = new Set<(typeof DAYS_OF_WEEK)[number]>();
  const rangeRe = new RegExp(
    `\\b(${DAY_TOKEN_PATTERN})\\s*[–—\\-]\\s*(${DAY_TOKEN_PATTERN})\\b`,
    "gi"
  );
  let matchedAny = false;
  const withoutRanges = cleaned.replace(rangeRe, (_full, start, end) => {
    matchedAny = true;
    for (const day of expandDayTokenRange(start, end)) days.add(day);
    return " ";
  });

  const singleRe = new RegExp(`\\b(${DAY_TOKEN_PATTERN})\\b`, "gi");
  let singleMatch: RegExpExecArray | null;
  while ((singleMatch = singleRe.exec(withoutRanges)) !== null) {
    matchedAny = true;
    const day = DAY_TOKEN_TO_FULL[singleMatch[1].toLowerCase()];
    if (day) days.add(day);
  }

  if (!matchedAny) return null;
  return DAYS_OF_WEEK.filter((day) => days.has(day));
}

function splitHoursSegment(
  segment: string
): { days: (typeof DAYS_OF_WEEK)[number][] | null; hoursText: string } {
  const trimmed = segment.trim();
  if (!trimmed) return { days: null, hoursText: "" };

  // "Daily 11am–7pm"
  const dailyLeading = trimmed.match(/^daily\b[,:]?\s*(.*)$/i);
  if (dailyLeading) {
    return {
      days: [...DAYS_OF_WEEK],
      hoursText: (dailyLeading[1] || trimmed).trim() || trimmed,
    };
  }
  // "6 AM–1 AM daily"
  const dailyTrailing = trimmed.match(/^(.*?)\bdaily\b\.?$/i);
  if (dailyTrailing && dailyTrailing[1].trim()) {
    return {
      days: [...DAYS_OF_WEEK],
      hoursText: dailyTrailing[1].trim(),
    };
  }

  // Split on the first hours-like token so day ranges stay intact:
  // "Mon–Thu 9am–5pm", "Tue–Thu and Sat–Sun 11am–5pm", "Fri closed"
  const hoursStart = trimmed.search(
    /\b(?:closed|open|noon|midnight|dusk|\d{1,2}(?::\d{2})?(?:\s*[AaPp][Mm])?)\b/
  );
  if (hoursStart > 0) {
    const prefix = trimmed.slice(0, hoursStart).replace(/[:\-–—]+\s*$/, "").trim();
    const hoursText = trimmed.slice(hoursStart).trim();
    const days = parseDaysFromPrefix(prefix);
    if (days && days.length > 0) {
      return { days, hoursText: hoursText || trimmed };
    }
  }

  // Day-only segment with no hours token ("Sunday" alone) — uncommon
  const daysOnly = parseDaysFromPrefix(trimmed);
  if (daysOnly && daysOnly.length > 0 && !/\d/.test(trimmed)) {
    return { days: daysOnly, hoursText: "Open" };
  }

  return { days: null, hoursText: trimmed };
}

export interface WeeklyHoursRow {
  day: (typeof DAYS_OF_WEEK)[number];
  short: string;
  label: string;
  isClosed: boolean;
}

/**
 * Always returns Mon–Sun rows. Expands day-prefixed hour segments when
 * possible; otherwise applies the raw hours string to open days.
 */
export function buildWeeklyHoursRows(
  profile: Pick<OrganizationProfile, "hoursOfOperation" | "daysOpen">
): WeeklyHoursRow[] {
  const shortLabels = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"] as const;
  const openDaySet = new Set(profile.daysOpen);
  const byDay = new Map<(typeof DAYS_OF_WEEK)[number], string>();

  const raw = profile.hoursOfOperation?.trim() || "";
  let parsedAnyDayPrefix = false;

  if (raw) {
    const semiSegments = raw
      .split(/\s*;\s*/)
      .map((part) => part.trim())
      .filter(Boolean);

    // Also split comma-separated day-time segments (e.g.
    // "Mon, Tue, Thu 9AM-6PM, Wed 9AM-5PM, Fri 9AM-2PM") only after an
    // hours token so day lists like "Mon, Tue, Thu" stay intact.
    const nextDayRe = new RegExp(`^(${DAY_TOKEN_PATTERN})\\b`, "i");
    const hasHoursTokenRe =
      /\b(?:closed|open|noon|midnight|dusk|sunset|\d{1,2}(?::\d{2})?(?:\s*[AaPp][Mm])?)\b/i;

    const segments: string[] = [];
    for (const seg of semiSegments) {
      const commaParts = seg.split(/\s*,\s*/);
      let current = "";
      for (const part of commaParts) {
        if (!current) {
          current = part;
        } else if (hasHoursTokenRe.test(current) && nextDayRe.test(part)) {
          segments.push(current.trim());
          current = part;
        } else {
          current = `${current}, ${part}`;
        }
      }
      if (current.trim()) segments.push(current.trim());
    }

    for (const segment of segments) {
      const { days, hoursText } = splitHoursSegment(segment);
      if (!days || days.length === 0) continue;
      parsedAnyDayPrefix = true;
      const normalized = hoursText
        .replace(/\s+/g, " ")
        .replace(/(\d(?:\s*[AaPp][Mm])?)\s*[-–—]\s*(\d)/g, "$1–$2")
        .trim();
      const closed = /^closed\.?$/i.test(normalized);
      for (const day of days) {
        byDay.set(day, closed ? "Closed" : normalized || raw);
      }
    }

    // No day prefixes — same hours text for each open day (or all days if
    // daysOpen is empty).
    if (!parsedAnyDayPrefix) {
      const targets =
        openDaySet.size > 0 ? DAYS_OF_WEEK.filter((d) => openDaySet.has(d)) : [...DAYS_OF_WEEK];
      for (const day of targets) {
        byDay.set(day, raw);
      }
    }
  } else if (openDaySet.size > 0) {
    for (const day of DAYS_OF_WEEK) {
      if (openDaySet.has(day)) byDay.set(day, "Open");
    }
  }

  return DAYS_OF_WEEK.map((day, index) => {
    const label = byDay.get(day);
    if (label) {
      const isClosed = /^closed\.?$/i.test(label);
      return {
        day,
        short: shortLabels[index],
        label: isClosed ? "Closed" : label,
        isClosed,
      };
    }
    // Known closed via daysOpen, or unknown → Closed when we have any schedule
    const isClosed =
      openDaySet.size > 0 ? !openDaySet.has(day) : byDay.size > 0;
    return {
      day,
      short: shortLabels[index],
      label: isClosed || byDay.size > 0 || openDaySet.size > 0 ? "Closed" : "—",
      isClosed: true,
    };
  });
}

export function formatVerificationDate(isoDate: string | null): string | null {
  if (!isoDate) return null;
  const parts = isoDate.split("-");
  if (parts.length !== 3) return isoDate;
  const [year, month, day] = parts.map(Number);
  if (!year || !month || !day) return isoDate;
  const date = new Date(Date.UTC(year, month - 1, day));
  return date.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  });
}

export function buildGoogleMapsUrl(profile: OrganizationProfile): string | null {
  const parts = [
    profile.address,
    profile.borough || "Manhattan",
    "NY",
    profile.zipCode,
  ].filter(Boolean);
  if (parts.length === 0) return null;
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
    parts.join(", ")
  )}`;
}

export function formatSourceUrlLabel(rawUrl: string): string {
  try {
    const parsed = new URL(rawUrl);
    const host = parsed.hostname.replace(/^www\./, "");
    const path = parsed.pathname.replace(/\/$/, "");
    if (!path || path === "/") return host;
    const segments = path.split("/").filter(Boolean);
    const tail = segments[segments.length - 1]
      .replace(/[-_]+/g, " ")
      .replace(/\b\w/g, (ch) => ch.toUpperCase());
    return `${host} · ${tail}`;
  } catch {
    return rawUrl;
  }
}

export interface OrganizationLinkedActivities {
  afterschool: EnrichedActivity[];
  programs: EnrichedActivity[];
}

interface OrganizationLookupCandidate {
  organizationId?: string | null;
  organizationName?: string | null;
  slug?: string | null;
}

function namesReferToSameOrganization(a: string, b: string): boolean {
  if (!a || !b) return false;
  if (a === b) return true;
  // Accept "Playday" ↔ "Playday UWS" / "Children's Art Classes" ↔ "… NYC"
  // only as a prefix extension. Names are already stripped of "@", so
  // "Launch" must not also claim "Launch FunFit Kids".
  const [shorter, longer] = a.length <= b.length ? [a, b] : [b, a];
  if (shorter.length < 4) return false;
  if (!longer.startsWith(`${shorter} `)) return false;
  if (shorter === "launch" && longer.includes("funfit")) return false;
  return true;
}

function matchesOrganizationProfile(
  profile: OrganizationProfile,
  candidate: OrganizationLookupCandidate
): boolean {
  const candidateSlug = candidate.slug?.trim().toLowerCase();
  if (candidateSlug && profile.slug.toLowerCase() === candidateSlug) {
    return true;
  }

  const targetName = normalizeSearchText(profile.name);
  const candidateName = normalizeSearchText(candidate.organizationName ?? "");

  if (namesReferToSameOrganization(candidateName, targetName)) {
    return true;
  }

  if (
    candidateName &&
    namesReferToSameOrganization(
      candidateName,
      normalizeSearchText(profile.slug)
    )
  ) {
    return true;
  }

  if (
    profile.organizationId &&
    candidate.organizationId &&
    candidate.organizationId === profile.organizationId
  ) {
    // Afterschool Manual Entry and the Organizations sheet reuse ORG-0001…
    // for different providers. Trust an id match only when the candidate has
    // no org name, or the name clearly refers to this same profile.
    if (!candidateName) return true;
    return namesReferToSameOrganization(candidateName, targetName);
  }

  return false;
}

export function findOrganizationProfile(
  candidate: OrganizationLookupCandidate
): OrganizationProfile | undefined {
  return PROFILES.find((profile) =>
    matchesOrganizationProfile(profile, candidate)
  );
}

export function getOrganizationProfileForActivity(
  activity: Pick<EnrichedActivity, "Organization ID" | "organization">
): OrganizationProfile | undefined {
  return findOrganizationProfile({
    organizationId: activity["Organization ID"],
    organizationName: activity.organization?.["Organization Name"],
  });
}

/** True for duration / days-per-week segments like "2 Weeks" or "3 days/week". */
function isCampScheduleSegment(segment: string): boolean {
  const value = segment.trim();
  if (!value) return false;
  return (
    /^\d+\s*weeks?$/i.test(value) ||
    /^\d+\s*days?\s*\/\s*week$/i.test(value) ||
    /^\d+\s*days?$/i.test(value)
  );
}

/**
 * "Blue Whales Camp – 2 Weeks" → "Blue Whales Camp"
 * "Elephants Camp – 3 days/week – 10 weeks" → "Elephants Camp"
 */
export function campTypeNameFromActivityName(name: string): string {
  const trimmed = name.trim();
  if (!trimmed) return trimmed;
  const parts = trimmed.split(/\s*[–—]\s*/);
  if (parts.length === 1) return trimmed;

  const kept: string[] = [];
  for (const part of parts) {
    if (isCampScheduleSegment(part)) break;
    kept.push(part);
  }
  return (kept.length > 0 ? kept : [parts[0] ?? trimmed]).join(" – ").trim();
}

/**
 * Find verified activities in src/data/activities.json belonging to this org.
 * Matches by organization name (including light prefix aliases) or a
 * non-conflicting organization id — no artificial result cap.
 *
 * Park venue pages do not list other orgs' classes here — use
 * {@link getRelatedPlacesForPark} for playgrounds / Swedish Cottage.
 */
export function getLinkedActivitiesForOrganization(
  profile: OrganizationProfile
): OrganizationLinkedActivities {
  if ((profile.venueType ?? "").trim().toLowerCase() === "park") {
    return { afterschool: [], programs: [] };
  }

  const all = getEnrichedActivities();
  const seen = new Set<string>();

  const matched = omitPastDatedEvents(
    all.filter((activity) => {
      const status = (activity.Status ?? "").trim().toLowerCase();
      if (status === "needs review") return false;

      const activityId = activity["Activity ID"];
      if (activityId && seen.has(activityId)) return false;

      const isMatch = matchesOrganizationProfile(profile, {
        organizationId: activity["Organization ID"],
        organizationName: activity.organization?.["Organization Name"],
      });
      if (!isMatch) return false;
      if (activityId) seen.add(activityId);
      return true;
    })
  );

  const afterschool = sortActivities(
    matched.filter(isAfterschoolProgram),
    "age-asc"
  );
  const programs = sortActivities(
    matched.filter((a) => !isAfterschoolProgram(a)),
    "age-asc"
  );
  return { afterschool, programs };
}

const CENTRAL_PARK_EXTRA_PLACE_SLUGS = new Set([
  "swedish-cottage-marionette-theater",
]);

const RIVERSIDE_PARK_EXTRA_PLACE_SLUGS = new Set([
  "pier-i",
  "ellington-in-the-park",
]);

/**
 * Places that belong under a park's Programs section:
 * playgrounds that share the park address, plus curated park venues
 * (Swedish Cottage on Central Park; Pier I & Ellington on Riverside).
 * Does not include other orgs' classes held in the park.
 */
export function getRelatedPlacesForPark(
  profile: OrganizationProfile
): OrganizationProfile[] {
  if ((profile.venueType ?? "").trim().toLowerCase() !== "park") {
    return [];
  }
  const parkAddress = (profile.address ?? "").trim().toLowerCase();
  if (!parkAddress) return [];

  const extraSlugs =
    parkAddress === "central park"
      ? CENTRAL_PARK_EXTRA_PLACE_SLUGS
      : parkAddress === "riverside park"
        ? RIVERSIDE_PARK_EXTRA_PLACE_SLUGS
        : null;

  return getOrganizationProfiles()
    .filter((org) => {
      if (org.slug === profile.slug) return false;
      if ((org.address ?? "").trim().toLowerCase() !== parkAddress) {
        return false;
      }

      const venue = (org.venueType ?? "").toLowerCase();
      if (venue.includes("playground")) return true;
      if (extraSlugs?.has(org.slug)) return true;
      return false;
    })
    .sort((a, b) => a.name.localeCompare(b.name));
}
