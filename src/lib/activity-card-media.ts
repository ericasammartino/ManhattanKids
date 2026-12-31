import { logoForOrganization } from "@/data/org-logos";
import { dropInPriceOptions } from "@/lib/activity-detail";
import { formatAgeRange, resolveActivityImage } from "@/lib/data";
import {
  getOrganizationProfileForActivity,
  type OrganizationProfile,
} from "@/lib/organization-profiles";
import { campCardDateLabel } from "@/lib/holiday-camp-dates";
import { isHolidayCamp } from "@/lib/home-activity-sections";
import {
  closedCardStartTimeSummary,
  collectSessionDays,
  formatPriceWithFrequency,
  nextUpcomingListingDateLabel,
  scopeSessionsForClosedCard,
  sortSessionsByDay,
} from "@/lib/session-display";
import {
  displayCategoryPillLabel,
  formatDayRange,
  normalizePrimaryCategory,
  splitSubcategories,
} from "@/lib/taxonomy";
import { safeImageUrl } from "@/lib/url";
import type { EnrichedActivity } from "@/types";

export interface SquareCardMedia {
  src: string | null;
  fit: "cover" | "contain";
  alt: string;
  textFallback: string | null;
}

export interface CategoryRailGroup<T> {
  key: string;
  label: string;
  items: T[];
}

const DAY_SHORT: Record<string, string> = {
  Monday: "Mon",
  Tuesday: "Tue",
  Wednesday: "Wed",
  Thursday: "Thu",
  Friday: "Fri",
  Saturday: "Sat",
  Sunday: "Sun",
};

export function displayPrimaryCategory(
  raw: string | null | undefined
): string | null {
  const tokens = splitSubcategories(raw)
    .map((token) => normalizePrimaryCategory(token))
    .filter((token): token is string => Boolean(token));
  if (tokens.length > 0) return displayCategoryPillLabel(tokens[0]);
  return displayCategoryPillLabel(raw);
}

export function activityOrgName(activity: EnrichedActivity): string | null {
  return (
    activity.organization?.["Organization Name"]?.trim() ||
    activity["Default Location Name"]?.trim() ||
    null
  );
}

function shortDaySummary(days: string[]): string | null {
  const range = formatDayRange(days);
  if (!range) return null;
  return range.replace(
    /\b(Monday|Tuesday|Wednesday|Thursday|Friday|Saturday|Sunday)\b/g,
    (day) => DAY_SHORT[day] ?? day
  );
}

function activityTypeTokens(activity: EnrichedActivity): string[] {
  return (activity["Activity Type"] ?? "")
    .split(",")
    .map((token) => token.trim().toLowerCase())
    .filter(Boolean);
}

/** Drop-in, event, and school break camp cards should show a calendar date. */
export function listingShowsCalendarDate(activity: EnrichedActivity): boolean {
  if (isHolidayCamp(activity)) return true;
  return activityTypeTokens(activity).some(
    (token) =>
      token === "drop-in class" ||
      token === "drop in class" ||
      token === "drop-in" ||
      token === "open play" ||
      token === "event" ||
      token === "events" ||
      token === "school break camp" ||
      token === "school break camps" ||
      token === "holiday camp" ||
      token === "holiday camps"
  );
}

export function listingCardDateLabel(
  activity: EnrichedActivity
): string | null {
  if (isHolidayCamp(activity)) {
    return campCardDateLabel(activity);
  }
  return nextUpcomingListingDateLabel(activity.sessions ?? []);
}

export function activityScheduleSummary(
  activity: EnrichedActivity
): string | null {
  const sessions = sortSessionsByDay(activity.sessions ?? []);
  if (sessions.length === 0) return listingCardDateLabel(activity);
  const scoped = scopeSessionsForClosedCard(sessions);
  const days = shortDaySummary(scoped.days);
  const { singleStartTime } = closedCardStartTimeSummary(scoped.sessions);
  const dateLabel = listingShowsCalendarDate(activity)
    ? listingCardDateLabel(activity)
    : null;
  if (dateLabel && singleStartTime) return `${dateLabel} · ${singleStartTime}`;
  if (dateLabel) return dateLabel;
  if (days && singleStartTime) return `${days} · ${singleStartTime}`;
  if (days) return days;
  if (singleStartTime) return singleStartTime;
  return shortDaySummary(collectSessionDays(sessions));
}

export function activityPriceSummary(
  activity: EnrichedActivity
): string | null {
  const sessions = activity.sessions ?? [];
  if (sessions.length === 0) return null;
  const label = formatPriceWithFrequency(sessions, dropInPriceOptions(activity));
  return label === "Pricing varies" ? null : label;
}

/** Concise single-line metadata for a square activity card footer. */
export function activitySquareMeta(
  activity: EnrichedActivity,
  prefer: "schedule" | "price" = "schedule"
): string | null {
  const age = formatAgeRange(
    activity["Age Minimum"],
    activity["Age Maximum"]
  );
  const schedule = activityScheduleSummary(activity);
  const price = activityPriceSummary(activity);
  const second = prefer === "price" ? price || schedule : schedule || price;
  const parts = [age || null, second].filter(Boolean);
  return parts.length > 0 ? parts.join(" · ") : null;
}

/** Group items into labeled category sections ordered by size, with Learning & Enrichment last. */
export function groupItemsByCategory<T>(
  items: T[],
  getCategory: (item: T) => string | null
): CategoryRailGroup<T>[] {
  const map = new Map<string, T[]>();
  for (const item of items) {
    const label = getCategory(item)?.trim() || "More";
    const list = map.get(label);
    if (list) list.push(item);
    else map.set(label, [item]);
  }

  return [...map.entries()]
    .sort((a, b) => {
      if (a[0] === "More" && b[0] !== "More") return 1;
      if (b[0] === "More" && a[0] !== "More") return -1;
      if (a[0] === "Learning & Enrichment" && b[0] !== "Learning & Enrichment") {
        return 1;
      }
      if (b[0] === "Learning & Enrichment" && a[0] !== "Learning & Enrichment") {
        return -1;
      }
      if (b[1].length !== a[1].length) return b[1].length - a[1].length;
      return a[0].localeCompare(b[0], "en", { sensitivity: "base" });
    })
    .map(([label, groupItems]) => ({
      key: label.toLowerCase().replace(/[^a-z0-9]+/g, "-"),
      label,
      items: groupItems,
    }));
}

/** Resolve organization photo or logo for a compact square activity card. */
export function resolveActivitySquareMedia(
  activity: EnrichedActivity,
  orgName: string | null
): SquareCardMedia {
  const profile = getOrganizationProfileForActivity(activity);
  const featured = safeImageUrl(profile?.featuredImage);
  if (featured) {
    return {
      src: featured,
      fit: "cover",
      alt: profile?.featuredImageAlt || orgName || "Organization image",
      textFallback: orgName,
    };
  }

  const resolved = resolveActivityImage(activity);
  if (resolved.src && !resolved.isLogo) {
    return {
      src: resolved.src,
      fit: "cover",
      alt: activity["Activity Name"] || orgName || "Activity image",
      textFallback: orgName,
    };
  }

  const logo =
    resolved.src ||
    safeImageUrl(profile?.logoUrl) ||
    safeImageUrl(activity.organization?.["Logo URL"]) ||
    safeImageUrl(logoForOrganization(orgName));
  return {
    src: logo,
    fit: "contain",
    alt: orgName ? `${orgName} logo` : "Organization logo",
    textFallback: resolved.textFallback || orgName,
  };
}

/** Resolve organization photo or logo for an org-level square card. */
export function resolveOrganizationSquareMedia(
  org: OrganizationProfile
): SquareCardMedia {
  const featured = safeImageUrl(org.featuredImage);
  if (featured) {
    return {
      src: featured,
      fit: "cover",
      alt: org.featuredImageAlt || org.name,
      textFallback: org.name,
    };
  }
  const logo = safeImageUrl(org.logoUrl);
  return {
    src: logo,
    fit: "contain",
    alt: org.logoAlt || `${org.name} logo`,
    textFallback: org.name,
  };
}
