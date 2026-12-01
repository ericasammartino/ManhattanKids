import rawProfiles from "@/data/organization-profiles.json";
import {
  getEnrichedActivities,
  isAfterschoolProgram,
  normalizeSearchText,
} from "@/lib/data";
import { DAYS_OF_WEEK, formatDayRange } from "@/lib/taxonomy";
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

export function formatOrganizationAgeRange(
  min: number | null,
  max: number | null
): string {
  if (min === null && max === null) return "All ages";
  if (min === 0 && max === null) return "All ages (0+)";
  if (min === null && max !== null) {
    return max > 0 && max < 1
      ? `Up to ${formatMonthsAge(max)}`
      : `Up to age ${max}`;
  }
  if (min !== null && max === null) {
    return min > 0 && min < 1
      ? `Ages ${formatMonthsAge(min)}+`
      : `Ages ${min}+`;
  }
  if (min !== null && min > 0 && min < 1 && max !== null) {
    return `${formatMonthsAge(min)}–${
      max > 0 && max < 1 ? formatMonthsAge(max) : `${max} yrs`
    }`;
  }
  return `Ages ${min}–${max}`;
}

export function formatDaysOpenSummary(daysOpen: string[]): string | null {
  if (daysOpen.length === 0) return null;
  if (daysOpen.length === DAYS_OF_WEEK.length) return "Open daily";
  return formatDayRange(daysOpen);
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

  if (candidateName && targetName && candidateName === targetName) {
    return true;
  }

  if (candidateName && normalizeSearchText(profile.slug) === candidateName) {
    return true;
  }

  if (
    profile.organizationId &&
    candidate.organizationId &&
    candidate.organizationId === profile.organizationId
  ) {
    // Only trust an organizationId match when there is no conflicting org name
    // (afterschool imports reuse ORG-0001..ORG-0013 for separate providers).
    return !candidateName;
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

/**
 * Find verified activities in src/data/activities.json belonging to this org.
 */
export function getLinkedActivitiesForOrganization(
  profile: OrganizationProfile
): OrganizationLinkedActivities {
  const all = getEnrichedActivities();

  const matched = all.filter((activity) => {
    const status = (activity.Status ?? "").trim().toLowerCase();
    if (status === "needs review") return false;

    return matchesOrganizationProfile(profile, {
      organizationId: activity["Organization ID"],
      organizationName: activity.organization?.["Organization Name"],
    });
  });

  const afterschool = matched.filter(isAfterschoolProgram);
  const programs = matched.filter((a) => !isAfterschoolProgram(a));
  return { afterschool, programs };
}
