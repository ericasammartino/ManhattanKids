"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { ChevronDown, ChevronRight } from "lucide-react";
import HandDrawnIcon from "@/components/HandDrawnIcon";
import ListingRail from "@/components/ListingRail";
import {
  DESKTOP_SQUARE_GRID_CLASS,
  DESKTOP_SQUARE_IMAGE_SIZES,
  HOME_SQUARE_RAIL_CARD_CLASS,
  HOME_SQUARE_RAIL_IMAGE_SIZES,
  HOME_SQUARE_RAIL_SCROLL_CLASS,
  HOME_SQUARE_RAIL_SEE_ALL_CLASS,
  MOBILE_RAIL_CARD_CLASS,
  MOBILE_RAIL_IMAGE_SIZES,
  MOBILE_RAIL_SEE_ALL_CLASS,
  MobileGroupOptionsSheet,
  MobileListingSquareCard,
  MobileRailSeeAllCard,
} from "@/components/MobileListingSquareCard";
import OrgLogoMark from "@/components/OrgLogoMark";
import { logoForOrganization } from "@/data/org-logos";
import {
  displayPrimaryCategory,
  resolveActivitySquareMedia,
} from "@/lib/activity-card-media";
import { formatOrganizationAgeRange } from "@/lib/organization-profiles";
import { normalizeRegistrationLabel } from "@/lib/registration";
import { dropInPriceOptions } from "@/lib/activity-detail";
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
  listingHref,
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
  /** Max square cards shown per subsection on mobile (defaults to previewCount). */
  mobilePreviewCount?: number;
  calendarLinkHref?: string;
  calendarLinkLabel?: string;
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
  /** Render mobile listings as square cards (< md). */
  mobileSquareCards?: boolean;
  /** Mobile square cards layout: 2-column grid or 280px horizontal scrollable rail. */
  mobileLayout?: "grid" | "rail";
  /** Homepage desktop: square cards in a 4-across rail instead of the list rows. */
  desktopSquareCards?: boolean;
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
    matched.length > 0 ? matched : sessions,
    dropInPriceOptions(item.activity)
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

function weekSeeAllTitle(count: number, allDay: boolean): string {
  if (allDay) {
    return count === 1 ? "See all 1 drop-in" : `See all ${count} drop-ins`;
  }
  return count === 1
    ? "See all 1 scheduled activity"
    : `See all ${count} scheduled activities`;
}

function weekSeeAllSubtitle(allDay: boolean, isToday: boolean): string {
  if (allDay) {
    return isToday
      ? "Open all day today, come anytime"
      : "Open all day, come anytime";
  }
  return isToday
    ? "Today's classes, story times & more"
    : "Classes, story times & more";
}

export default function HomeWeekList({
  events,
  previewCount = 6,
  mobilePreviewCount = previewCount,
  calendarLinkHref = "/calendar",
  calendarLinkLabel = "See all",
  showAll = false,
  hidePast = false,
  initialSortKey = null,
  heading = "This week on the UWS",
  headingId = "home-week-heading",
  showCalendarLink = true,
  daySortKeys,
  tablistLabel = "This week",
  subheading,
  headingAs = "h2",
  showKindFilter = false,
  initialKind = null,
  mobileSquareCards = false,
  mobileLayout = "grid",
  desktopSquareCards = false,
}: Props) {
  const [selectedSortKey, setSelectedSortKey] = useState<number | null>(
    initialSortKey
  );
  const [kind, setKind] = useState<WeekendKind | null>(initialKind);
  const [clock, setClock] = useState(() => nyClock());
  const [expandedKey, setExpandedKey] = useState<string | null>(null);
  const [mobileSheetKey, setMobileSheetKey] = useState<string | null>(null);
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
  const maxPreviewCount = Math.max(previewCount, mobilePreviewCount);
  const visibleTimed = useMemo(
    () =>
      !showTimed
        ? []
        : showAll
          ? timedGroups
          : timedGroups.slice(0, maxPreviewCount),
    [showTimed, showAll, timedGroups, maxPreviewCount]
  );
  const visibleAllDay = useMemo(
    () =>
      !showAllDay
        ? []
        : showAll
          ? allDayGroups
          : allDayGroups.slice(0, maxPreviewCount),
    [showAllDay, showAll, allDayGroups, maxPreviewCount]
  );
  const todayKey = clock.sortKey;
  const activeParts =
    activeSortKey != null ? upcomingEventDateParts(activeSortKey) : null;
  const isTodaySelected = activeSortKey != null && activeSortKey === todayKey;
  const seeAllHref =
    activeSortKey != null && !isTodaySelected
      ? `${calendarLinkHref}?day=${activeSortKey}`
      : calendarLinkHref;
  const activeDayAria = activeParts
    ? `${activeParts.weekday}, ${activeParts.month} ${activeParts.day}`
    : "selected day";

  const [prevActiveSortKey, setPrevActiveSortKey] = useState(activeSortKey);
  if (activeSortKey !== prevActiveSortKey) {
    setPrevActiveSortKey(activeSortKey);
    if (expandedKey !== null) setExpandedKey(null);
    if (mobileSheetKey !== null) setMobileSheetKey(null);
  }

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

  const activeMobileSheetGroup = useMemo(() => {
    if (!mobileSquareCards || !mobileSheetKey) return null;
    const timedHit = visibleTimed.find((group) => group.key === mobileSheetKey);
    if (timedHit) return { group: timedHit, allDay: false };
    const allDayHit = visibleAllDay.find((group) => group.key === mobileSheetKey);
    if (allDayHit) return { group: allDayHit, allDay: true };
    return null;
  }, [mobileSquareCards, mobileSheetKey, visibleTimed, visibleAllDay]);

  if (
    events.length === 0 &&
    listed.length === 0 &&
    (!daySortKeys || daySortKeys.length === 0)
  ) {
    return null;
  }

  const isGridSection = mobileSquareCards && mobileLayout === "grid";

  return (
    <section
      className={`mx-auto max-w-6xl md:px-6 ${
        isGridSection ? "px-2" : "px-5"
      }`}
      aria-labelledby={headingId}
    >
      <div className="flex items-end justify-between gap-3">
        <div className="min-w-0">
          {headingAs === "h1" ? (
            <h1
              id={headingId}
              className="font-heading text-3xl font-extrabold tracking-tight text-[#292336] sm:text-4xl"
            >
              {heading}
            </h1>
          ) : (
            <h2
              id={headingId}
              className="font-heading text-[1.35rem] font-extrabold leading-tight tracking-tight text-[#292336] sm:text-[1.85rem]"
            >
              <Link
                href={seeAllHref}
                className="text-inherit transition-colors hover:text-[#292336] hover:underline hover:decoration-[#4DA6B5] hover:decoration-2"
              >
                <span className="sketch-underline">{heading}</span>
              </Link>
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
            href={seeAllHref}
            className="inline-flex shrink-0 items-center gap-1.5 text-[13px] font-bold text-[#292336] transition-colors hover:text-[#292336] hover:underline hover:decoration-[#4DA6B5] hover:decoration-2"
          >
            <span>{calendarLinkLabel}</span>
            <HandDrawnIcon name="arrow-right" className="h-3.5 w-3.5 shrink-0" />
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
              className={`shrink-0 px-3.5 py-2 text-[12px] font-bold transition-colors sm:px-4 ${
                active
                  ? "sketch-pill-active bg-[#292336] text-white"
                  : "sketch-pill bg-white text-[#292336]"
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
              { id: "timed", label: "Scheduled activities" },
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
                className={`px-3.5 py-2 text-[12px] font-bold transition-colors sm:px-4 ${
                  active
                    ? "sketch-pill-active bg-[#292336] text-white"
                    : "sketch-pill bg-white text-[#292336]"
                }`}
              >
                {option.label}
              </button>
            );
          })}
        </div>
      ) : null}

      {dayGroups.length === 0 || (visibleTimed.length === 0 && visibleAllDay.length === 0) ? (
        <p className="sketch-card-dashed mt-5 bg-[#FAF7F2] px-4 py-6 text-sm text-[#5A5466]">
          No upcoming listings on {activeDayAria}. Try another day or browse all
          activities.
        </p>
      ) : (
        <div className="mt-4 space-y-6">
          {visibleTimed.length > 0 && (
            <WeekGroupSection
              title="Scheduled activities"
              headingId="home-week-timed-heading"
              groups={visibleTimed}
              desktopPreviewCount={previewCount}
              mobilePreviewCount={mobilePreviewCount}
              activeDayAria={activeDayAria}
              clock={clock}
              showAll={showAll}
              expandedKey={expandedKey}
              setExpandedKey={setExpandedKey}
              mobileSquareCards={mobileSquareCards}
              mobileLayout={mobileLayout}
              desktopSquareCards={desktopSquareCards}
              mobileSheetKey={mobileSheetKey}
              setMobileSheetKey={setMobileSheetKey}
              allDay={false}
              seeAllHref={seeAllHref}
              seeAllCount={timedGroups.length}
              seeAllTitle={weekSeeAllTitle(timedGroups.length, false)}
              seeAllCountLabel={weekSeeAllSubtitle(false, isTodaySelected)}
            />
          )}
          {visibleAllDay.length > 0 && (
            <WeekGroupSection
              title="All-day drop-ins"
              headingId="home-week-all-day-heading"
              groups={visibleAllDay}
              desktopPreviewCount={previewCount}
              mobilePreviewCount={mobilePreviewCount}
              activeDayAria={activeDayAria}
              clock={clock}
              showAll={showAll}
              expandedKey={expandedKey}
              setExpandedKey={setExpandedKey}
              mobileSquareCards={mobileSquareCards}
              mobileLayout={mobileLayout}
              desktopSquareCards={desktopSquareCards}
              mobileSheetKey={mobileSheetKey}
              setMobileSheetKey={setMobileSheetKey}
              allDay
              seeAllHref={seeAllHref}
              seeAllCount={allDayGroups.length}
              seeAllTitle={weekSeeAllTitle(allDayGroups.length, true)}
              seeAllCountLabel={weekSeeAllSubtitle(true, isTodaySelected)}
            />
          )}
        </div>
      )}

      {activeMobileSheetGroup && (
        <MobileGroupOptionsSheet
          open
          title={activeMobileSheetGroup.group.title}
          subtitle={
            [
              activeMobileSheetGroup.allDay
                ? "All day"
                : (() => {
                    const formatted = formatListingStartTime(
                      weekGroupTimeBounds(activeMobileSheetGroup.group)
                    );
                    return formatted === "—" ? null : formatted;
                  })(),
              eventOrgLabel(activeMobileSheetGroup.group.items[0]!),
            ]
              .filter(Boolean)
              .join(" · ") || null
          }
          options={activeMobileSheetGroup.group.items.map((option) => {
            const optionAge = formatOrganizationAgeRange(
              option.activity["Age Minimum"],
              option.activity["Age Maximum"]
            );
            const optionPrice = eventPriceLabel(option);
            return {
              id: `${option.activity["Activity ID"]}-${option.sessionId}`,
              href: listingHref(option),
              name: option.activity["Activity Name"],
              meta: [
                optionAge !== "All ages" ? optionAge : null,
                optionPrice,
                activeMobileSheetGroup.allDay
                  ? "All day"
                  : formatListingStartTime(option),
              ]
                .filter(Boolean)
                .join(" · "),
            };
          })}
          onClose={() => setMobileSheetKey(null)}
          showOnDesktop={desktopSquareCards}
        />
      )}
    </section>
  );
}

function WeekGroupSection({
  title,
  headingId,
  groups,
  desktopPreviewCount,
  mobilePreviewCount,
  activeDayAria,
  clock,
  showAll,
  expandedKey,
  setExpandedKey,
  mobileSquareCards,
  mobileLayout,
  desktopSquareCards,
  mobileSheetKey,
  setMobileSheetKey,
  allDay,
  seeAllHref,
  seeAllCount,
  seeAllTitle,
  seeAllCountLabel,
}: {
  title: string;
  headingId: string;
  groups: WeekListGroup[];
  desktopPreviewCount: number;
  mobilePreviewCount: number;
  activeDayAria: string;
  clock: ReturnType<typeof nyClock>;
  showAll: boolean;
  expandedKey: string | null;
  setExpandedKey: (
    value: string | null | ((current: string | null) => string | null)
  ) => void;
  mobileSquareCards: boolean;
  mobileLayout: "grid" | "rail";
  desktopSquareCards: boolean;
  mobileSheetKey: string | null;
  setMobileSheetKey: (value: string | null) => void;
  allDay: boolean;
  seeAllHref: string;
  seeAllCount: number;
  seeAllTitle: string;
  seeAllCountLabel: string;
}) {
  const isRail = mobileLayout === "rail";
  const desktopGrid = desktopSquareCards && showAll;
  const desktopRail = desktopSquareCards && !showAll;
  const railPreviewCount = desktopRail
    ? Math.max(desktopPreviewCount, mobilePreviewCount)
    : mobilePreviewCount;
  const mobileGroups = !showAll ? groups.slice(0, railPreviewCount) : groups;
  const desktopGroups = showAll ? groups : groups.slice(0, desktopPreviewCount);
  const squareCardClass = desktopRail
    ? HOME_SQUARE_RAIL_CARD_CLASS
    : isRail
      ? MOBILE_RAIL_CARD_CLASS
      : "animate-fade-up";
  const squareSeeAllClass = desktopRail
    ? HOME_SQUARE_RAIL_SEE_ALL_CLASS
    : MOBILE_RAIL_SEE_ALL_CLASS;

  const squareItems = mobileGroups.map((group, index) => {
    const item = group.items[0]!;
    const activity = item.activity;
    const grouped = group.items.length > 1;
    const href = listingHref(item);
    const orgLabel = eventOrgLabel(item);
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
    const passed = groupHasPassed(group, clock);
    const timeLabel = allDay ? "All day" : formatListingStartTime(bounds);
    const category = displayPrimaryCategory(activity["Primary Category"]);
    const media = resolveActivitySquareMedia(activity, orgLabel);
    const secondaryMeta = [
      grouped
        ? `${group.items.length} options`
        : ageLabel !== "All ages"
          ? ageLabel
          : priceLabel || null,
      item.dateLabel,
    ]
      .filter(Boolean)
      .join(" · ");

    return (
      <li
        key={group.key}
        className={isRail || desktopRail ? squareCardClass : "animate-fade-up"}
        style={
          isRail
            ? undefined
            : {
                animationDelay: `${30 + Math.min(index, 8) * 25}ms`,
              }
        }
      >
        <MobileListingSquareCard
          title={group.title}
          href={href}
          orgName={orgLabel}
          category={category}
          imageSrc={media.src}
          imageFit={media.fit}
          imageAlt={media.alt}
          textFallback={media.textFallback}
          timeLabel={timeLabel}
          secondaryMeta={secondaryMeta}
          grouped={grouped}
          expanded={mobileSheetKey === group.key}
          onOpenGroup={
            grouped ? () => setMobileSheetKey(group.key) : undefined
          }
          dimmed={passed && showAll}
          variant={isRail || desktopRail ? "rail" : "grid"}
          sizes={
            desktopRail
              ? HOME_SQUARE_RAIL_IMAGE_SIZES
              : isRail
                ? MOBILE_RAIL_IMAGE_SIZES
                : "(max-width: 767px) 50vw, 200px"
          }
        />
      </li>
    );
  });

  return (
    <section aria-labelledby={headingId}>
      <h3
        id={headingId}
        className="mb-2 text-[12px] font-extrabold uppercase tracking-[0.12em] text-[#8A8494]"
      >
        {title}
      </h3>

      {mobileSquareCards &&
        (isRail ? (
          <ListingRail
            frameClassName={`relative -mx-5 overflow-hidden ${
              desktopRail ? "md:mx-0" : "md:hidden"
            }`}
            scrollerClassName={
              desktopRail
                ? HOME_SQUARE_RAIL_SCROLL_CLASS
                : "no-scrollbar flex flex-nowrap items-stretch gap-3.5 overflow-x-auto px-5 pb-1.5 pt-0.5 scroll-px-5 snap-x snap-proximity"
            }
            ariaLabel={`${title} listings on ${activeDayAria}`}
          >
            {squareItems}
            {!showAll && (
              <li className={squareSeeAllClass}>
                <MobileRailSeeAllCard
                  href={seeAllHref}
                  label={seeAllTitle}
                  variant="this-week"
                  count={seeAllCount}
                  countLabel={seeAllCountLabel}
                  squareOnDesktop={desktopRail}
                />
              </li>
            )}
          </ListingRail>
        ) : (
          <ul
            className="grid grid-cols-2 gap-2 md:hidden"
            aria-label={`${title} listings on ${activeDayAria}`}
          >
            {squareItems}
          </ul>
        ))}

      {desktopGrid && (
        <ul
          className={DESKTOP_SQUARE_GRID_CLASS}
          aria-label={`${title} listings on ${activeDayAria}`}
        >
          {desktopGroups.map((group) => {
            const item = group.items[0]!;
            const activity = item.activity;
            const grouped = group.items.length > 1;
            const href = listingHref(item);
            const orgLabel = eventOrgLabel(item);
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
            const passed = groupHasPassed(group, clock);
            const timeLabel = allDay ? "All day" : formatListingStartTime(bounds);
            const category = displayPrimaryCategory(activity["Primary Category"]);
            const media = resolveActivitySquareMedia(activity, orgLabel);
            const secondaryMeta = [
              grouped
                ? `${group.items.length} options`
                : ageLabel !== "All ages"
                  ? ageLabel
                  : priceLabel || null,
              item.dateLabel,
            ]
              .filter(Boolean)
              .join(" · ");

            return (
              <li key={group.key}>
                <MobileListingSquareCard
                  title={group.title}
                  href={href}
                  orgName={orgLabel}
                  category={category}
                  imageSrc={media.src}
                  imageFit={media.fit}
                  imageAlt={media.alt}
                  textFallback={media.textFallback}
                  timeLabel={timeLabel}
                  secondaryMeta={secondaryMeta}
                  grouped={grouped}
                  expanded={mobileSheetKey === group.key}
                  onOpenGroup={
                    grouped ? () => setMobileSheetKey(group.key) : undefined
                  }
                  dimmed={passed && showAll}
                  variant="rail"
                  sizes={DESKTOP_SQUARE_IMAGE_SIZES}
                />
              </li>
            );
          })}
        </ul>
      )}

      <ul
        className={`sketch-card sketch-divide-y overflow-hidden bg-white ${
          desktopSquareCards
            ? "hidden"
            : mobileSquareCards
              ? "hidden md:block"
              : ""
        }`}
        aria-label={`${title} listings on ${activeDayAria}`}
      >
        {desktopGroups.map((group, index) => {
          const item = group.items[0]!;
          const activity = item.activity;
          const grouped = group.items.length > 1;
          const href = listingHref(item);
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
              <p className="w-[4.5rem] shrink-0 text-[12px] font-extrabold tabular-nums text-[#292336] group-hover:text-[#292336] sm:w-[5.25rem] sm:text-[13px]">
                {timeLabel}
              </p>
              <div className="sketch-logo-box flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden bg-[#FAF7F2]">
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
                <p className="truncate text-[14px] font-extrabold text-[#292336] group-hover:text-[#292336]">
                  {group.title}
                </p>
                {(orgLabel || crossStreets) && (
                  <p className="truncate text-[12px] font-medium text-[#8A8494] group-hover:text-[#292336]">
                    {[orgLabel, crossStreets].filter(Boolean).join(" · ")}
                  </p>
                )}
                <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11.5px] font-semibold text-[#6B6578] group-hover:text-[#292336]">
                  {ageLabel !== "All ages" && (
                    <span className="inline-flex items-center gap-1">
                      <HandDrawnIcon name="person" className="h-3.5 w-3.5 shrink-0" />
                      {ageLabel}
                    </span>
                  )}
                  {priceLabel && <span>{priceLabel}</span>}
                  {registrationLabel && <span>{registrationLabel}</span>}
                  {grouped && <span>{group.items.length} options</span>}
                  {passed && showAll && <span>Ended</span>}
                </div>
              </div>
              {grouped ? (
                <ChevronDown
                  className={`h-4 w-4 shrink-0 text-[#C5BBA8] transition-transform group-hover:text-[#292336] ${
                    expanded ? "rotate-180" : ""
                  }`}
                  aria-hidden
                />
              ) : (
                <ChevronRight
                  className="h-4 w-4 shrink-0 text-[#C5BBA8] group-hover:text-[#292336]"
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
                    className="group flex w-full items-center gap-3 px-3.5 py-3.5 text-left transition-colors hover:bg-[#4DA6B5] hover:text-[#292336] sm:gap-4 sm:px-5"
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
                              href={listingHref(option)}
                              className="flex items-center justify-between gap-3 rounded-xl px-2 py-2.5 transition-colors hover:bg-white"
                            >
                              <div className="min-w-0">
                                <p className="truncate text-[13px] font-bold text-[#292336]">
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
                  className={`group flex items-center gap-3 px-3.5 py-3.5 transition-colors hover:bg-[#4DA6B5] hover:text-[#292336] sm:gap-4 sm:px-5 ${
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
