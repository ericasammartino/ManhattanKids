"use client";

import { useMemo, useState, type ReactNode } from "react";
import Link from "next/link";
import {
  ArrowRight,
  ArrowUpRight,
  Cake,
  CalendarDays,
  ChevronDown,
  DoorOpen,
  Layers,
  Sparkles,
  Tent,
  type LucideIcon,
} from "lucide-react";
import { sortActivities } from "@/lib/activity-filters";
import { safeExternalUrl } from "@/lib/data";
import {
  campTypeNameFromActivityName,
  formatOrganizationAgeRange,
} from "@/lib/organization-profiles";
import {
  earliestSessionSortKey,
  formatPriceWithFrequency,
  minPriceAmount,
  programCardDateLabel,
} from "@/lib/session-display";
import type { EnrichedActivity } from "@/types";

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

function programTypeIcon(activityType: string | null | undefined): LucideIcon {
  const lower = (activityType ?? "").toLowerCase();
  if (lower.includes("camp")) return Tent;
  if (lower.includes("birthday")) return Cake;
  if (lower.includes("open play") || lower.includes("play")) return DoorOpen;
  if (lower.includes("event")) return CalendarDays;
  if (lower.includes("class") || lower.includes("lesson")) return Sparkles;
  if (lower.includes("afterschool") || lower.includes("program")) return Layers;
  return Sparkles;
}

function ProgramTypeIconBadge({
  activityType,
}: {
  activityType: string | null | undefined;
}) {
  const Icon = programTypeIcon(activityType);
  return (
    <span
      className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#FFF2D6] text-[#B86E08]"
      aria-hidden
    >
      <Icon className="h-4 w-4" />
    </span>
  );
}

function CardShell({ children }: { children: ReactNode }) {
  return (
    <article className="group flex h-full flex-col overflow-hidden rounded-2xl border border-[#E8E1D5] bg-white p-4 shadow-[0_2px_10px_rgba(29,43,75,0.03)] transition hover:border-[#D6CBB8] hover:shadow-[0_8px_22px_rgba(29,43,75,0.07)]">
      {children}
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
  const dateLabel = programCardDateLabel(activity.sessions ?? []);

  return (
    <CardShell>
      <div className="flex items-start gap-3">
        <ProgramTypeIconBadge activityType={activity["Activity Type"]} />
        <div className="min-w-0 flex-1">
          {dateLabel && (
            <p className="text-[12px] font-bold tracking-wide text-[#B86E08]">
              {dateLabel}
            </p>
          )}
          <h3
            className={`font-heading text-[15px] font-extrabold leading-snug text-[#1D2B4B] ${
              dateLabel ? "mt-1" : ""
            }`}
          >
            <Link href={href} className="transition-colors hover:text-[#B86E08]">
              {activity["Activity Name"]}
            </Link>
          </h3>
        </div>
      </div>

      <div className="mt-auto flex items-end justify-between gap-2 pt-3">
        <div className="flex min-w-0 flex-wrap items-center gap-1.5">
          <span className="inline-flex rounded-full border border-[#E8E1D5] bg-[#FAF7F2] px-2.5 py-0.5 text-[11px] font-bold text-[#5A5466]">
            {ageLabel}
          </span>
          {priceLabel !== "Pricing varies" && (
            <span className="text-[11px] font-semibold text-[#1D2B4B]">
              {priceLabel}
            </span>
          )}
        </div>
        <Link
          href={href}
          aria-label={`View ${activity["Activity Name"]}`}
          className="inline-flex h-8 w-8 shrink-0 aspect-square items-center justify-center rounded-full bg-[#1D2B4B] text-white transition hover:bg-[#273A63]"
        >
          <ArrowRight className="h-3.5 w-3.5" aria-hidden />
        </Link>
      </div>
    </CardShell>
  );
}

function CampTypeCard({ group }: { group: CampTypeGroup }) {
  const [expanded, setExpanded] = useState(false);
  const dateLabel = programCardDateLabel(
    group.activities.flatMap((activity) => activity.sessions ?? [])
  );

  return (
    <CardShell>
      <div className="flex items-start gap-3">
        <ProgramTypeIconBadge activityType="Camp" />
        <div className="min-w-0 flex-1">
          {dateLabel && (
            <p className="text-[12px] font-bold tracking-wide text-[#B86E08]">
              {dateLabel}
            </p>
          )}
          <h3
            className={`font-heading text-[15px] font-extrabold leading-snug text-[#1D2B4B] ${
              dateLabel ? "mt-1" : ""
            }`}
          >
            {group.typeName}
          </h3>
        </div>
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-1.5">
        <span className="inline-flex rounded-full border border-[#E8E1D5] bg-[#FAF7F2] px-2.5 py-0.5 text-[11px] font-bold text-[#5A5466]">
          {group.ageLabel}
        </span>
        <span className="text-[11px] font-semibold text-[#1D2B4B]">
          {group.priceSummary}
        </span>
        <span className="text-[11px] font-semibold text-[#8A8494]">
          · {group.variants.length} schedule
          {group.variants.length === 1 ? "" : "s"}
        </span>
      </div>

      <div className="mt-3">
        <button
          type="button"
          onClick={() => setExpanded((value) => !value)}
          className="inline-flex items-center gap-1 text-xs font-bold text-[#3B6EA5] transition-colors hover:text-[#1D2B4B] hover:underline"
          aria-expanded={expanded}
        >
          <span>
            {expanded ? "Hide" : "View"} schedules &amp; costs
          </span>
          <ChevronDown
            className={`h-3.5 w-3.5 transition-transform ${
              expanded ? "rotate-180" : ""
            }`}
            aria-hidden
          />
        </button>
      </div>

      {expanded && (
        <ul className="mt-3 space-y-2 border-t border-[#EFE9DF] pt-3">
          {group.variants.map((variant) => (
            <li
              key={variant.activity["Activity ID"]}
              className="flex items-center gap-3 rounded-xl border border-[#E8E2D8] bg-[#FBF9F6] px-3 py-2.5"
            >
              <div className="min-w-0 flex-1">
                <p className="text-[13px] font-semibold text-[#1D2B4B]">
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
                    className="inline-flex h-8 w-8 shrink-0 aspect-square items-center justify-center rounded-full border border-[#E8E1D5] text-[#3B6EA5] transition hover:border-[#C5BBA8] hover:bg-white"
                  >
                    <ArrowUpRight className="h-3.5 w-3.5" aria-hidden />
                  </a>
                )}
                <Link
                  href={variant.href}
                  aria-label={`View ${group.typeName} ${variant.label}`}
                  className="inline-flex h-8 w-8 shrink-0 aspect-square items-center justify-center rounded-full bg-[#1D2B4B] text-white transition hover:bg-[#273A63]"
                >
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden />
                </Link>
              </div>
            </li>
          ))}
        </ul>
      )}
    </CardShell>
  );
}

export default function OrganizationActivitiesSection({
  organizationName,
  afterschool,
  programs,
}: Props) {
  const tabs = useMemo(
    () => buildTabs(afterschool, programs),
    [afterschool, programs]
  );
  const [activeTabId, setActiveTabId] = useState<string | null>(null);

  if (tabs.length === 0) return null;

  const activeTab =
    tabs.find((tab) => tab.id === (activeTabId ?? tabs[0]?.id)) ?? tabs[0];
  const listingCount = afterschool.length + programs.length;
  const browseAllHref = `/?q=${encodeURIComponent(organizationName)}`;

  return (
    <section className="rounded-[1.5rem] border border-[#E8E1D5] bg-white p-5 shadow-[0_4px_18px_rgba(29,43,75,0.04)] sm:p-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="font-heading text-lg font-extrabold tracking-tight text-[#1D2B4B] sm:text-xl">
            Programs
          </h2>
          <p className="mt-1 text-sm text-[#5A5466]">
            {listingCount} listing{listingCount === 1 ? "" : "s"} on Little City Life
          </p>
        </div>
      </div>

      <div
        role="tablist"
        aria-label="Program types"
        className="mt-4 flex flex-wrap gap-2"
      >
        {tabs.map((tab) => {
          const selected = tab.id === activeTab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={selected}
              onClick={() => setActiveTabId(tab.id)}
              className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-bold transition ${
                selected
                  ? "bg-[#1D2B4B] text-white shadow-[0_4px_12px_rgba(29,43,75,0.18)]"
                  : "border border-[#E8E1D5] bg-[#FAF7F2] text-[#1D2B4B] hover:border-[#D0C5B2] hover:bg-white"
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
                  selected ? "text-[#F6B346]" : "text-[#8A8494]"
                }`}
              >
                {tab.cards.length}
              </span>
            </button>
          );
        })}
      </div>

      <div className="mt-5">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h3 className="font-heading text-sm font-bold text-[#1D2B4B]">
            {activeTab.label}
          </h3>
          {afterschool.length > 0 && activeTab.id === "afterschool" && (
            <Link
              href={browseAllHref}
              className="inline-flex items-center gap-1 text-xs font-bold text-[#1D2B4B] transition-colors hover:text-[#B86E08]"
            >
              <span>
                View all {afterschool.length} afterschool program
                {afterschool.length === 1 ? "" : "s"}
              </span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden />
            </Link>
          )}
        </div>

        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 xl:grid-cols-3">
          {activeTab.cards.map((card) =>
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

        {afterschool.length > 0 && activeTab.id !== "afterschool" && (
          <div className="mt-4">
            <Link
              href={browseAllHref}
              className="inline-flex items-center gap-1 text-sm font-bold text-[#1D2B4B] transition-colors hover:text-[#B86E08]"
            >
              <span>
                View all {afterschool.length} afterschool program
                {afterschool.length === 1 ? "" : "s"}
              </span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden />
            </Link>
          </div>
        )}
      </div>
    </section>
  );
}
