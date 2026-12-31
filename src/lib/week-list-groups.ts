import { dropInPriceOptions } from "@/lib/activity-detail";
import { formatOrganizationAgeRange } from "@/lib/organization-profiles";
import { formatPriceWithFrequency } from "@/lib/session-display";
import type { UpcomingEventItem } from "@/lib/upcoming-events";

export type WeekListGroup = {
  key: string;
  title: string;
  items: UpcomingEventItem[];
};

function orgLabel(item: UpcomingEventItem): string {
  return (
    item.activity.organization?.["Organization Name"]?.trim() ||
    item.activity["Default Location Name"]?.trim() ||
    ""
  );
}

function normalizeName(value: string | null | undefined): string {
  return (value ?? "")
    .normalize("NFKC")
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/\s+/g, " ")
    .trim()
    .toLowerCase();
}

/** Shared title before an age/variant suffix ("Climbing Day Pass – Kids…"). */
export function listingNameStem(name: string | null | undefined): string {
  const raw = (name ?? "").trim();
  if (!raw) return "";
  const stem = raw.split(/\s+[–—-]\s+/)[0]?.trim() ?? raw;
  return stem || raw;
}

function activityTypeTokens(item: UpcomingEventItem): string[] {
  return (item.activity["Activity Type"] ?? "")
    .split(",")
    .map((token) => token.trim().toLowerCase())
    .filter(Boolean);
}

function isDropInMenuType(item: UpcomingEventItem): boolean {
  return activityTypeTokens(item).some(
    (token) =>
      token === "class" ||
      token === "weekly class" ||
      token === "drop-in class" ||
      token === "drop in class" ||
      token === "open play"
  );
}

const ALL_DAY_DROP_IN_MINUTES = 4 * 60;

/** Long walk-in windows, such as open play or studio drop-in hours. */
export function isAllDayDropIn(item: UpcomingEventItem): boolean {
  if (item.allDay) return true;
  if (item.timeMinutes == null || item.endTimeMinutes == null) return false;
  if (item.endTimeMinutes - item.timeMinutes < ALL_DAY_DROP_IN_MINUTES) {
    return false;
  }
  return isDropInMenuType(item);
}

export function weekGroupIsAllDayDropIn(group: WeekListGroup): boolean {
  return group.items.length > 0 && group.items.every(isAllDayDropIn);
}

function dropInMenuTitle(items: UpcomingEventItem[]): string {
  const org = orgLabel(items[0]!);
  const names = items.map((item) => item.activity["Activity Name"] ?? "");
  if (
    /craft/i.test(org) ||
    names.some((name) => /paint|craft|mosaic|pottery|soap|canvas/i.test(name))
  ) {
    return "Drop-in crafts";
  }
  return "Drop-in activities";
}

function groupKey(parts: Array<string | number | null | undefined>): string {
  return parts.map((part) => String(part ?? "")).join("|");
}

/**
 * Collapse near-duplicate week-list rows: age-split variants of one offering,
 * and same-time drop-in menus (several crafts at one studio).
 */
export function groupWeekListings(
  items: UpcomingEventItem[]
): WeekListGroup[] {
  const stemBuckets = new Map<string, UpcomingEventItem[]>();
  const stemOrder: string[] = [];

  for (const item of items) {
    const stem = listingNameStem(item.activity["Activity Name"]);
    const key = groupKey([
      item.sortKey,
      normalizeName(orgLabel(item)),
      item.timeMinutes,
      normalizeName(stem),
    ]);
    const bucket = stemBuckets.get(key);
    if (bucket) bucket.push(item);
    else {
      stemBuckets.set(key, [item]);
      stemOrder.push(key);
    }
  }

  const afterStem: WeekListGroup[] = [];
  const leftovers: UpcomingEventItem[] = [];

  for (const key of stemOrder) {
    const bucket = stemBuckets.get(key)!;
    const uniqueNames = new Set(
      bucket.map((item) => normalizeName(item.activity["Activity Name"]))
    );
    const stem = listingNameStem(bucket[0]!.activity["Activity Name"]);
    const looksLikeVariants =
      uniqueNames.size >= 2 &&
      bucket.every(
        (item) =>
          listingNameStem(item.activity["Activity Name"]) === stem &&
          normalizeName(item.activity["Activity Name"]) !== normalizeName(stem)
      );

    if (looksLikeVariants) {
      afterStem.push({
        key: `stem:${key}`,
        title: stem,
        items: bucket,
      });
    } else {
      leftovers.push(...bucket);
    }
  }

  const menuBuckets = new Map<string, UpcomingEventItem[]>();
  const leftoverOrder: UpcomingEventItem[] = [];

  for (const item of leftovers) {
    leftoverOrder.push(item);
    if (!isDropInMenuType(item)) continue;
    const key = groupKey([
      item.sortKey,
      normalizeName(orgLabel(item)),
      item.timeMinutes,
      item.endTimeMinutes,
      normalizeName(item.activity["Registration Requirement"]),
    ]);
    const bucket = menuBuckets.get(key);
    if (bucket) bucket.push(item);
    else menuBuckets.set(key, [item]);
  }

  const groupedMenuKeys = new Set<string>();
  for (const [key, bucket] of menuBuckets) {
    const uniqueNames = new Set(
      bucket.map((item) => normalizeName(item.activity["Activity Name"]))
    );
    if (bucket.length >= 3 && uniqueNames.size >= 3) {
      groupedMenuKeys.add(key);
    }
  }

  const used = new Set<UpcomingEventItem>();
  const result: WeekListGroup[] = [...afterStem];

  for (const item of leftoverOrder) {
    if (used.has(item)) continue;
    const menuKey = groupKey([
      item.sortKey,
      normalizeName(orgLabel(item)),
      item.timeMinutes,
      item.endTimeMinutes,
      normalizeName(item.activity["Registration Requirement"]),
    ]);
    if (groupedMenuKeys.has(menuKey) && isDropInMenuType(item)) {
      const bucket = menuBuckets.get(menuKey)!;
      for (const member of bucket) used.add(member);
      result.push({
        key: `menu:${menuKey}`,
        title: dropInMenuTitle(bucket),
        items: bucket,
      });
      continue;
    }
    used.add(item);
    result.push({
      key: `one:${item.activity["Activity ID"]}:${item.sessionId}:${item.sortKey}`,
      title: item.activity["Activity Name"] ?? "Activity",
      items: [item],
    });
  }

  result.sort((a, b) => {
    const aItem = a.items[0]!;
    const bItem = b.items[0]!;
    if (aItem.sortKey !== bItem.sortKey) return aItem.sortKey - bItem.sortKey;
    const aMin = aItem.timeMinutes ?? Number.POSITIVE_INFINITY;
    const bMin = bItem.timeMinutes ?? Number.POSITIVE_INFINITY;
    if (aMin !== bMin) return aMin - bMin;
    const aAge =
      typeof aItem.activity["Age Minimum"] === "number" &&
      Number.isFinite(aItem.activity["Age Minimum"])
        ? aItem.activity["Age Minimum"]
        : null;
    const bAge =
      typeof bItem.activity["Age Minimum"] === "number" &&
      Number.isFinite(bItem.activity["Age Minimum"])
        ? bItem.activity["Age Minimum"]
        : null;
    if (aAge !== bAge) {
      if (aAge === null) return 1;
      if (bAge === null) return -1;
      return aAge - bAge;
    }
    return a.title.localeCompare(b.title, "en", {
      sensitivity: "base",
      numeric: true,
    });
  });

  return result;
}

export function weekGroupTimeBounds(group: WeekListGroup): {
  timeMinutes: number | null;
  endTimeMinutes: number | null;
  timeLabel: string | null;
  endTimeLabel: string | null;
  sortKey: number;
} {
  const first = group.items[0]!;
  let timeMinutes = first.timeMinutes;
  let endTimeMinutes = first.endTimeMinutes;
  let timeLabel = first.timeLabel;
  let endTimeLabel = first.endTimeLabel;
  for (const item of group.items) {
    if (
      item.timeMinutes != null &&
      (timeMinutes == null || item.timeMinutes < timeMinutes)
    ) {
      timeMinutes = item.timeMinutes;
      timeLabel = item.timeLabel;
    }
    if (
      item.endTimeMinutes != null &&
      (endTimeMinutes == null || item.endTimeMinutes > endTimeMinutes)
    ) {
      endTimeMinutes = item.endTimeMinutes;
      endTimeLabel = item.endTimeLabel;
    }
  }
  return {
    sortKey: first.sortKey,
    timeMinutes,
    endTimeMinutes,
    timeLabel,
    endTimeLabel,
  };
}

export function weekGroupAgeLabel(group: WeekListGroup): string {
  let min: number | null = null;
  let max: number | null = null;
  for (const item of group.items) {
    const aMin = item.activity["Age Minimum"];
    const aMax = item.activity["Age Maximum"];
    const hasMin = typeof aMin === "number" && Number.isFinite(aMin);
    const hasMax = typeof aMax === "number" && Number.isFinite(aMax);
    if (hasMin) {
      min = min == null ? aMin : Math.min(min, aMin);
    } else if (hasMax) {
      min = min == null ? 0 : Math.min(min, 0);
    }
    if (hasMax) {
      max = max == null ? aMax : Math.max(max, aMax);
    }
  }
  return formatOrganizationAgeRange(min, max);
}

export function weekGroupPriceLabel(group: WeekListGroup): string | null {
  const sessions = group.items.flatMap((item) => {
    const all = item.activity.sessions ?? [];
    const matched = all.filter((session) => session["Session ID"] === item.sessionId);
    return matched.length > 0 ? matched : all;
  });
  if (sessions.length === 0) return null;
  const dropIn = group.items.some((item) => dropInPriceOptions(item.activity).dropIn);
  const label = formatPriceWithFrequency(sessions, { dropIn });
  return label === "Pricing varies" ? null : label;
}
