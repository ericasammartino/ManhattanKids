export type ListingTimeFields = {
  sortKey: number;
  timeLabel: string | null;
  endTimeLabel: string | null;
  timeMinutes: number | null;
  endTimeMinutes: number | null;
};

export type NyClock = {
  year: number;
  /** 0-based month, matching Date#getMonth. */
  month: number;
  day: number;
  minutes: number;
  sortKey: number;
};

function partValue(
  parts: Intl.DateTimeFormatPart[],
  type: Intl.DateTimeFormatPartTypes
): number {
  const raw = parts.find((part) => part.type === type)?.value ?? "";
  return Number(raw);
}

/** Current Upper West Side clock in America/New_York. */
export function nyClock(now = new Date()): NyClock {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: "America/New_York",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(now);
  const year = partValue(parts, "year");
  const month = partValue(parts, "month") - 1;
  const day = partValue(parts, "day");
  const hour = partValue(parts, "hour");
  const minute = partValue(parts, "minute");
  return {
    year,
    month,
    day,
    minutes: hour * 60 + minute,
    sortKey: year * 10000 + (month + 1) * 100 + day,
  };
}

/**
 * True when a listing's day is over, or today's end time (or start time when
 * no end time is stored) has already passed.
 */
export function listingHasPassed(
  item: Pick<ListingTimeFields, "sortKey" | "timeMinutes" | "endTimeMinutes">,
  clock: NyClock = nyClock()
): boolean {
  if (item.sortKey < clock.sortKey) return true;
  if (item.sortKey > clock.sortKey) return false;
  const cutoff = item.endTimeMinutes ?? item.timeMinutes;
  if (cutoff == null) return false;
  return clock.minutes >= cutoff;
}

export function formatListingTimeRange(
  item: Pick<ListingTimeFields, "timeLabel" | "endTimeLabel">
): string {
  if (item.timeLabel && item.endTimeLabel) {
    return `${item.timeLabel}–${item.endTimeLabel}`;
  }
  return item.timeLabel ?? item.endTimeLabel ?? "—";
}

/** Start time only, for compact week lists. */
export function formatListingStartTime(
  item: Pick<ListingTimeFields, "timeLabel" | "endTimeLabel">
): string {
  return item.timeLabel ?? item.endTimeLabel ?? "—";
}
