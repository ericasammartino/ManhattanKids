import { logoForOrganization } from "@/data/org-logos";
import {
  displayPrimaryCategory,
  resolveActivitySquareMedia,
} from "@/lib/activity-card-media";
import { formatListingStartTime } from "@/lib/listing-clock";
import { formatOrganizationAgeRange } from "@/lib/organization-profiles";
import { normalizeRegistrationLabel } from "@/lib/registration";
import { dropInPriceOptions } from "@/lib/activity-detail";
import { formatPriceWithFrequency } from "@/lib/session-display";
import {
  appendMuseumVisitListings,
  getMuseumVisitListingsForMonth,
} from "@/lib/museum-listings";
import {
  getDailyActivityListingsForMonth,
  listingHref,
  type UpcomingEventItem,
} from "@/lib/upcoming-events";
import { safeImageUrl } from "@/lib/url";
import {
  groupWeekListings,
  weekGroupAgeLabel,
  weekGroupIsAllDayDropIn,
  weekGroupPriceLabel,
  weekGroupTimeBounds,
  type WeekListGroup,
} from "@/lib/week-list-groups";

export interface CalendarOptionSummary {
  id: string;
  activityId: string;
  href: string;
  name: string;
  ageLabel: string | null;
  priceLabel: string | null;
  timeLabel: string;
}

export interface CalendarGroupSummary {
  key: string;
  title: string;
  href: string;
  timeLabel: string;
  dateLabel: string;
  orgLabel: string | null;
  crossStreets: string | null;
  logoSrc: string | null;
  category: string | null;
  imageSrc: string | null;
  imageFit: "cover" | "contain";
  imageAlt: string;
  ageLabel: string | null;
  priceLabel: string | null;
  registrationLabel: string | null;
  options: CalendarOptionSummary[];
}

export interface CalendarDayPayload {
  sortKey: number;
  timed: CalendarGroupSummary[];
  allDay: CalendarGroupSummary[];
  totalGroups: number;
}

export interface CalendarMonthPayload {
  year: number;
  /** 1-indexed month (1..12). */
  month: number;
  monthKey: string;
  daysInMonth: number;
  /** 0 = Sunday .. 6 = Saturday for the 1st of the month. */
  firstWeekday: number;
  days: Record<number, CalendarDayPayload>;
}

function eventOrgLabel(item: UpcomingEventItem): string | null {
  return (
    item.activity.organization?.["Organization Name"]?.trim() ||
    item.activity["Default Location Name"]?.trim() ||
    null
  );
}

function eventPriceLabel(item: UpcomingEventItem): string | null {
  const sessions = item.activity.sessions ?? [];
  if (sessions.length === 0) return null;
  const matched = sessions.filter((s) => s["Session ID"] === item.sessionId);
  const label = formatPriceWithFrequency(
    matched.length > 0 ? matched : sessions,
    dropInPriceOptions(item.activity)
  );
  return label === "Pricing varies" ? null : label;
}

function serializeGroup(
  group: WeekListGroup,
  allDay: boolean
): CalendarGroupSummary {
  const first = group.items[0]!;
  const activity = first.activity;
  const grouped = group.items.length > 1;
  const orgLabel = eventOrgLabel(first);
  const logoSrc =
    safeImageUrl(activity.organization?.["Logo URL"]) ??
    safeImageUrl(logoForOrganization(orgLabel));
  const category = displayPrimaryCategory(activity["Primary Category"]);
  const media = resolveActivitySquareMedia(activity, orgLabel);
  const bounds = weekGroupTimeBounds(group);
  const rawAge = grouped
    ? weekGroupAgeLabel(group)
    : formatOrganizationAgeRange(
        activity["Age Minimum"],
        activity["Age Maximum"]
      );
  const priceLabel = grouped
    ? weekGroupPriceLabel(group)
    : eventPriceLabel(first);
  const registrationLabel = normalizeRegistrationLabel(
    activity["Registration Requirement"]
  );
  const crossStreets = activity.location?.["Cross Streets"]?.trim() || null;

  return {
    key: group.key,
    title: group.title,
    href: listingHref(first),
    timeLabel: allDay ? "All day" : formatListingStartTime(bounds),
    dateLabel: first.dateLabel,
    orgLabel,
    crossStreets,
    logoSrc,
    category,
    imageSrc: media.src,
    imageFit: media.fit,
    imageAlt: media.alt,
    ageLabel: rawAge === "All ages" ? null : rawAge,
    priceLabel,
    registrationLabel,
    options: grouped
      ? group.items.map((option) => {
          const optAge = formatOrganizationAgeRange(
            option.activity["Age Minimum"],
            option.activity["Age Maximum"]
          );
          return {
            id: `${option.activity["Activity ID"]}-${option.sessionId}`,
            activityId: option.activity["Activity ID"],
            href: listingHref(option),
            name: option.activity["Activity Name"],
            ageLabel: optAge === "All ages" ? null : optAge,
            priceLabel: eventPriceLabel(option),
            timeLabel: allDay ? "All day" : formatListingStartTime(option),
          };
        })
      : [],
  };
}

export function formatMonthKey(year: number, month1: number): string {
  return `${year}-${String(month1).padStart(2, "0")}`;
}

export function buildCalendarMonthData(
  year: number,
  monthIndex0: number
): CalendarMonthPayload {
  const month1 = monthIndex0 + 1;
  const daysInMonth = new Date(year, month1, 0).getDate();
  const firstWeekday = new Date(year, monthIndex0, 1).getDay();
  const listings = appendMuseumVisitListings(
    getDailyActivityListingsForMonth(year, monthIndex0),
    getMuseumVisitListingsForMonth(year, monthIndex0)
  );

  const byDay = new Map<number, UpcomingEventItem[]>();
  for (const item of listings) {
    const list = byDay.get(item.sortKey);
    if (list) list.push(item);
    else byDay.set(item.sortKey, [item]);
  }

  const days: Record<number, CalendarDayPayload> = {};
  for (let day = 1; day <= daysInMonth; day += 1) {
    const sortKey = year * 10000 + month1 * 100 + day;
    const dayItems = byDay.get(sortKey) ?? [];
    const groups = groupWeekListings(dayItems);
    const timed = groups
      .filter((group) => !weekGroupIsAllDayDropIn(group))
      .map((group) => serializeGroup(group, false));
    const allDay = groups
      .filter((group) => weekGroupIsAllDayDropIn(group))
      .map((group) => serializeGroup(group, true));
    days[sortKey] = {
      sortKey,
      timed,
      allDay,
      totalGroups: timed.length + allDay.length,
    };
  }

  return {
    year,
    month: month1,
    monthKey: formatMonthKey(year, month1),
    daysInMonth,
    firstWeekday,
    days,
  };
}
