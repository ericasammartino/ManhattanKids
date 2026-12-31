"use client";

import { useEffect, useId, useMemo, useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import { ChevronDown, X } from "lucide-react";
import HandDrawnIcon from "@/components/HandDrawnIcon";
import ListingRail from "@/components/ListingRail";
import {
  DESKTOP_SQUARE_GRID_ORG_CLASS,
  DESKTOP_SQUARE_IMAGE_SIZES,
  MOBILE_RAIL_CARD_CLASS,
  MOBILE_RAIL_IMAGE_SIZES,
  MobileGroupOptionsSheet,
  MobileListingSquareCard,
} from "@/components/MobileListingSquareCard";
import {
  activitySquareMeta,
  displayPrimaryCategory,
  resolveActivitySquareMedia,
} from "@/lib/activity-card-media";
import {
  activityDetailHref,
  dropInPriceOptions,
} from "@/lib/activity-detail";
import {
  sessionMatchesStartTime,
  type StartTimeBucket,
} from "@/lib/activity-filters";
import {
  activityDateTimeAgeKey,
  activitySortAgeMin,
  sortActivitiesByDateTimeAge,
} from "@/lib/listing-sort";
import { formatFilterAgeCountLabel, formatFilterAgeLabel } from "@/lib/age-format";
import { safeExternalUrl } from "@/lib/data";
import { TIME_OF_DAY_OPTIONS } from "@/lib/filter-options";
import {
  campTypeNameFromActivityName,
  formatOrganizationAgeRange,
} from "@/lib/organization-profiles";
import {
  formatPriceWithFrequency,
  minPriceAmount,
} from "@/lib/session-display";
import {
  DAYS_OF_WEEK,
  sessionRunsOnDay,
  type DayOfWeek,
} from "@/lib/taxonomy";
import type { EnrichedActivity } from "@/types";

interface Props {
  organizationName: string;
  afterschool: EnrichedActivity[];
  programs: EnrichedActivity[];
  /** Opens a program tab from the URL, e.g. summer-camp. */
  initialProgram?: string | null;
}

interface ProgramTab {
  id: string;
  label: string;
  hint: string | null;
  cards: ProgramCardModel[];
}

type ProgramCardModel =
  | { kind: "activity"; activity: EnrichedActivity }
  | { kind: "camp-group"; group: CampTypeGroup };

interface CampVariant {
  label: string;
  activity: EnrichedActivity;
  priceLabel: string;
  href: string;
  regUrl: string | null;
}

interface CampTypeGroup {
  typeName: string;
  activities: EnrichedActivity[];
  variants: CampVariant[];
  ageLabel: string;
  priceSummary: string;
  href: string;
}

/** Normalize spreadsheet variants into Programs tab keys. */
function canonicalProgramTypeKey(activityType: string): string {
  const trimmed = activityType.trim();
  const lower = trimmed.toLowerCase();
  if (lower.includes("afterschool")) return "Afterschool Program";
  if (lower === "class" || lower === "classes" || lower === "weekly class") {
    return "Weekly Class";
  }
  // Keep School Break Camp / Summer Camp (and other labeled camps) as their own tabs.
  if (lower === "camp" || lower === "camps") return "Camp";
  if (/\bcamp\b/.test(lower)) return trimmed;
  if (lower.includes("birthday")) return "Birthday Party";
  if (lower.includes("private")) return "Private Lesson";
  if (lower.includes("event")) return "Event";
  if (lower.includes("open play") || lower.includes("playspace")) {
    return "Open Play";
  }
  return trimmed || "Weekly Class";
}

function tabLabelForType(activityType: string): { label: string; hint: string | null } {
  const key = canonicalProgramTypeKey(activityType);
  const lower = key.toLowerCase();
  if (lower.includes("afterschool")) {
    return { label: "Afterschool", hint: "ongoing" };
  }
  if (lower === "class" || lower === "weekly class") {
    return { label: "Weekly Classes", hint: "ongoing" };
  }
  if (lower === "holiday camp" || lower === "school break camp") {
    return { label: "School Break Camps", hint: "seasonal" };
  }
  if (lower === "summer camp") {
    return { label: "Summer Camps", hint: "seasonal" };
  }
  if (lower === "camp") {
    return { label: "Camps", hint: "seasonal" };
  }
  if (/\bcamp\b/.test(lower)) {
    return { label: key.endsWith("s") ? key : `${key}s`, hint: "seasonal" };
  }
  if (lower.includes("birthday")) {
    return { label: "Birthday Parties", hint: null };
  }
  if (lower.includes("private")) {
    return { label: "Private Lessons", hint: null };
  }
  if (lower.includes("event")) {
    return { label: "Events", hint: null };
  }
  if (lower.includes("open play")) {
    return { label: "Open Play", hint: null };
  }
  return { label: key, hint: null };
}

function isCampActivityType(activityType: string | null | undefined): boolean {
  return Boolean(activityType && /camp/i.test(activityType));
}

function sortProgramBucket(activities: EnrichedActivity[]): EnrichedActivity[] {
  if (activities.length <= 1) return activities;
  return sortActivitiesByDateTimeAge(activities);
}

function cardScheduleKey(card: ProgramCardModel): {
  dateKey: number | null;
  timeMinutes: number | null;
  ageMin: number | null;
} {
  const activities =
    card.kind === "activity" ? [card.activity] : card.group.activities;
  let best: {
    dateKey: number | null;
    timeMinutes: number | null;
    ageMin: number | null;
  } | null = null;
  for (const activity of activities) {
    const key = activityDateTimeAgeKey(activity);
    if (!best) {
      best = key;
      continue;
    }
    if ((key.dateKey ?? Number.POSITIVE_INFINITY) < (best.dateKey ?? Number.POSITIVE_INFINITY)) {
      best = key;
      continue;
    }
    if (key.dateKey !== best.dateKey) continue;
    if (
      (key.timeMinutes ?? Number.POSITIVE_INFINITY) <
      (best.timeMinutes ?? Number.POSITIVE_INFINITY)
    ) {
      best = key;
      continue;
    }
    if (key.timeMinutes !== best.timeMinutes) continue;
    if ((key.ageMin ?? Number.POSITIVE_INFINITY) < (best.ageMin ?? Number.POSITIVE_INFINITY)) {
      best = key;
    }
  }
  return (
    best ?? {
      dateKey: null,
      timeMinutes: null,
      ageMin: activitySortAgeMin(activities[0]!),
    }
  );
}

function compareProgramCardsByDateTimeAge(
  a: ProgramCardModel,
  b: ProgramCardModel
): number {
  const left = cardScheduleKey(a);
  const right = cardScheduleKey(b);
  if (left.dateKey !== right.dateKey) {
    if (left.dateKey === null) return 1;
    if (right.dateKey === null) return -1;
    return left.dateKey - right.dateKey;
  }
  if (left.timeMinutes !== right.timeMinutes) {
    if (left.timeMinutes === null) return 1;
    if (right.timeMinutes === null) return -1;
    return left.timeMinutes - right.timeMinutes;
  }
  if (left.ageMin !== right.ageMin) {
    if (left.ageMin === null) return 1;
    if (right.ageMin === null) return -1;
    return left.ageMin - right.ageMin;
  }
  const nameA =
    a.kind === "activity" ? a.activity["Activity Name"] ?? "" : a.group.typeName;
  const nameB =
    b.kind === "activity" ? b.activity["Activity Name"] ?? "" : b.group.typeName;
  return nameA.localeCompare(nameB, "en", {
    sensitivity: "base",
    numeric: true,
  });
}

function campVariantLabel(activityName: string, typeName: string): string {
  const trimmed = activityName.trim();
  if (trimmed.toLowerCase().startsWith(typeName.toLowerCase())) {
    const rest = trimmed.slice(typeName.length).replace(/^\s*[–—-]\s*/, "").trim();
    if (rest) return rest;
  }
  return trimmed;
}

function formatActivityPrice(activity: EnrichedActivity): string {
  const sessions = activity.sessions ?? [];
  if (sessions.length > 0) {
    const withFreq = formatPriceWithFrequency(
      sessions,
      dropInPriceOptions(activity)
    );
    if (withFreq !== "Pricing varies") return withFreq;
  }

  const min = activity["Price Minimum"];
  const max = activity["Price Maximum"];
  if (typeof min === "number" && Number.isFinite(min)) {
    if (typeof max === "number" && Number.isFinite(max) && max !== min) {
      return `$${min}–$${max}`;
    }
    return `$${min}`;
  }
  return "Pricing varies";
}

function ageBoundsForActivities(activities: EnrichedActivity[]): {
  min: number | null;
  max: number | null;
} {
  let min: number | null = null;
  let max: number | null = null;
  for (const activity of activities) {
    const aMin = activity["Age Minimum"];
    const aMax = activity["Age Maximum"];
    if (typeof aMin === "number" && Number.isFinite(aMin)) {
      min = min === null ? aMin : Math.min(min, aMin);
    }
    if (typeof aMax === "number" && Number.isFinite(aMax)) {
      max = max === null ? aMax : Math.max(max, aMax);
    }
  }
  return { min, max };
}

function buildCampTypeGroup(activities: EnrichedActivity[]): CampTypeGroup {
  const sorted = [...activities].sort((a, b) => {
    const weeksA = Number(
      (a["Activity Name"] ?? "").match(/(\d+)\s*weeks?/i)?.[1] ?? NaN
    );
    const weeksB = Number(
      (b["Activity Name"] ?? "").match(/(\d+)\s*weeks?/i)?.[1] ?? NaN
    );
    if (Number.isFinite(weeksA) && Number.isFinite(weeksB) && weeksA !== weeksB) {
      return weeksA - weeksB;
    }
    const daysA = Number(
      (a["Activity Name"] ?? "").match(/(\d+)\s*days?\s*\/\s*week/i)?.[1] ?? NaN
    );
    const daysB = Number(
      (b["Activity Name"] ?? "").match(/(\d+)\s*days?\s*\/\s*week/i)?.[1] ?? NaN
    );
    if (Number.isFinite(daysA) && Number.isFinite(daysB) && daysA !== daysB) {
      return daysA - daysB;
    }
    return (a["Activity Name"] ?? "").localeCompare(
      b["Activity Name"] ?? "",
      "en",
      { sensitivity: "base", numeric: true }
    );
  });

  const typeName = campTypeNameFromActivityName(
    sorted[0]?.["Activity Name"] ?? "Camp"
  );
  const { min, max } = ageBoundsForActivities(sorted);
  const prices = sorted
    .map((activity) => {
      const sessionMin = minPriceAmount(activity.sessions ?? []);
      if (sessionMin !== null) return sessionMin;
      const listed = activity["Price Minimum"];
      return typeof listed === "number" && Number.isFinite(listed) ? listed : null;
    })
    .filter((value): value is number => value !== null);
  const lowest = prices.length > 0 ? Math.min(...prices) : null;
  const priceSummary =
    lowest === null
      ? "Pricing varies"
      : `from $${Number.isInteger(lowest) ? lowest : lowest.toFixed(2)}`;

  const variants: CampVariant[] = sorted.map((activity) => ({
    label: campVariantLabel(activity["Activity Name"] ?? typeName, typeName),
    activity,
    priceLabel: formatActivityPrice(activity),
    href: activityDetailHref(activity),
    regUrl: safeExternalUrl(activity["Registration URL"]),
  }));

  return {
    typeName,
    activities: sorted,
    variants,
    ageLabel: formatOrganizationAgeRange(min, max),
    priceSummary,
    href: sorted[0] ? activityDetailHref(sorted[0]) : "/activities",
  };
}

function consolidateCampCards(activities: EnrichedActivity[]): ProgramCardModel[] {
  const groups = new Map<string, EnrichedActivity[]>();
  for (const activity of activities) {
    const key = campTypeNameFromActivityName(
      activity["Activity Name"] ?? ""
    ).toLowerCase();
    const list = groups.get(key) ?? [];
    list.push(activity);
    groups.set(key, list);
  }

  return [...groups.values()]
    .map((groupActivities) => {
      if (groupActivities.length === 1) {
        return { kind: "activity" as const, activity: groupActivities[0] };
      }
      return {
        kind: "camp-group" as const,
        group: buildCampTypeGroup(groupActivities),
      };
    })
    .sort(compareProgramCardsByDateTimeAge);
}

function cardsForActivities(
  activities: EnrichedActivity[],
  activityTypeKey: string
): ProgramCardModel[] {
  if (isCampActivityType(activityTypeKey)) {
    return consolidateCampCards(activities);
  }
  return activities.map((activity) => ({ kind: "activity", activity }));
}

function buildTabs(
  afterschool: EnrichedActivity[],
  programs: EnrichedActivity[]
): ProgramTab[] {
  const tabs: ProgramTab[] = [];
  const typeBuckets = new Map<string, EnrichedActivity[]>();

  for (const activity of programs) {
    const raw = activity["Activity Type"]?.trim();
    const key = canonicalProgramTypeKey(raw || "Weekly Class");
    const list = typeBuckets.get(key) ?? [];
    list.push(activity);
    typeBuckets.set(key, list);
  }

  const preferredOrder = [
    "Weekly Class",
    "Class",
    "Classes",
    "School Break Camp",
    "Holiday Camp",
    "Summer Camp",
    "Camp",
    "Birthday Party",
    "Private Lesson",
    "Open Play",
    "Event",
  ];
  const orderedKeys = [
    ...preferredOrder.filter((key) => typeBuckets.has(key)),
    ...[...typeBuckets.keys()].filter((key) => !preferredOrder.includes(key)),
  ];

  for (const key of orderedKeys) {
    const activities = sortProgramBucket(typeBuckets.get(key) ?? []);
    if (activities.length === 0) continue;
    const { label, hint } = tabLabelForType(key);
    tabs.push({
      id: `type:${key}`,
      label,
      hint,
      cards: cardsForActivities(activities, key),
    });
  }

  if (afterschool.length > 0) {
    const sortedAfterschool = sortActivitiesByDateTimeAge(afterschool);
    tabs.push({
      id: "afterschool",
      label: "Afterschool",
      hint: "programs",
      cards: sortedAfterschool.map((activity) => ({
        kind: "activity" as const,
        activity,
      })),
    });
  }

  return tabs;
}

type ProgramFilterMenuId = "age" | "day" | "time" | "category";

const PROGRAM_AGE_OPTIONS = Array.from({ length: 19 }, (_, idx) => idx);

const PROGRAM_TIME_OPTIONS = TIME_OF_DAY_OPTIONS.map((option) =>
  option.id === "afterschool" ? { ...option, label: "Afternoon" } : option
);

function formatAgeOption(age: number): string {
  return formatFilterAgeLabel(age);
}

function formatAgeChipLabel(ages: number[]): string {
  if (ages.length === 0) return "Any";
  if (ages.length === 1) {
    return formatFilterAgeLabel(ages[0]);
  }
  return formatFilterAgeCountLabel(ages.length);
}

function formatDayChipLabel(days: DayOfWeek[]): string {
  if (days.length === 0) return "Day";
  if (days.length === 1) return days[0].slice(0, 3);
  return `${days.length} days`;
}

function formatTimeChipLabel(times: StartTimeBucket[]): string {
  if (times.length === 0) return "Time";
  if (times.length === 1) {
    return (
      PROGRAM_TIME_OPTIONS.find((opt) => opt.id === times[0])?.label ??
      "Time"
    );
  }
  return `${times.length} times`;
}

function formatCategoryChipLabel(categories: string[]): string {
  if (categories.length === 0) return "Category";
  if (categories.length === 1) return categories[0];
  return `${categories.length} categories`;
}

function cardActivities(card: ProgramCardModel): EnrichedActivity[] {
  return card.kind === "camp-group" ? card.group.activities : [card.activity];
}

function activityMatchesAges(activity: EnrichedActivity, ages: number[]): boolean {
  if (ages.length === 0) return true;
  const min =
    typeof activity["Age Minimum"] === "number" &&
    Number.isFinite(activity["Age Minimum"])
      ? activity["Age Minimum"]
      : null;
  const max =
    typeof activity["Age Maximum"] === "number" &&
    Number.isFinite(activity["Age Maximum"])
      ? activity["Age Maximum"]
      : null;
  if (min === null && max === null) return true;
  return ages.some((age) => {
    if (age === 0) {
      return (min === null || min < 1) && (max === null || max >= 0);
    }
    const lowerOk = min === null || age >= Math.floor(min);
    const upperOk = max === null || age <= Math.ceil(max);
    return lowerOk && upperOk;
  });
}

function activityMatchesSchedule(
  activity: EnrichedActivity,
  days: DayOfWeek[],
  startTimes: StartTimeBucket[]
): boolean {
  if (days.length === 0 && startTimes.length === 0) return true;
  const sessions = activity.sessions ?? [];
  if (sessions.length === 0) return false;
  return sessions.some((session) => {
    const dayOk =
      days.length === 0 ||
      days.some((day) => sessionRunsOnDay(session["Days of the Week"], day));
    const timeOk =
      startTimes.length === 0 ||
      startTimes.some((bucket) =>
        sessionMatchesStartTime(session["Start Time"], bucket)
      );
    return dayOk && timeOk;
  });
}

type CategoryFilterMode = "primary" | "subcategory";

function resolveCategoryOptions(cards: ProgramCardModel[]): {
  mode: CategoryFilterMode;
  options: string[];
} {
  const primaries = new Set<string>();
  const subcategories = new Set<string>();
  for (const card of cards) {
    for (const activity of cardActivities(card)) {
      const primary = activity["Primary Category"]?.trim();
      const sub = activity.Subcategory?.trim();
      if (primary) primaries.add(primary);
      if (sub) subcategories.add(sub);
    }
  }
  if (primaries.size > 1) {
    return {
      mode: "primary",
      options: [...primaries].sort((a, b) => a.localeCompare(b)),
    };
  }
  if (subcategories.size > 1) {
    return {
      mode: "subcategory",
      options: [...subcategories].sort((a, b) => a.localeCompare(b)),
    };
  }
  if (primaries.size === 1) {
    return { mode: "primary", options: [...primaries] };
  }
  return {
    mode: "subcategory",
    options: [...subcategories].sort((a, b) => a.localeCompare(b)),
  };
}

function activityMatchesCategories(
  activity: EnrichedActivity,
  selected: string[],
  mode: CategoryFilterMode
): boolean {
  if (selected.length === 0) return true;
  const value =
    mode === "primary"
      ? activity["Primary Category"]?.trim()
      : activity.Subcategory?.trim();
  return Boolean(value && selected.includes(value));
}

function ProgramFilterChip({
  id,
  label,
  open,
  active,
  onClick,
  menuAlign = "start",
  children,
}: {
  id: string;
  label: string;
  open: boolean;
  active: boolean;
  onClick: () => void;
  menuAlign?: "start" | "end";
  children: ReactNode;
}) {
  return (
    <div className="relative">
      <button
        type="button"
        aria-expanded={open}
        aria-controls={id}
        onClick={onClick}
        className={`inline-flex items-center gap-1.5 rounded-full border bg-white px-3.5 py-2 text-[13px] font-semibold text-[#292336] transition ${
          active || open
            ? "border-[#292336] ring-1 ring-[#292336]/15"
            : "border-[#EAE1D4]/70 hover:border-[#4DA6B5]/80"
        }`}
      >
        <span>{label}</span>
        <ChevronDown
          className={`h-3.5 w-3.5 text-[#5A5466] transition-transform ${
            open ? "rotate-180" : ""
          }`}
          aria-hidden
        />
      </button>
      {open && (
        <div
          id={id}
          className={`absolute top-full z-30 mt-2 rounded-2xl border border-[#EAE1D4]/70 bg-white p-3.5 shadow-[0_14px_34px_rgba(41,35,54,0.14)] ${
            menuAlign === "end" ? "right-0" : "left-0"
          }`}
        >
          {children}
        </div>
      )}
    </div>
  );
}

function tabIdForProgram(program: string | null | undefined): string | null {
  const key = (program ?? "").trim().toLowerCase();
  if (!key) return null;
  if (key === "summer-camp" || key === "summer-camps" || key === "summer camp") {
    return "type:Summer Camp";
  }
  return null;
}

export default function OrganizationActivitiesSection({
  organizationName,
  afterschool,
  programs,
  initialProgram = null,
}: Props) {
  const baseId = useId();
  const filterBarRef = useRef<HTMLDivElement>(null);
  const tabs = useMemo(
    () => buildTabs(afterschool, programs),
    [afterschool, programs]
  );
  const requestedTabId = tabIdForProgram(initialProgram);
  const [activeTabId, setActiveTabId] = useState<string | null>(requestedTabId);
  const [openMenu, setOpenMenu] = useState<ProgramFilterMenuId | null>(null);
  const [ages, setAges] = useState<number[]>([]);
  const [days, setDays] = useState<DayOfWeek[]>([]);
  const [startTimes, setStartTimes] = useState<StartTimeBucket[]>([]);
  const [categories, setCategories] = useState<string[]>([]);
  const [mobileSheetKey, setMobileSheetKey] = useState<string | null>(null);

  useEffect(() => {
    if (!openMenu) return;
    const onDoc = (event: MouseEvent) => {
      if (!filterBarRef.current?.contains(event.target as Node)) {
        setOpenMenu(null);
      }
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpenMenu(null);
    };
    document.addEventListener("mousedown", onDoc);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDoc);
      document.removeEventListener("keydown", onKey);
    };
  }, [openMenu]);

  const requestedTab =
    requestedTabId && tabs.some((tab) => tab.id === requestedTabId)
      ? requestedTabId
      : tabs.find((tab) => tab.label === "Summer Camps" && requestedTabId)?.id ??
        null;
  const activeTab =
    tabs.find((tab) => tab.id === (activeTabId ?? requestedTab ?? tabs[0]?.id)) ??
    tabs[0];

  const showFilters = Boolean(activeTab && activeTab.cards.length > 10);

  const categoryConfig = useMemo(
    () =>
      activeTab
        ? resolveCategoryOptions(activeTab.cards)
        : { mode: "primary" as const, options: [] },
    [activeTab]
  );

  const filteredCards = useMemo(() => {
    if (!activeTab) return [];
    if (!showFilters) return activeTab.cards;
    return activeTab.cards.filter((card) =>
      cardActivities(card).some(
        (activity) =>
          activityMatchesAges(activity, ages) &&
          activityMatchesSchedule(activity, days, startTimes) &&
          activityMatchesCategories(activity, categories, categoryConfig.mode)
      )
    );
  }, [
    activeTab,
    showFilters,
    ages,
    days,
    startTimes,
    categories,
    categoryConfig.mode,
  ]);

  if (!activeTab) return null;

  const hasActiveFilters =
    ages.length > 0 ||
    days.length > 0 ||
    startTimes.length > 0 ||
    categories.length > 0;

  const clearFilters = () => {
    setAges([]);
    setDays([]);
    setStartTimes([]);
    setCategories([]);
    setOpenMenu(null);
  };

  const handleSelectTab = (tabId: string) => {
    setActiveTabId(tabId);
    setAges([]);
    setDays([]);
    setStartTimes([]);
    setCategories([]);
    setOpenMenu(null);
  };

  const toggleAge = (age: number) => {
    setAges((prev) =>
      prev.includes(age) ? prev.filter((item) => item !== age) : [...prev, age]
    );
  };

  const toggleDay = (day: DayOfWeek) => {
    setDays((prev) =>
      prev.includes(day) ? prev.filter((item) => item !== day) : [...prev, day]
    );
  };

  const toggleTime = (bucket: StartTimeBucket) => {
    setStartTimes((prev) =>
      prev.includes(bucket)
        ? prev.filter((item) => item !== bucket)
        : [...prev, bucket]
    );
  };

  const toggleCategory = (category: string) => {
    setCategories((prev) =>
      prev.includes(category)
        ? prev.filter((item) => item !== category)
        : [...prev, category]
    );
  };

  const listingCount = afterschool.length + programs.length;
  const browseAllHref = `/?q=${encodeURIComponent(organizationName)}`;

  return (
    <section className="min-w-0">
      <div className="mb-4 flex flex-wrap items-end justify-between gap-2">
        <h2 className="font-heading text-[1.25rem] font-extrabold tracking-tight text-[#292336] sm:text-[1.35rem]">
          <span className="sketch-underline">Programs</span>
        </h2>
        <span className="text-xs font-semibold text-[#6B6578]">
          {listingCount} listing{listingCount === 1 ? "" : "s"} on Little City Life
        </span>
      </div>

      <div
        role="tablist"
        aria-label="Program types"
        className="flex flex-wrap gap-2"
      >
        {tabs.map((tab) => {
          const selected = tab.id === activeTab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={selected}
              onClick={() => handleSelectTab(tab.id)}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold transition ${
                selected
                  ? "rounded-full bg-[#292336] text-white"
                  : "sketch-pill bg-white text-[#292336] hover:bg-[#4DA6B5] hover:text-[#292336]"
              }`}
            >
              <span>{tab.label}</span>
              {tab.hint && (
                <span
                  className={`font-semibold ${
                    selected ? "text-white/70" : "text-[#8A8494]"
                  }`}
                >
                  ({tab.hint})
                </span>
              )}
              <span
                className={`tabular-nums ${
                  selected ? "text-[#FFEEAE]" : "text-[#8A8494]"
                }`}
              >
                {tab.cards.length}
              </span>
            </button>
          );
        })}
      </div>

      <div className="mt-4">
        {((showFilters && hasActiveFilters) ||
          (afterschool.length > 0 && activeTab.id === "afterschool")) && (
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            {showFilters && hasActiveFilters ? (
              <span className="text-xs font-semibold text-[#6F687B]">
                Showing {filteredCards.length} of {activeTab.cards.length}
              </span>
            ) : (
              <span />
            )}
            {afterschool.length > 0 && activeTab.id === "afterschool" && (
              <Link
                href={browseAllHref}
                className="inline-flex items-center gap-1 text-xs font-bold text-[#292336] transition-colors hover:text-[#292336] hover:underline hover:decoration-[#4DA6B5] hover:decoration-2"
              >
                <span>
                  View all {afterschool.length} afterschool program
                  {afterschool.length === 1 ? "" : "s"}
                </span>
                <HandDrawnIcon name="arrow-right" className="h-3.5 w-3.5" />
              </Link>
            )}
          </div>
        )}

        {showFilters && (
          <div
            ref={filterBarRef}
            aria-label={`Filter ${activeTab.label}`}
            className="mb-4 flex flex-wrap items-center gap-2"
          >
            <ProgramFilterChip
              id={`${baseId}-age`}
              label={formatAgeChipLabel(ages)}
              open={openMenu === "age"}
              active={ages.length > 0}
              onClick={() => setOpenMenu((m) => (m === "age" ? null : "age"))}
            >
              <div className="w-[240px]">
                <div className="mb-2 flex items-center justify-between">
                  <span className="text-xs font-bold uppercase tracking-wide text-[#6F687B]">
                    Child age
                  </span>
                  {ages.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setAges([])}
                      className="text-xs font-semibold text-[#9B6512] hover:underline"
                    >
                      Clear
                    </button>
                  )}
                </div>
                <div className="grid grid-cols-4 gap-1.5">
                  {PROGRAM_AGE_OPTIONS.map((age) => {
                    const checked = ages.includes(age);
                    return (
                      <button
                        key={age}
                        type="button"
                        aria-pressed={checked}
                        onClick={() => toggleAge(age)}
                        className={`rounded-lg border px-2 py-1.5 text-xs font-semibold transition ${
                          checked
                            ? "border-[#292336] bg-[#292336] text-white"
                            : "border-[#EAE1D4]/70 bg-white text-[#292336] hover:border-[#4DA6B5]/80"
                        } ${age === 0 ? "col-span-2" : ""}`}
                      >
                        {formatAgeOption(age)}
                      </button>
                    );
                  })}
                </div>
              </div>
            </ProgramFilterChip>

            <ProgramFilterChip
              id={`${baseId}-day`}
              label={formatDayChipLabel(days)}
              open={openMenu === "day"}
              active={days.length > 0}
              onClick={() => setOpenMenu((m) => (m === "day" ? null : "day"))}
            >
              <div className="w-[230px]">
                <div className="mb-2 flex items-center justify-between">
                  <span className="text-xs font-bold uppercase tracking-wide text-[#6F687B]">
                    Day of week
                  </span>
                  {days.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setDays([])}
                      className="text-xs font-semibold text-[#9B6512] hover:underline"
                    >
                      Clear
                    </button>
                  )}
                </div>
                <div className="grid grid-cols-2 gap-1.5">
                  {DAYS_OF_WEEK.map((day) => {
                    const checked = days.includes(day);
                    return (
                      <button
                        key={day}
                        type="button"
                        aria-pressed={checked}
                        onClick={() => toggleDay(day)}
                        className={`rounded-lg border px-2.5 py-1.5 text-left text-xs font-semibold transition ${
                          checked
                            ? "border-[#292336] bg-[#292336] text-white"
                            : "border-[#EAE1D4]/70 bg-white text-[#292336] hover:border-[#4DA6B5]/80"
                        }`}
                      >
                        {day}
                      </button>
                    );
                  })}
                </div>
              </div>
            </ProgramFilterChip>

            <ProgramFilterChip
              id={`${baseId}-time`}
              label={formatTimeChipLabel(startTimes)}
              open={openMenu === "time"}
              active={startTimes.length > 0}
              onClick={() => setOpenMenu((m) => (m === "time" ? null : "time"))}
            >
              <div className="w-[230px]">
                <div className="mb-2 flex items-center justify-between">
                  <span className="text-xs font-bold uppercase tracking-wide text-[#6F687B]">
                    Start time
                  </span>
                  {startTimes.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setStartTimes([])}
                      className="text-xs font-semibold text-[#9B6512] hover:underline"
                    >
                      Clear
                    </button>
                  )}
                </div>
                <div className="flex flex-col gap-1.5">
                  {PROGRAM_TIME_OPTIONS.map((option) => {
                    const checked = startTimes.includes(option.id);
                    return (
                      <button
                        key={option.id}
                        type="button"
                        aria-pressed={checked}
                        onClick={() => toggleTime(option.id)}
                        className={`flex items-center justify-between rounded-lg border px-2.5 py-1.5 text-left text-xs font-semibold transition ${
                          checked
                            ? "border-[#292336] bg-[#292336] text-white"
                            : "border-[#EAE1D4]/70 bg-white text-[#292336] hover:border-[#4DA6B5]/80"
                        }`}
                      >
                        <span>{option.label}</span>
                        <span
                          className={`text-[11px] font-normal ${
                            checked ? "text-white/75" : "text-[#7A7485]"
                          }`}
                        >
                          {option.hint}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </ProgramFilterChip>

            {categoryConfig.options.length > 0 && (
              <ProgramFilterChip
                id={`${baseId}-category`}
                label={formatCategoryChipLabel(categories)}
                open={openMenu === "category"}
                active={categories.length > 0}
                onClick={() =>
                  setOpenMenu((m) => (m === "category" ? null : "category"))
                }
              >
                <div className="w-[240px]">
                  <div className="mb-2 flex items-center justify-between">
                    <span className="text-xs font-bold uppercase tracking-wide text-[#6F687B]">
                      Category
                    </span>
                    {categories.length > 0 && (
                      <button
                        type="button"
                        onClick={() => setCategories([])}
                        className="text-xs font-semibold text-[#9B6512] hover:underline"
                      >
                        Clear
                      </button>
                    )}
                  </div>
                  <div className="flex max-h-60 flex-col gap-1.5 overflow-y-auto pr-0.5">
                    {categoryConfig.options.map((option) => {
                      const checked = categories.includes(option);
                      return (
                        <button
                          key={option}
                          type="button"
                          aria-pressed={checked}
                          onClick={() => toggleCategory(option)}
                          className={`rounded-lg border px-2.5 py-1.5 text-left text-xs font-semibold transition ${
                            checked
                              ? "border-[#292336] bg-[#292336] text-white"
                              : "border-[#EAE1D4]/70 bg-white text-[#292336] hover:border-[#4DA6B5]/80"
                          }`}
                        >
                          {option}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </ProgramFilterChip>
            )}

            {hasActiveFilters && (
              <button
                type="button"
                onClick={clearFilters}
                className="inline-flex items-center gap-1 rounded-full px-3 py-2 text-xs font-bold text-[#6F687B] transition hover:bg-white hover:text-[#292336] hover:underline hover:decoration-[#4DA6B5] hover:decoration-2"
              >
                <X className="h-3.5 w-3.5" aria-hidden />
                <span>Clear filters</span>
              </button>
            )}
          </div>
        )}

        {filteredCards.length === 0 ? (
          <div className="sketch-card-dashed bg-[#FAF7F2]/70 px-5 py-8 text-center">
            <p className="font-heading text-sm font-bold text-[#292336]">
              No programs match those filters
            </p>
            <p className="mt-1 text-xs text-[#6F687B]">
              Try adjusting your age, day, time, or category selection.
            </p>
            <button
              type="button"
              onClick={clearFilters}
              className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-[#292336] px-4 py-2 text-xs font-bold text-white transition hover:bg-[#4DA6B5] hover:text-[#292336]"
            >
              Clear filters
            </button>
          </div>
        ) : (
          <>
            <ListingRail
              frameClassName="relative -mx-4 overflow-hidden md:hidden"
              scrollerClassName="no-scrollbar flex flex-nowrap items-stretch gap-3.5 overflow-x-auto px-4 pb-1.5 pt-0.5 scroll-px-4 snap-x snap-proximity"
              ariaLabel={`${activeTab.label} programs`}
            >
                {filteredCards.map((card) => {
                  if (card.kind === "camp-group") {
                    const activity = card.group.activities[0]!;
                    const media = resolveActivitySquareMedia(
                      activity,
                      organizationName
                    );
                    const grouped = card.group.variants.length > 1;
                    return (
                      <li
                        key={`camp:${card.group.typeName}`}
                        className={MOBILE_RAIL_CARD_CLASS}
                      >
                        <MobileListingSquareCard
                          title={card.group.typeName}
                          href={card.group.href}
                          orgName={organizationName}
                          category={displayPrimaryCategory(
                            activity["Primary Category"]
                          )}
                          imageSrc={media.src}
                          imageFit={media.fit}
                          imageAlt={media.alt}
                          textFallback={media.textFallback}
                          secondaryMeta={
                            [
                              card.group.ageLabel !== "All ages"
                                ? card.group.ageLabel
                                : null,
                              card.group.priceSummary !== "Pricing varies"
                                ? card.group.priceSummary
                                : null,
                              grouped
                                ? `${card.group.variants.length} schedules`
                                : activitySquareMeta(activity, "schedule"),
                            ]
                              .filter(Boolean)
                              .join(" · ") || null
                          }
                          grouped={grouped}
                          expanded={
                            mobileSheetKey === `camp:${card.group.typeName}`
                          }
                          onOpenGroup={
                            grouped
                              ? () =>
                                  setMobileSheetKey(
                                    `camp:${card.group.typeName}`
                                  )
                              : undefined
                          }
                          variant="rail"
                          sizes={MOBILE_RAIL_IMAGE_SIZES}
                        />
                      </li>
                    );
                  }

                  const activity = card.activity;
                  const media = resolveActivitySquareMedia(
                    activity,
                    organizationName
                  );
                  return (
                    <li
                      key={activity["Activity ID"]}
                      className={MOBILE_RAIL_CARD_CLASS}
                    >
                      <MobileListingSquareCard
                        title={activity["Activity Name"]}
                        href={activityDetailHref(activity)}
                        orgName={organizationName}
                        category={displayPrimaryCategory(
                          activity["Primary Category"]
                        )}
                        imageSrc={media.src}
                        imageFit={media.fit}
                        imageAlt={media.alt}
                        textFallback={media.textFallback}
                        secondaryMeta={
                          [
                            activitySquareMeta(activity, "schedule"),
                            formatActivityPrice(activity) !== "Pricing varies"
                              ? formatActivityPrice(activity)
                              : null,
                          ]
                            .filter(Boolean)
                            .join(" · ") || null
                        }
                        variant="rail"
                        sizes={MOBILE_RAIL_IMAGE_SIZES}
                      />
                    </li>
                  );
                })}
            </ListingRail>

            <ul
              className={DESKTOP_SQUARE_GRID_ORG_CLASS}
              aria-label={`${activeTab.label} programs`}
            >
              {filteredCards.map((card) => {
                if (card.kind === "camp-group") {
                  const activity = card.group.activities[0]!;
                  const media = resolveActivitySquareMedia(
                    activity,
                    organizationName
                  );
                  const grouped = card.group.variants.length > 1;
                  return (
                    <li key={`camp:${card.group.typeName}`}>
                      <MobileListingSquareCard
                        title={card.group.typeName}
                        href={card.group.href}
                        orgName={organizationName}
                        category={displayPrimaryCategory(
                          activity["Primary Category"]
                        )}
                        imageSrc={media.src}
                        imageFit={media.fit}
                        imageAlt={media.alt}
                        textFallback={media.textFallback}
                        secondaryMeta={
                          [
                            card.group.ageLabel !== "All ages"
                              ? card.group.ageLabel
                              : null,
                            card.group.priceSummary !== "Pricing varies"
                              ? card.group.priceSummary
                              : null,
                            grouped
                              ? `${card.group.variants.length} schedules`
                              : activitySquareMeta(activity, "schedule"),
                          ]
                            .filter(Boolean)
                            .join(" · ") || null
                        }
                        grouped={grouped}
                        expanded={
                          mobileSheetKey === `camp:${card.group.typeName}`
                        }
                        onOpenGroup={
                          grouped
                            ? () =>
                                setMobileSheetKey(
                                  `camp:${card.group.typeName}`
                                )
                            : undefined
                        }
                        variant="rail"
                        sizes={DESKTOP_SQUARE_IMAGE_SIZES}
                      />
                    </li>
                  );
                }

                const activity = card.activity;
                const media = resolveActivitySquareMedia(
                  activity,
                  organizationName
                );
                return (
                  <li key={activity["Activity ID"]}>
                    <MobileListingSquareCard
                      title={activity["Activity Name"]}
                      href={activityDetailHref(activity)}
                      orgName={organizationName}
                      category={displayPrimaryCategory(
                        activity["Primary Category"]
                      )}
                      imageSrc={media.src}
                      imageFit={media.fit}
                      imageAlt={media.alt}
                      textFallback={media.textFallback}
                      secondaryMeta={
                        [
                          activitySquareMeta(activity, "schedule"),
                          formatActivityPrice(activity) !== "Pricing varies"
                            ? formatActivityPrice(activity)
                            : null,
                        ]
                          .filter(Boolean)
                          .join(" · ") || null
                      }
                      variant="rail"
                      sizes={DESKTOP_SQUARE_IMAGE_SIZES}
                    />
                  </li>
                );
              })}
            </ul>
          </>
        )}

        {(() => {
          const openCamp = filteredCards.find(
            (card) =>
              card.kind === "camp-group" &&
              mobileSheetKey === `camp:${card.group.typeName}`
          );
          if (!openCamp || openCamp.kind !== "camp-group") return null;
          return (
            <MobileGroupOptionsSheet
              open
              title={openCamp.group.typeName}
              subtitle={`${openCamp.group.variants.length} schedules`}
              options={openCamp.group.variants.map((variant) => ({
                id: variant.activity["Activity ID"],
                href: variant.href,
                name: variant.label,
                meta: variant.priceLabel,
              }))}
              onClose={() => setMobileSheetKey(null)}
              showOnDesktop
            />
          );
        })()}

        {afterschool.length > 0 && activeTab.id !== "afterschool" && (
          <div className="mt-4">
            <Link
              href={browseAllHref}
              className="inline-flex items-center gap-1 text-sm font-bold text-[#292336] transition-colors hover:text-[#292336] hover:underline hover:decoration-[#4DA6B5] hover:decoration-2"
            >
              <span>
                View all {afterschool.length} afterschool program
                {afterschool.length === 1 ? "" : "s"}
              </span>
              <HandDrawnIcon name="arrow-right" className="h-3.5 w-3.5" />
            </Link>
          </div>
        )}
      </div>
    </section>
  );
}
