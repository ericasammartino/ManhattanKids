import { logoForOrganization } from "@/data/org-logos";
import {
  displayPrimaryCategory,
  resolveActivitySquareMedia,
} from "@/lib/activity-card-media";
import { formatOrganizationAgeRange } from "@/lib/organization-profiles";
import {
  activityDetailHref,
  dropInPriceOptions,
} from "@/lib/activity-detail";
import { formatPriceWithFrequency } from "@/lib/session-display";
import { safeImageUrl } from "@/lib/url";
import type { UpcomingEventItem } from "@/lib/upcoming-events";

/** Display fields for a chronological listing row. */
export type ListingCard = {
  activityId: string;
  activityName: string;
  sessionId: string;
  sortKey: number;
  dateLabel: string;
  timeLabel: string | null;
  endTimeLabel: string | null;
  timeMinutes: number | null;
  endTimeMinutes: number | null;
  orgLabel: string | null;
  logoUrl: string | null;
  category: string | null;
  imageSrc: string | null;
  imageFit: "cover" | "contain";
  imageAlt: string;
  crossStreets: string | null;
  ageLabel: string;
  priceLabel: string | null;
  href: string;
};

function orgLabelFor(item: UpcomingEventItem): string | null {
  return (
    item.activity.organization?.["Organization Name"]?.trim() ||
    item.activity["Default Location Name"]?.trim() ||
    null
  );
}

function priceLabelFor(item: UpcomingEventItem): string | null {
  const sessions = item.activity.sessions ?? [];
  if (sessions.length === 0) return null;
  const matched = sessions.filter((s) => s["Session ID"] === item.sessionId);
  const label = formatPriceWithFrequency(
    matched.length > 0 ? matched : sessions,
    dropInPriceOptions(item.activity)
  );
  return label === "Pricing varies" ? null : label;
}

export function toListingCard(item: UpcomingEventItem): ListingCard {
  const orgLabel = orgLabelFor(item);
  const logoUrl =
    safeImageUrl(item.activity.organization?.["Logo URL"]) ??
    safeImageUrl(logoForOrganization(orgLabel));
  const category = displayPrimaryCategory(item.activity["Primary Category"]);
  const media = resolveActivitySquareMedia(item.activity, orgLabel);
  return {
    activityId: item.activity["Activity ID"],
    activityName: item.activity["Activity Name"],
    sessionId: item.sessionId,
    sortKey: item.sortKey,
    dateLabel: item.dateLabel,
    timeLabel: item.timeLabel,
    endTimeLabel: item.endTimeLabel,
    timeMinutes: item.timeMinutes,
    endTimeMinutes: item.endTimeMinutes,
    orgLabel,
    logoUrl,
    category,
    imageSrc: media.src,
    imageFit: media.fit,
    imageAlt: media.alt,
    crossStreets: item.activity.location?.["Cross Streets"]?.trim() || null,
    ageLabel: formatOrganizationAgeRange(
      item.activity["Age Minimum"],
      item.activity["Age Maximum"]
    ),
    priceLabel: priceLabelFor(item),
    href: item.href?.trim() || activityDetailHref(item.activity),
  };
}

export function toListingCards(items: UpcomingEventItem[]): ListingCard[] {
  return items.map(toListingCard);
}

export type ListingCardGroup = {
  sortKey: number;
  dateLabel: string;
  events: ListingCard[];
};

export function listingDateHeading(sortKey: number, fallback: string): string {
  const raw = String(sortKey);
  if (!/^\d{8}$/.test(raw)) return fallback;
  const year = Number(raw.slice(0, 4));
  const monthIndex = Number(raw.slice(4, 6)) - 1;
  const day = Number(raw.slice(6, 8));
  const date = new Date(year, monthIndex, day);
  if (
    date.getFullYear() !== year ||
    date.getMonth() !== monthIndex ||
    date.getDate() !== day
  ) {
    return fallback;
  }
  return date.toLocaleDateString("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
  });
}

export function groupListingCards(events: ListingCard[]): ListingCardGroup[] {
  const groups: ListingCardGroup[] = [];
  for (const item of events) {
    const last = groups[groups.length - 1];
    if (last && last.sortKey === item.sortKey) {
      last.events.push(item);
      continue;
    }
    groups.push({
      sortKey: item.sortKey,
      dateLabel: item.dateLabel,
      events: [item],
    });
  }
  return groups;
}
