"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { ChevronDown, ChevronRight } from "lucide-react";
import HandDrawnIcon from "@/components/HandDrawnIcon";
import OrgLogoMark from "@/components/OrgLogoMark";
import { logoForOrganization } from "@/data/org-logos";
import { formatOrganizationAgeRange } from "@/lib/organization-profiles";
import { normalizeRegistrationLabel } from "@/lib/registration";
import { formatPriceWithFrequency } from "@/lib/session-display";
import { safeImageUrl } from "@/lib/url";
import {
  formatListingStartTime,
  listingHasPassed,
  nyClock,
} from "@/lib/listing-clock";
import {
  buildUpcomingEventDayChips,
  filterUpcomingEventsByDay,
  upcomingEventDateParts,
  type UpcomingEventItem,
} from "@/lib/upcoming-events";
import {
  groupWeekListings,
  weekGroupAgeLabel,
  weekGroupIsAllDayDropIn,
  weekGroupPriceLabel,
  weekGroupTimeBounds,
  type WeekListGroup,
} from "@/lib/week-list-groups";

type Props = {
  events: UpcomingEventItem[];
  previewCount?: number;
  calendarLinkHref?: string;
  /** Show every listing for the selected day. Used on the full week page. */
  showAll?: boolean;
  /** Drop listings whose end time has already passed. Used on the home page. */
  hidePast?: boolean;
  initialSortKey?: number | null;
  heading?: string;
  headingId?: string;
  showCalendarLink?: boolean;
  /** When set, day chips are exactly these YYYYMMDD keys, even if a day is empty. */
  daySortKeys?: number[];
  tablistLabel?: string;
  /** Path used when a selected day is written to the URL on full-list pages. */
  listPath?: string;
  subheading?: string;
  headingAs?: "h1" | "h2";
  /** Weekend page filter between timed listings and all-day drop-ins. */
  showKindFilter?: boolean;
  initialKind?: "timed" | "all-day" | null;
};

type WeekendKind = "timed" | "all-day";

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
    matched.length > 0 ? matched : sessions
  );
  return label === "Pricing varies" ? null : label;
}

function dayPillLabel(sortKey: number, isToday: boolean): string {
  const parts = upcomingEventDateParts(sortKey);
  if (!parts) return String(sortKey);
  const weekday = parts.weekday.toUpperCase();
  if (isToday) return `TODAY ${weekday} ${parts.day}`;
  return `${weekday} ${parts.day}`;
}

function groupHasPassed(
  group: WeekListGroup,
  clock: ReturnType<typeof nyClock>
): boolean {
  return group.items.every((item) => listingHasPassed(item, clock));
}

export default function HomeWeekList({
  events,
  previewCount = 6,
  calendarLinkHref = "/week",
  showAll = false,
  hidePast = false,
  initialSortKey = null,
  heading = "This week on the UWS",
  headingId = "home-week-heading",
  showCalendarLink = true,
  daySortKeys,
  tablistLabel = "This week",
  listPath = "/week",
  subheading,
  headingAs = "h2",
  showKindFilter = false,
  initialKind = null,
}: Props) {
  const [selectedSortKey, setSelectedSortKey] = useState<number | null>(
    initialSortKey
  );
  const [kind, setKind] = useState<WeekendKind | null>(initialKind);
  const [clock, setClock] = useState(() => nyClock());
  const [expandedKey, setExpandedKey] = useState<string | null>(null);
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    const tick = () => setClock(nyClock());
    tick();
    const id = window.setInterval(tick, 60_000);
    return () => window.clearInterval(id);
  }, []);

  const listed = useMemo(() => {
    if (!hidePast) return events;
    return events.filter((item) => !listingHasPassed(item, clock));
  }, [events, hidePast, clock]);

  const dayChips = useMemo(() => {
    if (!daySortKeys || daySortKeys.length === 0) {
      return buildUpcomingEventDayChips(listed);
    }
    const counts = new Map<number, number>();
    for (const item of listed) {
      counts.set(item.sortKey, (counts.get(item.sortKey) ?? 0) + 1);
    }
    return daySortKeys.flatMap((sortKey) => {
      const parts = upcomingEventDateParts(sortKey);
      if (!parts) return [];
      return [
        {
          sortKey,
          iso: String(sortKey),
          weekday: parts.weekday.toUpperCase(),
          day: parts.day,
          eventCount: counts.get(sortKey) ?? 0,
        },
      ];
    });
  }, [listed, daySortKeys]);
  const selectedIsInWeek =
    selectedSortKey != null &&
    dayChips.some((chip) => chip.sortKey === selectedSortKey);
  const todayChip = dayChips.find((chip) => chip.sortKey === clock.sortKey);
  const activeSortKey = selectedIsInWeek
    ? selectedSortKey
    : (todayChip?.sortKey ?? dayChips[0]?.sortKey ?? null);
  const dayEvents = useMemo(() => {
    if (activeSortKey === null) return [];
    return filterUpcomingEventsByDay(listed, activeSortKey);
  }, [listed, activeSortKey]);
  const dayGroups = useMemo(() => groupWeekListings(dayEvents), [dayEvents]);
  const timedGroups = useMemo(
    () => dayGroups.filter((group) => !weekGroupIsAllDayDropIn(group)),
    [dayGroups]
  );
  const allDayGroups = useMemo(
    () => dayGroups.filter((group) => weekGroupIsAllDayDropIn(group)),
    [dayGroups]
  );

  const showTimed = !showKindFilter || kind !== "all-day";
  const showAllDay = !showKindFilter || kind !== "timed";
  const visibleTimed = !showTimed
    ? []
    : showAll
      ? timedGroups
      : timedGroups.slice(0, previewCount);
  const visibleAllDay = !showAllDay
    ? []
    : showAll
      ? allDayGroups
      : allDayGroups.slice(0, previewCount);
  const todayKey = clock.sortKey;
  const activeParts =
    activeSortKey != null ? upcomingEventDateParts(activeSortKey) : null;
  const seeAllParams = new URLSearchParams();
  if (activeSortKey != null) seeAllParams.set("day", String(activeSortKey));
  const seeAllQuery = seeAllParams.toString();
  const seeAllHref = seeAllQuery ? `${listPath}?${seeAllQuery}` : listPath;
  const seeAllDayLabel =
    activeSortKey != null && activeSortKey === todayKey
      ? "today"
      : activeParts
        ? `${activeParts.weekday}, ${activeParts.month} ${activeParts.day}`
        : "this day";
  const activeDayAria = activeParts
    ? `${activeParts.weekday}, ${activeParts.month} ${activeParts.day}`
    : "selected day";

  useEffect(() => {
    setExpandedKey(null);
  }, [activeSortKey]);

  useEffect(() => {
    if (!showAll) return;
    const params = new URLSearchParams();
    if (activeSortKey != null) params.set("day", String(activeSortKey));
    if (showKindFilter && kind) params.set("kind", kind);
    const next = params.toString();
    const current = window.location.search.replace(/^\?/, "");
    if (next === current) return;
    router.replace(next ? `${pathname}?${next}` : pathname, { scroll: false });
  }, [showAll, activeSortKey, kind, showKindFilter, pathname, router]);

  if (
    events.length === 0 &&
    listed.length === 0 &&
    (!daySortKeys || daySortKeys.length === 0)
  ) {
    return null;
  }

  return (
    <section
      className="mx-auto max-w-6xl px-5 md:px-6"
      aria-labelledby={headingId}
    >
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          {headingAs === "h1" ? (
            <h1
              id={headingId}
              className="font-heading text-3xl font-extrabold tracking-tight text-[#1D2B4B] sm:text-4xl"
            >
              {heading}
            </h1>
          ) : (
            <h2
              id={headingId}
              className="font-heading text-[1.65rem] font-extrabold tracking-tight text-[#1D2B4B] sm:text-[1.85rem]"
            >
              {heading}
            </h2>
          )}
          {subheading ? (
            <p className="mt-2 max-w-2xl text-[15px] leading-relaxed text-[#5A5466]">
              {subheading}
            </p>
          ) : null}
        </div>
        {showCalendarLink ? (
          <Link
            href={calendarLinkHref}
            className="inline-flex items-center gap-1.5 text-[13px] font-bold text-[#1D2B4B] transition-colors hover:text-[#B85B2D]"
          >
            View full calendar
            <HandDrawnIcon name="arrow-right" className="h-4 w-4 shrink-0" />
          </Link>
        ) : null}
      </div>

      <div
        className={`mt-4 flex gap-2 overflow-x-auto pb-1 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden ${
          showAll
            ? "sticky top-[4.75rem] z-20 -mx-5 bg-background/95 px-5 py-2 backdrop-blur md:top-[5.25rem] md:-mx-6 md:px-6"
            : ""
        }`}
        role="tablist"
        aria-label={tablistLabel}
      >
        {dayChips.map((chip) => {
          const active = chip.sortKey === activeSortKey;
          const isToday = chip.sortKey === todayKey;
          return (
            <button
              key={chip.sortKey}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setSelectedSortKey(chip.sortKey)}
              className={`shrink-0 rounded-full border px-3.5 py-2 text-[12px] font-bold transition-colors sm:px-4 ${
                active
                  ? "border-[#1D2B4B] bg-[#1D2B4B] text-white"
                  : "border-[#E5E7EB] bg-white text-[#1D2B4B] hover:border-[#D6CBB8]"
              }`}
            >
              {dayPillLabel(chip.sortKey, isToday)}
            </button>
          );
        })}
      </div>

      {showKindFilter ? (
        <div className="mt-3 flex flex-wrap gap-2" role="group" aria-label="Listing type">
          {(
            [
              { id: "timed", label: "Timed events" },
              { id: "all-day", label: "All-day drop-in" },
            ] as const
          ).map((option) => {
            const active = kind === option.id;
            return (
              <button
                key={option.id}
                type="button"
                aria-pressed={active}
                onClick={() =>
                  setKind((current) => (current === option.id ? null : option.id))
                }
                className={`rounded-full border px-3.5 py-2 text-[12px] font-bold transition-colors sm:px-4 ${
                  active
                    ? "border-[#1D2B4B] bg-[#1D2B4B] text-white"
                    : "border-[#E5E7EB] bg-white text-[#1D2B4B] hover:border-[#D6CBB8]"
                }`}
              >
                {option.label}
              </button>
            );
          })}
        </div>
      ) : null}

      {dayGroups.length === 0 || (visibleTimed.length === 0 && visibleAllDay.length === 0) ? (
        <p className="mt-5 rounded-2xl border border-dashed border-[#E8E1D5] bg-[#FAF7F2] px-4 py-6 text-sm text-[#5A5466]">
          No upcoming listings on {activeDayAria}. Try another day or browse all
          activities.
        </p>
      ) : (
        <div className="mt-4 space-y-6">
          {visibleTimed.length > 0 && (
            <WeekGroupSection
              title="Timed"
              headingId="home-week-timed-heading"
              groups={visibleTimed}
              activeDayAria={activeDayAria}
              clock={clock}
              showAll={showAll}
              expandedKey={expandedKey}
              setExpandedKey={setExpandedKey}
              allDay={false}
            />
          )}
          {visibleAllDay.length > 0 && (
            <WeekGroupSection
              title="All-day drop-ins"
              headingId="home-week-all-day-heading"
              groups={visibleAllDay}
              activeDayAria={activeDayAria}
              clock={clock}
              showAll={showAll}
              expandedKey={expandedKey}
              setExpandedKey={setExpandedKey}
              allDay
            />
          )}
        </div>
      )}

      {!showAll && dayGroups.length > 0 && (
        <div className="mt-4 flex justify-center">
          <Link
            href={seeAllHref}
            className="inline-flex items-center gap-1.5 text-[13px] font-bold text-[#1D2B4B] transition-colors hover:text-[#B85B2D]"
          >
            See all {dayGroups.length}{" "}
            {dayGroups.length === 1 ? "activity" : "activities"} for{" "}
            {seeAllDayLabel}
            <HandDrawnIcon name="arrow-right" className="h-4 w-4 shrink-0" />
          </Link>
        </div>
      )}
    </section>
  );
}

function WeekGroupSection({
  title,
  headingId,
  groups,
  activeDayAria,
  clock,
  showAll,
  expandedKey,
  setExpandedKey,
  allDay,
}: {
  title: string;
  headingId: string;
  groups: WeekListGroup[];
  activeDayAria: string;
  clock: ReturnType<typeof nyClock>;
  showAll: boolean;
  expandedKey: string | null;
  setExpandedKey: (
    value: string | null | ((current: string | null) => string | null)
  ) => void;
  allDay: boolean;
}) {
  return (
    <section aria-labelledby={headingId}>
      <h3
        id={headingId}
        className="mb-2 text-[12px] font-extrabold uppercase tracking-[0.12em] text-[#8A8494]"
      >
        {title}
      </h3>
      <ul
        className="divide-y divide-[#EFE9DF] overflow-hidden rounded-2xl border border-[#E8E1D5] bg-white"
        aria-label={`${title} listings on ${activeDayAria}`}
      >
          {groups.map((group, index) => {
            const item = group.items[0]!;
            const activity = item.activity;
            const grouped = group.items.length > 1;
            const href = `/activities/${activity["Activity ID"]}`;
            const orgLabel = eventOrgLabel(item);
            const src =
              safeImageUrl(activity.organization?.["Logo URL"]) ??
              safeImageUrl(logoForOrganization(orgLabel));
            const bounds = weekGroupTimeBounds(group);
            const ageLabel = grouped
              ? weekGroupAgeLabel(group)
              : formatOrganizationAgeRange(
                  activity["Age Minimum"],
                  activity["Age Maximum"]
                );
            const priceLabel = grouped
              ? weekGroupPriceLabel(group)
              : eventPriceLabel(item);
            const registrationLabel = normalizeRegistrationLabel(
              activity["Registration Requirement"]
            );
            const crossStreets =
              activity.location?.["Cross Streets"]?.trim() || null;
            const passed = groupHasPassed(group, clock);
            const expanded = expandedKey === group.key;
            const timeLabel = allDay ? "All day" : formatListingStartTime(bounds);

            const summary = (
              <>
                <p className="w-[4.5rem] shrink-0 text-[12px] font-extrabold tabular-nums text-[#1D2B4B] sm:w-[5.25rem] sm:text-[13px]">
                  {timeLabel}
                </p>
                <div className="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-[#EFE9DF] bg-[#FAF7F2]">
                  <OrgLogoMark
                    src={src}
                    alt={orgLabel ? `${orgLabel} logo` : "Organization logo"}
                    textFallback={orgLabel}
                    isLogo={Boolean(src)}
                    className="max-h-8 max-w-[2.25rem] object-contain"
                    textClassName="text-[8px]"
                  />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[14px] font-extrabold text-[#1D2B4B]">
                    {group.title}
                  </p>
                  {(orgLabel || crossStreets) && (
                    <p className="truncate text-[12px] font-medium text-[#8A8494]">
                      {[orgLabel, crossStreets].filter(Boolean).join(" · ")}
                    </p>
                  )}
                  <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11.5px] font-semibold text-[#6B6578]">
                    {ageLabel !== "All ages" && (
                      <span className="inline-flex items-center gap-1">
                        <HandDrawnIcon name="person" className="h-3.5 w-3.5 shrink-0" />
                        {ageLabel}
                      </span>
                    )}
                    {priceLabel && <span>{priceLabel}</span>}
                    {registrationLabel && <span>{registrationLabel}</span>}
                    {grouped && (
                      <span>
                        {group.items.length} options
                      </span>
                    )}
                    {passed && showAll && <span>Ended</span>}
                  </div>
                </div>
                {grouped ? (
                  <ChevronDown
                    className={`h-4 w-4 shrink-0 text-[#C5BBA8] transition-transform ${
                      expanded ? "rotate-180" : ""
                    }`}
                    aria-hidden
                  />
                ) : (
                  <ChevronRight
                    className="h-4 w-4 shrink-0 text-[#C5BBA8]"
                    aria-hidden
                  />
                )}
              </>
            );

            return (
              <li
                key={group.key}
                className="animate-fade-up"
                style={{
                  animationDelay: `${30 + Math.min(index, 8) * 25}ms`,
                }}
              >
                {grouped ? (
                  <div className={passed && showAll ? "opacity-45" : ""}>
                    <button
                      type="button"
                      aria-expanded={expanded}
                      onClick={() =>
                        setExpandedKey((current) =>
                          current === group.key ? null : group.key
                        )
                      }
                      className="flex w-full items-center gap-3 px-3.5 py-3.5 text-left transition-colors hover:bg-[#FAF7F2] sm:gap-4 sm:px-5"
                    >
                      {summary}
                    </button>
                    {expanded && (
                      <ul className="border-t border-[#EFE9DF] bg-[#FCFBF8] px-3.5 py-2 sm:px-5">
                        {group.items.map((option) => {
                          const optionAge = formatOrganizationAgeRange(
                            option.activity["Age Minimum"],
                            option.activity["Age Maximum"]
                          );
                          const optionPrice = eventPriceLabel(option);
                          return (
                            <li key={`${option.activity["Activity ID"]}-${option.sessionId}`}>
                              <Link
                                href={`/activities/${option.activity["Activity ID"]}`}
                                className="flex items-center justify-between gap-3 rounded-xl px-2 py-2.5 transition-colors hover:bg-white"
                              >
                                <div className="min-w-0">
                                  <p className="truncate text-[13px] font-bold text-[#1D2B4B]">
                                    {option.activity["Activity Name"]}
                                  </p>
                                  <p className="mt-0.5 text-[11.5px] font-semibold text-[#6B6578]">
                                    {[
                                      optionAge !== "All ages" ? optionAge : null,
                                      optionPrice,
                                      allDay
                                        ? "All day"
                                        : formatListingStartTime(option),
                                    ]
                                      .filter(Boolean)
                                      .join(" · ")}
                                  </p>
                                </div>
                                <ChevronRight
                                  className="h-4 w-4 shrink-0 text-[#C5BBA8]"
                                  aria-hidden
                                />
                              </Link>
                            </li>
                          );
                        })}
                      </ul>
                    )}
                  </div>
                ) : (
                  <Link
                    href={href}
                    className={`flex items-center gap-3 px-3.5 py-3.5 transition-colors hover:bg-[#FAF7F2] sm:gap-4 sm:px-5 ${
                      passed && showAll ? "opacity-45" : ""
                    }`}
                  >
                    {summary}
                  </Link>
                )}
              </li>
            );
          })}
      </ul>
    </section>
  );
}
