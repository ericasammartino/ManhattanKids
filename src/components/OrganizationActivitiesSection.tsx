"use client";

import { useEffect, useId, useMemo, useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import { ChevronDown, X } from "lucide-react";
import HandDrawnIcon, {
  type HandDrawnIconName,
} from "@/components/HandDrawnIcon";
import {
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
  sessionMatchesStartTime,
  sortActivities,
  type StartTimeBucket,
} from "@/lib/activity-filters";
import { safeExternalUrl } from "@/lib/data";
import { TIME_OF_DAY_OPTIONS } from "@/lib/filter-options";
import {
  campTypeNameFromActivityName,
  formatOrganizationAgeRange,
} from "@/lib/organization-profiles";
import {
  closedCardStartTimeSummary,
  collectSessionDays,
  earliestSessionSortKey,
  formatPriceWithFrequency,
  minPriceAmount,
  programCardDateLabel,
} from "@/lib/session-display";
import {
  DAYS_OF_WEEK,
  formatDayRange,
  normalizePrimaryCategory,
  sessionRunsOnDay,
  type DayOfWeek,
} from "@/lib/taxonomy";
import type { EnrichedActivity, Session } from "@/types";

interface Props {
  organizationName: string;
  afterschool: EnrichedActivity[];
  programs: EnrichedActivity[];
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

/**
 * Events and similar one-off / dated listings — Workshops, Performances,
 * Birthday Parties, Open Play — browse better in calendar order than by age.
 */
function isDateOrderedProgramType(activityTypeKey: string): boolean {
  const lower = activityTypeKey.toLowerCase();
  return (
    lower.includes("event") ||
    lower.includes("workshop") ||
    lower.includes("performance") ||
    lower.includes("birthday") ||
    lower.includes("open play") ||
    lower.includes("playspace") ||
    lower.includes("drop-in") ||
    lower.includes("exhibit")
  );
}

function compareNullableAsc(a: number | null, b: number | null): number {
  if (a === null && b === null) return 0;
  if (a === null) return 1;
  if (b === null) return -1;
  return a - b;
}

function compareActivityNames(a: EnrichedActivity, b: EnrichedActivity): number {
  return (a["Activity Name"] ?? "").localeCompare(
    b["Activity Name"] ?? "",
    "en",
    { sensitivity: "base", numeric: true }
  );
}

/** Chronological by earliest session/event date; undated last; then name. */
function sortActivitiesBySessionDate(
  activities: EnrichedActivity[]
): EnrichedActivity[] {
  const keyed = activities.map((activity) => ({
    activity,
    dateKey: earliestSessionSortKey(activity.sessions ?? []),
  }));
  keyed.sort((a, b) => {
    const cmp = compareNullableAsc(a.dateKey, b.dateKey);
    return cmp !== 0 ? cmp : compareActivityNames(a.activity, b.activity);
  });
  return keyed.map((k) => k.activity);
}

function sortProgramBucket(
  activities: EnrichedActivity[],
  activityTypeKey: string
): EnrichedActivity[] {
  if (activities.length <= 1) return activities;
  if (isDateOrderedProgramType(activityTypeKey)) {
    return sortActivitiesBySessionDate(activities);
  }
  return sortActivities(activities, "age-asc");
}

function cardAgeBounds(card: ProgramCardModel): {
  min: number | null;
  max: number | null;
} {
  if (card.kind === "activity") {
    return ageBoundsForActivities([card.activity]);
  }
  return ageBoundsForActivities(card.group.activities);
}

function compareProgramCardsByAge(
  a: ProgramCardModel,
  b: ProgramCardModel
): number {
  const boundsA = cardAgeBounds(a);
  const boundsB = cardAgeBounds(b);
  const minCmp = compareNullableAsc(boundsA.min, boundsB.min);
  if (minCmp !== 0) return minCmp;
  const maxCmp = compareNullableAsc(boundsA.max, boundsB.max);
  if (maxCmp !== 0) return maxCmp;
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
    const withFreq = formatPriceWithFrequency(sessions);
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
    href: `/activities/${activity["Activity ID"]}`,
    regUrl: safeExternalUrl(activity["Registration URL"]),
  }));

  return {
    typeName,
    activities: sorted,
    variants,
    ageLabel: formatOrganizationAgeRange(min, max),
    priceSummary,
    href: `/activities/${sorted[0]?.["Activity ID"]}`,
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
    .sort(compareProgramCardsByAge);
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
    const activities = sortProgramBucket(typeBuckets.get(key) ?? [], key);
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
    const sortedAfterschool = sortActivities(afterschool, "age-asc");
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

interface ProgramCardTheme {
  label: string;
  stripe: string;
  pillBg: string;
  pillText: string;
  linkText: string;
  icon: HandDrawnIconName;
}

function programCardTheme(activityType: string | null | undefined): ProgramCardTheme {
  const trimmed = activityType?.trim() || "";
  const lower = trimmed.toLowerCase();

  if (lower.includes("school break") || lower.includes("holiday camp")) {
    return {
      label: "School break camp",
      stripe: "#FFC7A4",
      pillBg: "#FEE0CC",
      pillText: "#973600",
      linkText: "#973600",
      icon: "flag",
    };
  }
  if (lower.includes("summer camp")) {
    return {
      label: "Summer camp",
      stripe: "#7FD6B8",
      pillBg: "#D5EFE8",
      pillText: "#216B61",
      linkText: "#216B61",
      icon: "sun",
    };
  }
  if (lower.includes("camp")) {
    return {
      label: trimmed || "Camp",
      stripe: "#7FD6B8",
      pillBg: "#D5EFE8",
      pillText: "#216B61",
      linkText: "#216B61",
      icon: "flag",
    };
  }
  if (lower.includes("birthday")) {
    return {
      label: "Birthday party",
      stripe: "#EAAFB1",
      pillBg: "#F4D5D4",
      pillText: "#964043",
      linkText: "#964043",
      icon: "cake",
    };
  }
  if (lower.includes("afterschool")) {
    return {
      label: "Afterschool",
      stripe: "#B4CE84",
      pillBg: "#DFE8C9",
      pillText: "#496421",
      linkText: "#496421",
      icon: "wand",
    };
  }
  if (lower.includes("open play") || lower.includes("playspace")) {
    return {
      label: "Open play",
      stripe: "#99D1D5",
      pillBg: "#D6E8E8",
      pillText: "#26606B",
      linkText: "#26606B",
      icon: "smiley",
    };
  }
  if (lower.includes("drop-in") || lower.includes("drop in")) {
    return {
      label: "Drop-in class",
      stripe: "#99D1D5",
      pillBg: "#D6E8E8",
      pillText: "#26606B",
      linkText: "#26606B",
      icon: "smiley",
    };
  }
  if (
    lower.includes("event") ||
    lower.includes("workshop") ||
    lower.includes("performance") ||
    lower.includes("exhibit")
  ) {
    return {
      label: trimmed || "Event",
      stripe: "#F5C76A",
      pillBg: "#FFEEAE",
      pillText: "#885A13",
      linkText: "#885A13",
      icon: "calendar",
    };
  }
  if (lower.includes("team") || lower.includes("league")) {
    return {
      label: "Team / League",
      stripe: "#99C9D1",
      pillBg: "#D6E8E8",
      pillText: "#26606B",
      linkText: "#26606B",
      icon: "flag",
    };
  }
  if (lower.includes("private")) {
    return {
      label: "Private lesson",
      stripe: "#D1B5BC",
      pillBg: "#E9DEDD",
      pillText: "#65424A",
      linkText: "#65424A",
      icon: "star",
    };
  }
  if (lower === "class" || lower === "classes" || lower.includes("weekly")) {
    return {
      label: "Weekly class",
      stripe: "#C9A7CE",
      pillBg: "#E8DBE4",
      pillText: "#632668",
      linkText: "#632668",
      icon: "star",
    };
  }
  return {
    label: trimmed || "Program",
    stripe: "#C9A7CE",
    pillBg: "#E8DBE4",
    pillText: "#632668",
    linkText: "#632668",
    icon: "star",
  };
}

/**
 * Compact schedule line for program cards: prefers concrete dates + time
 * (e.g. "Jan 18 – Mar 26 · 9am"), falling back to recurring days + start time
 * (e.g. "Wednesdays · 5pm" or "Mon–Fri").
 */
function programCardScheduleLabel(sessions: Session[]): string | null {
  const dated = programCardDateLabel(sessions);
  if (dated) return dated;

  const days = collectSessionDays(sessions);
  const { singleStartTime } = closedCardStartTimeSummary(sessions);
  if (days.length === 1) {
    const pluralDay = `${days[0]}s`;
    return singleStartTime ? `${pluralDay} · ${singleStartTime}` : pluralDay;
  }
  const dayRange = formatDayRange(days);
  if (dayRange) {
    return singleStartTime ? `${dayRange} · ${singleStartTime}` : dayRange;
  }
  return singleStartTime;
}

function splitPriceParts(raw: string): { main: string; unit: string | null } {
  const slashIdx = raw.indexOf("/");
  if (slashIdx <= 0) return { main: raw, unit: null };
  return {
    main: raw.slice(0, slashIdx).trim(),
    unit: `/${raw.slice(slashIdx + 1).trim()}`,
  };
}

function ProgramPriceLabel({ priceLabel }: { priceLabel: string }) {
  if (priceLabel === "Pricing varies") {
    return (
      <span className="text-[12.5px] font-semibold text-[#6B6578]">
        See pricing
      </span>
    );
  }
  const { main, unit } = splitPriceParts(priceLabel);
  return (
    <span className="text-[14px] font-extrabold text-[#292336]">
      {main}
      {unit && (
        <span className="ml-0.5 text-[12px] font-medium text-[#6B6578]">
          {unit}
        </span>
      )}
    </span>
  );
}

function CardShell({
  stripe,
  children,
}: {
  stripe: string;
  children: ReactNode;
}) {
  return (
    <article className="sketch-card sketch-card-hover group relative flex h-full flex-col overflow-hidden bg-white transition">
      <span
        aria-hidden
        className="pointer-events-none absolute inset-y-0 left-0 w-[5px]"
        style={{ backgroundColor: stripe }}
      />
      <div className="flex flex-1 flex-col py-4 pl-5 pr-4">{children}</div>
    </article>
  );
}

function FeaturedProgramCard({ activity }: { activity: EnrichedActivity }) {
  const ageLabel = formatOrganizationAgeRange(
    activity["Age Minimum"],
    activity["Age Maximum"]
  );
  const href = `/activities/${activity["Activity ID"]}`;
  const priceLabel = formatActivityPrice(activity);
  const scheduleLabel = programCardScheduleLabel(activity.sessions ?? []);
  const theme = programCardTheme(activity["Activity Type"]);
  const primaryCategory = normalizePrimaryCategory(
    activity["Primary Category"]
  );

  return (
    <CardShell stripe={theme.stripe}>
      <div className="flex items-start justify-between gap-2.5">
        <div className="flex flex-wrap items-center gap-2">
          <span
            className="inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-bold"
            style={{
              backgroundColor: theme.pillBg,
              color: theme.pillText,
            }}
          >
            {theme.label}
          </span>
          {primaryCategory && (
            <span className="text-[11px] font-semibold text-[#6B6578]">
              {primaryCategory}
            </span>
          )}
        </div>
        <span
          className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg"
          style={{ backgroundColor: theme.pillBg }}
          aria-hidden
        >
          <HandDrawnIcon name={theme.icon} className="h-4 w-4" />
        </span>
      </div>

      <h3 className="mt-2 font-heading text-[15.5px] font-extrabold leading-snug text-[#292336]">
        <Link
          href={href}
          className="transition-colors hover:text-[#9B6512] hover:underline"
        >
          {activity["Activity Name"]}
        </Link>
      </h3>

      <div className="mt-2.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-[12.5px] font-medium text-[#5A5466]">
        {scheduleLabel && (
          <span className="inline-flex items-center gap-1.5">
            <HandDrawnIcon
              name="calendar"
              className="h-3.5 w-3.5 shrink-0 opacity-80"
            />
            <span>{scheduleLabel}</span>
          </span>
        )}
        <span className="inline-flex items-center gap-1.5">
          <HandDrawnIcon
            name="person"
            className="h-3.5 w-3.5 shrink-0 opacity-80"
          />
          <span>{ageLabel}</span>
        </span>
      </div>

      <div className="mt-auto flex items-baseline justify-between gap-3 pt-3.5">
        <ProgramPriceLabel priceLabel={priceLabel} />
        <Link
          href={href}
          className="inline-flex shrink-0 items-center gap-1 text-[13px] font-bold transition-opacity hover:opacity-80 hover:underline"
          style={{ color: theme.linkText }}
        >
          <span>View details</span>
          <span aria-hidden>→</span>
        </Link>
      </div>
    </CardShell>
  );
}

function CampTypeCard({ group }: { group: CampTypeGroup }) {
  const [expanded, setExpanded] = useState(false);
  const scheduleLabel = programCardScheduleLabel(
    group.activities.flatMap((activity) => activity.sessions ?? [])
  );
  const theme = programCardTheme(
    group.activities[0]?.["Activity Type"] ?? "Camp"
  );
  const primaryCategory = normalizePrimaryCategory(
    group.activities[0]?.["Primary Category"]
  );

  return (
    <CardShell stripe={theme.stripe}>
      <div className="flex items-start justify-between gap-2.5">
        <div className="flex flex-wrap items-center gap-2">
          <span
            className="inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-bold"
            style={{
              backgroundColor: theme.pillBg,
              color: theme.pillText,
            }}
          >
            {theme.label}
          </span>
          {primaryCategory && (
            <span className="text-[11px] font-semibold text-[#6B6578]">
              {primaryCategory}
            </span>
          )}
        </div>
        <span
          className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg"
          style={{ backgroundColor: theme.pillBg }}
          aria-hidden
        >
          <HandDrawnIcon name={theme.icon} className="h-4 w-4" />
        </span>
      </div>

      <h3 className="mt-2 font-heading text-[15.5px] font-extrabold leading-snug text-[#292336]">
        {group.typeName}
      </h3>

      <div className="mt-2.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-[12.5px] font-medium text-[#5A5466]">
        {scheduleLabel && (
          <span className="inline-flex items-center gap-1.5">
            <HandDrawnIcon
              name="calendar"
              className="h-3.5 w-3.5 shrink-0 opacity-80"
            />
            <span>{scheduleLabel}</span>
          </span>
        )}
        <span className="inline-flex items-center gap-1.5">
          <HandDrawnIcon
            name="person"
            className="h-3.5 w-3.5 shrink-0 opacity-80"
          />
          <span>{group.ageLabel}</span>
        </span>
        <span className="text-[12px] font-semibold text-[#6B6578]">
          {group.variants.length} schedule
          {group.variants.length === 1 ? "" : "s"}
        </span>
      </div>

      <div className="mt-auto flex items-baseline justify-between gap-3 pt-3.5">
        <ProgramPriceLabel priceLabel={group.priceSummary} />
        <button
          type="button"
          onClick={() => setExpanded((value) => !value)}
          className="inline-flex shrink-0 items-center gap-1 text-[13px] font-bold transition-opacity hover:opacity-80 hover:underline"
          style={{ color: theme.linkText }}
          aria-expanded={expanded}
        >
          <span>{expanded ? "Hide schedules" : "View schedules"}</span>
          <ChevronDown
            className={`h-3.5 w-3.5 transition-transform ${
              expanded ? "rotate-180" : ""
            }`}
            aria-hidden
          />
        </button>
      </div>

      {expanded && (
        <ul className="mt-3 space-y-2 sketch-border-t pt-3">
          {group.variants.map((variant) => (
            <li
              key={variant.activity["Activity ID"]}
              className="sketch-logo-box flex items-center gap-3 bg-[#FBF9F6] px-3 py-2.5"
            >
              <div className="min-w-0 flex-1">
                <p className="text-[13px] font-semibold text-[#292336]">
                  {variant.label}
                </p>
                <p className="mt-0.5 text-[12px] font-medium text-[#5A5466]">
                  {variant.priceLabel}
                </p>
              </div>
              <div className="flex shrink-0 items-center gap-1.5">
                {variant.regUrl && (
                  <a
                    href={variant.regUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={`Register for ${group.typeName} ${variant.label}`}
                    className="inline-flex h-8 w-8 shrink-0 aspect-square items-center justify-center rounded-full border border-[#EAE1D4]/70 text-[#26606B] transition hover:border-[#D6C8B4]/85 hover:bg-white"
                  >
                    <HandDrawnIcon name="external-link" className="h-3.5 w-3.5" />
                  </a>
                )}
                <Link
                  href={variant.href}
                  aria-label={`View ${group.typeName} ${variant.label}`}
                  className="inline-flex h-8 w-8 shrink-0 aspect-square items-center justify-center rounded-full bg-[#292336] text-white transition hover:bg-[#3A324B]"
                >
                  <HandDrawnIcon name="arrow-right" className="h-3.5 w-3.5" inverted />
                </Link>
              </div>
            </li>
          ))}
        </ul>
      )}
    </CardShell>
  );
}

type ProgramFilterMenuId = "age" | "day" | "time" | "category";

const PROGRAM_AGE_OPTIONS = Array.from({ length: 19 }, (_, idx) => idx);

const PROGRAM_TIME_OPTIONS = TIME_OF_DAY_OPTIONS.map((option) =>
  option.id === "afterschool" ? { ...option, label: "Afternoon" } : option
);

function formatAgeOption(age: number): string {
  return age === 0 ? "Under 1" : String(age);
}

function formatAgeChipLabel(ages: number[]): string {
  if (ages.length === 0) return "Age";
  if (ages.length === 1) {
    return ages[0] === 0 ? "Under 1" : `Age ${ages[0]}`;
  }
  return `${ages.length} ages`;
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
            : "border-[#EAE1D4]/70 hover:border-[#D6C8B4]/85"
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

export default function OrganizationActivitiesSection({
  organizationName,
  afterschool,
  programs,
}: Props) {
  const baseId = useId();
  const filterBarRef = useRef<HTMLDivElement>(null);
  const tabs = useMemo(
    () => buildTabs(afterschool, programs),
    [afterschool, programs]
  );
  const [activeTabId, setActiveTabId] = useState<string | null>(null);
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

  const activeTab =
    tabs.find((tab) => tab.id === (activeTabId ?? tabs[0]?.id)) ?? tabs[0];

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
                  : "sketch-pill bg-white text-[#292336] hover:bg-[#FAF7F2]"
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
                className="inline-flex items-center gap-1 text-xs font-bold text-[#292336] transition-colors hover:text-[#9B6512]"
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
                            : "border-[#EAE1D4]/70 bg-white text-[#292336] hover:border-[#D6C8B4]/85"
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
                            : "border-[#EAE1D4]/70 bg-white text-[#292336] hover:border-[#D6C8B4]/85"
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
                            : "border-[#EAE1D4]/70 bg-white text-[#292336] hover:border-[#D6C8B4]/85"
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
                              : "border-[#EAE1D4]/70 bg-white text-[#292336] hover:border-[#D6C8B4]/85"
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
                className="inline-flex items-center gap-1 rounded-full px-3 py-2 text-xs font-bold text-[#6F687B] transition hover:bg-white hover:text-[#292336]"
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
              className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-[#292336] px-4 py-2 text-xs font-bold text-white transition hover:bg-[#3A324B]"
            >
              Clear filters
            </button>
          </div>
        ) : (
          <>
            <div className="relative -mx-4 overflow-hidden md:hidden">
              <ul
                className="no-scrollbar flex flex-nowrap items-stretch gap-3.5 overflow-x-auto px-4 pb-1.5 pt-0.5 scroll-px-4 snap-x snap-proximity"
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
                        href={`/activities/${activity["Activity ID"]}`}
                        orgName={organizationName}
                        category={displayPrimaryCategory(
                          activity["Primary Category"]
                        )}
                        imageSrc={media.src}
                        imageFit={media.fit}
                        imageAlt={media.alt}
                        textFallback={media.textFallback}
                        secondaryMeta={activitySquareMeta(activity, "schedule")}
                        variant="rail"
                        sizes={MOBILE_RAIL_IMAGE_SIZES}
                      />
                    </li>
                  );
                })}
              </ul>
              {filteredCards.length > 1 && (
                <div
                  className="pointer-events-none absolute inset-y-0 right-0 w-7 bg-gradient-to-l from-[#FDFBF7]/90 via-[#FDFBF7]/35 to-transparent"
                  aria-hidden
                />
              )}
            </div>

            <div className="hidden gap-3.5 md:grid md:grid-cols-2">
              {filteredCards.map((card) =>
                card.kind === "camp-group" ? (
                  <CampTypeCard
                    key={`camp:${card.group.typeName}`}
                    group={card.group}
                  />
                ) : (
                  <FeaturedProgramCard
                    key={card.activity["Activity ID"]}
                    activity={card.activity}
                  />
                )
              )}
            </div>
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
            />
          );
        })()}

        {afterschool.length > 0 && activeTab.id !== "afterschool" && (
          <div className="mt-4">
            <Link
              href={browseAllHref}
              className="inline-flex items-center gap-1 text-sm font-bold text-[#292336] transition-colors hover:text-[#9B6512]"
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
