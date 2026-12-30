import locations from "@/data/locations.json";
import { logoForOrganization } from "@/data/org-logos";
import organizations from "@/data/organizations.json";
import {
  formatCompactStartTime,
  todayCalendarDay,
  type CalendarDay,
} from "@/lib/session-display";
import {
  getOrganizationProfiles,
  type OrganizationProfile,
} from "@/lib/organization-profiles";
import {
  calendarDayToSortKey,
  type UpcomingEventItem,
} from "@/lib/upcoming-events";
import type { EnrichedActivity, Location, Organization, Session } from "@/types";

const WEEKDAY_NAMES = [
  "Sunday",
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
] as const;

const WEEKDAY_ALIASES: Record<string, (typeof WEEKDAY_NAMES)[number]> = {
  sun: "Sunday",
  sunday: "Sunday",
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
};

type MuseumHours = {
  startMinutes: number;
  endMinutes: number;
  startTime: string;
  endTime: string;
};

function weekdayName(day: CalendarDay): string {
  return WEEKDAY_NAMES[new Date(day.year, day.month, day.day).getDay()]!;
}

function addDays(day: CalendarDay, delta: number): CalendarDay {
  const date = new Date(day.year, day.month, day.day + delta);
  return {
    year: date.getFullYear(),
    month: date.getMonth(),
    day: date.getDate(),
  };
}

function parseClockMinutes(raw: string): number | null {
  const match = raw
    .trim()
    .toLowerCase()
    .match(/^(\d{1,2})(?::(\d{2}))?\s*(am|pm)$/);
  if (!match) return null;
  let hour = Number(match[1]);
  const minute = Number(match[2] ?? "0");
  const meridiem = match[3];
  if (!Number.isFinite(hour) || hour < 1 || hour > 12) return null;
  if (minute < 0 || minute > 59) return null;
  if (meridiem === "am") {
    if (hour === 12) hour = 0;
  } else if (hour !== 12) {
    hour += 12;
  }
  return hour * 60 + minute;
}

function minutesToClock(minutes: number): string {
  const hour = Math.floor(minutes / 60);
  const minute = minutes % 60;
  return `${String(hour).padStart(2, "0")}:${String(minute).padStart(2, "0")}`;
}

function parseHourRange(text: string): MuseumHours | null {
  const match = text.match(
    /(\d{1,2}(?::\d{2})?\s*(?:am|pm))\s*[–—-]\s*(\d{1,2}(?::\d{2})?\s*(?:am|pm))/i
  );
  if (!match) return null;
  const startMinutes = parseClockMinutes(match[1]!);
  const endMinutes = parseClockMinutes(match[2]!);
  if (startMinutes == null || endMinutes == null || endMinutes <= startMinutes) {
    return null;
  }
  return {
    startMinutes,
    endMinutes,
    startTime: minutesToClock(startMinutes),
    endTime: minutesToClock(endMinutes),
  };
}

function weekdaysMentioned(text: string): string[] {
  const found = new Set<string>();
  const range = text.match(
    /\b(sun(?:day)?|mon(?:day)?|tue(?:s|sday)?|wed(?:nesday)?|thu(?:rs|rsday)?|fri(?:day)?|sat(?:urday)?)\s*[–—-]\s*(sun(?:day)?|mon(?:day)?|tue(?:s|sday)?|wed(?:nesday)?|thu(?:rs|rsday)?|fri(?:day)?|sat(?:urday)?)\b/i
  );
  if (range) {
    const start = WEEKDAY_ALIASES[range[1]!.toLowerCase()];
    const end = WEEKDAY_ALIASES[range[2]!.toLowerCase()];
    if (start && end) {
      let idx = WEEKDAY_NAMES.indexOf(start);
      const endIdx = WEEKDAY_NAMES.indexOf(end);
      for (let i = 0; i < 7; i += 1) {
        found.add(WEEKDAY_NAMES[idx]!);
        if (idx === endIdx) break;
        idx = (idx + 1) % 7;
      }
    }
  }
  const tokens = text.toLowerCase().match(
    /\b(sun(?:day)?|mon(?:day)?|tue(?:s|sday)?|wed(?:nesday)?|thu(?:rs|rsday)?|fri(?:day)?|sat(?:urday)?)\b/g
  );
  for (const token of tokens ?? []) {
    const day = WEEKDAY_ALIASES[token];
    if (day) found.add(day);
  }
  return [...found];
}

/** Hours for one weekday from the organization profile hours text. */
export function museumHoursForWeekday(
  profile: Pick<OrganizationProfile, "hoursOfOperation" | "daysOpen">,
  weekday: string
): MuseumHours | null {
  if (
    profile.daysOpen.length > 0 &&
    !profile.daysOpen.some((day) => day.toLowerCase() === weekday.toLowerCase())
  ) {
    return null;
  }
  const hoursText = (profile.hoursOfOperation ?? "").trim();
  if (!hoursText) return null;

  const segments = hoursText.split(/\s*;\s*/).filter(Boolean);
  let fallback: MuseumHours | null = null;
  for (const segment of segments) {
    const hours = parseHourRange(segment);
    if (!hours) continue;
    const mentioned = weekdaysMentioned(segment);
    if (mentioned.length === 0) {
      fallback = fallback ?? hours;
      continue;
    }
    if (mentioned.some((day) => day.toLowerCase() === weekday.toLowerCase())) {
      return hours;
    }
  }
  return fallback;
}

function thanksgivingDay(year: number): CalendarDay {
  const nov1 = new Date(year, 10, 1);
  const offset = (4 - nov1.getDay() + 7) % 7;
  return { year, month: 10, day: 1 + offset + 21 };
}

function museumClosedForHoliday(
  profile: Pick<OrganizationProfile, "hoursNotes">,
  day: CalendarDay
): boolean {
  const notes = (profile.hoursNotes ?? "").toLowerCase();
  if (!notes) return false;
  if (
    day.month === 11 &&
    day.day === 25 &&
    /\bchristmas\b/.test(notes)
  ) {
    return true;
  }
  if (/\bthanksgiving\b/.test(notes)) {
    const thanks = thanksgivingDay(day.year);
    if (
      thanks.year === day.year &&
      thanks.month === day.month &&
      thanks.day === day.day
    ) {
      return true;
    }
  }
  return false;
}

export function isMuseumVisitProfile(profile: OrganizationProfile): boolean {
  const venue = (profile.venueType ?? "").toLowerCase();
  return profile.showInPlaces === true && /\bmuseum\b/.test(venue);
}

function museumVisitProfiles(): OrganizationProfile[] {
  return getOrganizationProfiles().filter(isMuseumVisitProfile);
}

function organizationForProfile(
  profile: OrganizationProfile
): Organization | undefined {
  const orgs = organizations as Organization[];
  return (
    orgs.find((org) => org["Organization ID"] === profile.organizationId) ??
    orgs.find(
      (org) =>
        (org["Organization Name"] ?? "").trim().toLowerCase() ===
        profile.name.trim().toLowerCase()
    )
  );
}

function locationForProfile(
  profile: OrganizationProfile
): Location | undefined {
  if (!profile.locationId) return undefined;
  return (locations as Location[]).find(
    (loc) => loc["Location ID"] === profile.locationId
  );
}

function museumActivity(
  profile: OrganizationProfile,
  hours: MuseumHours,
  weekday: string
): EnrichedActivity {
  const organization = organizationForProfile(profile);
  const location = locationForProfile(profile);
  const activityId = `MUSEUM-${profile.slug}`;
  const session: Session = {
    "Session ID": `${activityId}-${weekday}`,
    "Activity ID": activityId,
    "Location ID": profile.locationId ?? "",
    "Session Name": `${weekday} museum hours`,
    "Start Date": null,
    "End Date": null,
    "Start Time": hours.startTime,
    "End Time": hours.endTime,
    "Days of the Week": weekday,
    "Schedule Pattern": "Recurring Weekly",
    "Minimum Age Override": profile.minimumAge,
    "Maximum Age Override": profile.maximumAge,
    "Price Amount": null,
    "Cost Structure": profile.admission,
    Frequency: "Included with admission",
    "Price Notes": "Ongoing",
    Availability: "Available",
    "Registration Opens": null,
    "Registration Closes": null,
    "Registration URL": profile.website,
    Status: "Active",
    "Source URL": profile.hoursUrl ?? profile.website,
    "Last Verified": profile.lastVerified,
    Description: profile.description,
    Notes: profile.hoursNotes,
  };

  return {
    "Activity ID": activityId,
    "Activity Name": profile.name,
    "Organization ID": organization?.["Organization ID"] ?? profile.organizationId,
    "Default Location ID": profile.locationId ?? "",
    "Default Location Name": profile.locationName ?? profile.name,
    Description: profile.description,
    "Primary Category": "Museums & Culture",
    Subcategory: "Museums & Exhibits",
    "Secondary Categories": null,
    "Activity Type": "Ongoing Attraction",
    Setting: profile.setting,
    "Age Minimum": profile.minimumAge,
    "Age Maximum": profile.maximumAge,
    "Grade Minimum": null,
    "Grade Maximum": null,
    "Drop-Off Allowed": null,
    "Adult Required": null,
    "Schedule Pattern": "Recurring Weekly",
    "Price Minimum": null,
    "Price Maximum": null,
    "Registration Requirement": "No Registration Required",
    "Registration URL": profile.website,
    "Seasonal Tags": null,
    "Image URL": profile.featuredImage,
    "Source URL": profile.website,
    Status: "Active",
    "Last Verified": profile.lastVerified,
    Notes: profile.hoursNotes,
    organization: organization
      ? {
          ...organization,
          "Logo URL":
            organization["Logo URL"] ??
            profile.logoUrl ??
            logoForOrganization(profile.name),
        }
      : undefined,
    location,
    sessions: [session],
  };
}

function listingForMuseumDay(
  profile: OrganizationProfile,
  day: CalendarDay
): UpcomingEventItem | null {
  if (museumClosedForHoliday(profile, day)) return null;
  const weekday = weekdayName(day);
  const hours = museumHoursForWeekday(profile, weekday);
  if (!hours) return null;
  const activity = museumActivity(profile, hours, weekday);
  const session = activity.sessions![0]!;
  return {
    activity,
    sessionId: session["Session ID"],
    sortKey: calendarDayToSortKey(day),
    dateLabel: new Date(day.year, day.month, day.day).toLocaleDateString(
      "en-US",
      { weekday: "short", month: "short", day: "numeric" }
    ),
    timeLabel: formatCompactStartTime(hours.startTime),
    endTimeLabel: formatCompactStartTime(hours.endTime),
    timeMinutes: hours.startMinutes,
    endTimeMinutes: hours.endMinutes,
    href: `/organizations/${profile.slug}`,
    allDay: true,
  };
}

export function getMuseumVisitListingsForDays(
  days: CalendarDay[]
): UpcomingEventItem[] {
  const items: UpcomingEventItem[] = [];
  for (const profile of museumVisitProfiles()) {
    for (const day of days) {
      const listing = listingForMuseumDay(profile, day);
      if (listing) items.push(listing);
    }
  }
  return items;
}

export function getMuseumVisitListings(
  now = new Date(),
  horizonDays = 7
): UpcomingEventItem[] {
  const today = todayCalendarDay(now);
  const days: CalendarDay[] = [];
  for (let offset = 0; offset < horizonDays; offset += 1) {
    days.push(addDays(today, offset));
  }
  return getMuseumVisitListingsForDays(days);
}

export function getMuseumVisitListingsForMonth(
  year: number,
  monthIndex0: number
): UpcomingEventItem[] {
  const daysInMonth = new Date(year, monthIndex0 + 1, 0).getDate();
  const days: CalendarDay[] = [];
  for (let day = 1; day <= daysInMonth; day += 1) {
    days.push({ year, month: monthIndex0, day });
  }
  return getMuseumVisitListingsForDays(days);
}

export function appendMuseumVisitListings(
  items: UpcomingEventItem[],
  museumItems: UpcomingEventItem[]
): UpcomingEventItem[] {
  return [...items, ...museumItems].sort((a, b) => {
    if (a.sortKey !== b.sortKey) return a.sortKey - b.sortKey;
    const aMin = a.timeMinutes ?? Number.POSITIVE_INFINITY;
    const bMin = b.timeMinutes ?? Number.POSITIVE_INFINITY;
    if (aMin !== bMin) return aMin - bMin;
    return (a.activity["Activity Name"] ?? "").localeCompare(
      b.activity["Activity Name"] ?? "",
      "en",
      { sensitivity: "base", numeric: true }
    );
  });
}

