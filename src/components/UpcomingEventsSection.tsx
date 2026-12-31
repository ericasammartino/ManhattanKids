"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import HandDrawnIcon from "@/components/HandDrawnIcon";
import ListingRail from "@/components/ListingRail";
import {
  DESKTOP_SQUARE_GRID_CLASS,
  DESKTOP_SQUARE_IMAGE_SIZES,
  MOBILE_RAIL_CARD_CLASS,
  MOBILE_RAIL_IMAGE_SIZES,
  MobileListingSquareCard,
} from "@/components/MobileListingSquareCard";
import {
  displayPrimaryCategory,
  resolveActivitySquareMedia,
} from "@/lib/activity-card-media";
import {
  formatOrganizationAgeRange,
} from "@/lib/organization-profiles";
import { dropInPriceOptions } from "@/lib/activity-detail";
import { formatPriceWithFrequency } from "@/lib/session-display";
import {
  HOME_CALENDAR_TYPE_OPTIONS,
  THINGS_TO_DO_TYPE_OPTIONS,
  UPCOMING_EVENTS_TYPE_OPTIONS,
  buildUpcomingEventDayChips,
  filterHomeCalendarByType,
  filterThingsToDoByType,
  filterUpcomingEventsByDay,
  filterUpcomingEventsByType,
  listingHref,
  upcomingEventDateParts,
  type HomeCalendarTypeId,
  type ThingsToDoTypeId,
  type UpcomingEventItem,
  type UpcomingEventsTypeId,
} from "@/lib/upcoming-events";

type TypeOption = { id: string; label: string };

type Props = {
  events: UpcomingEventItem[];
  /** Hide the full-calendar CTA when already on the activities calendar page. */
  hideCalendarLink?: boolean;
  /** Which type-chip catalog + filter to use. */
  variant?: "upcoming-events" | "things-to-do" | "home-calendar";
  title?: string;
  eyebrow?: string;
  headingId?: string;
  typeOptions?: readonly TypeOption[];
  typeFilterAriaLabel?: string;
  emptyNoun?: string;
  calendarLinkHref?: string;
  calendarLinkLabel?: string;
  /** Max cards shown in the preview grid; rest via See all. */
  previewCount?: number;
};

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

function eventCountLabel(count: number, noun: string): string {
  return count === 1 ? `1 ${noun}` : `${count} ${noun}s`;
}

function defaultTitle(
  variant: NonNullable<Props["variant"]>
): string {
  if (variant === "things-to-do") return "Things to do";
  return "Upcoming events";
}

function defaultEyebrow(
  variant: NonNullable<Props["variant"]>
): string {
  if (variant === "things-to-do") return "Drop in anytime";
  return "On the calendar";
}

function defaultHeadingId(
  variant: NonNullable<Props["variant"]>
): string {
  if (variant === "things-to-do") return "things-to-do-heading";
  if (variant === "home-calendar") return "home-calendar-heading";
  return "upcoming-events-heading";
}

function defaultTypeOptions(
  variant: NonNullable<Props["variant"]>
): readonly TypeOption[] {
  if (variant === "things-to-do") return THINGS_TO_DO_TYPE_OPTIONS;
  if (variant === "home-calendar") return HOME_CALENDAR_TYPE_OPTIONS;
  return UPCOMING_EVENTS_TYPE_OPTIONS;
}

export default function UpcomingEventsSection({
  events,
  hideCalendarLink = false,
  variant = "upcoming-events",
  title = defaultTitle(variant),
  eyebrow = defaultEyebrow(variant),
  headingId = defaultHeadingId(variant),
  typeOptions = defaultTypeOptions(variant),
  typeFilterAriaLabel =
    variant === "things-to-do"
      ? "Things to do type filters"
      : variant === "home-calendar"
        ? "Calendar type filters"
        : "Upcoming events type filters",
  emptyNoun =
    variant === "things-to-do" || variant === "home-calendar"
      ? "listing"
      : "event",
  calendarLinkHref = "/activities",
  calendarLinkLabel,
  previewCount = 4,
}: Props) {
  const [typeId, setTypeId] = useState<string>("all");
  const [selectedSortKey, setSelectedSortKey] = useState<number | null>(null);

  const typed = useMemo(() => {
    if (variant === "things-to-do") {
      return filterThingsToDoByType(events, typeId as ThingsToDoTypeId);
    }
    if (variant === "home-calendar") {
      return filterHomeCalendarByType(events, typeId as HomeCalendarTypeId);
    }
    return filterUpcomingEventsByType(
      events,
      typeId as UpcomingEventsTypeId
    );
  }, [events, typeId, variant]);

  const dayChips = useMemo(
    () => buildUpcomingEventDayChips(typed),
    [typed]
  );

  const activeSortKey = selectedSortKey ?? dayChips[0]?.sortKey ?? null;

  const dayEvents = useMemo(() => {
    if (activeSortKey === null) return [];
    return filterUpcomingEventsByDay(typed, activeSortKey);
  }, [typed, activeSortKey]);

  const visibleEvents = dayEvents.slice(0, Math.max(previewCount, 0));

  const activeDay = dayChips.find((chip) => chip.sortKey === activeSortKey);
  const activeDayLabel = activeDay
    ? upcomingEventDateParts(activeDay.sortKey)
    : activeSortKey != null
      ? upcomingEventDateParts(activeSortKey)
      : null;
  const activeDayAria = activeDayLabel
    ? `${activeDayLabel.weekday}, ${activeDayLabel.month} ${activeDayLabel.day}`
    : "selected day";

  if (events.length === 0) return null;

  const linkLabel = calendarLinkLabel ?? "See all";

  return (
    <section aria-labelledby={headingId}>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="min-w-0">
          {eyebrow && (
            <p className="mb-1.5 text-[11.5px] font-bold uppercase tracking-[0.14em] text-[#A84A24]">
              {eyebrow}
            </p>
          )}
          <h2
            id={headingId}
            className="font-heading text-[1.65rem] font-extrabold tracking-tight text-[#292336] sm:text-[1.85rem]"
          >
            <span className="sketch-underline">{title}</span>
          </h2>
        </div>
        {!hideCalendarLink && (
          <Link
            href={calendarLinkHref}
            className="sketch-pill inline-flex items-center gap-2 bg-transparent px-3.5 py-2 text-[12px] font-bold text-[#292336] transition-colors hover:bg-white"
          >
            <HandDrawnIcon name="calendar" className="h-4 w-4 shrink-0" />
            <span>{linkLabel}</span>
          </Link>
        )}
      </div>

      {typeOptions.length > 0 && (
        <div
          className="mt-4 flex flex-wrap items-center gap-2"
          role="toolbar"
          aria-label={typeFilterAriaLabel}
        >
          {typeOptions.map((option) => {
            const active = typeId === option.id;
            return (
              <button
                key={option.id}
                type="button"
                aria-pressed={active}
                onClick={() => {
                  setTypeId(option.id);
                  setSelectedSortKey(null);
                }}
                className={`px-3.5 py-1.5 text-[12px] font-bold transition-colors ${
                  active
                    ? "sketch-pill-active bg-[#292336] text-white"
                    : "sketch-pill bg-white text-[#292336] hover:bg-[#FFD333] hover:text-[#292336]"
                }`}
              >
                {option.label}
              </button>
            );
          })}
        </div>
      )}

      <div
        className="mt-5 grid grid-cols-7 gap-1.5 sm:gap-2.5"
        role="tablist"
        aria-label="Next 7 days"
      >
        {dayChips.map((chip) => {
          const active = chip.sortKey === activeSortKey;
          return (
            <button
              key={chip.sortKey}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setSelectedSortKey(chip.sortKey)}
              className={`flex min-w-0 flex-col items-center px-1.5 py-2.5 text-center transition-colors sm:px-3 sm:py-3.5 ${
                active
                  ? "sketch-logo-box border-[#292336] bg-[#292336] text-white"
                  : "sketch-logo-box bg-white text-[#292336] hover:border-[#FFD333]/80"
              }`}
            >
                <span
                  className={`text-[9px] font-bold uppercase tracking-[0.1em] sm:text-[10px] ${
                    active ? "text-[#FFC7A4]" : "text-[#A84A24]"
                  }`}
                >
                  {chip.weekday}
                </span>
                <span
                  className={`font-heading mt-1 text-[1.25rem] font-extrabold leading-none tracking-tight sm:text-[1.7rem] ${
                    active ? "text-white" : "text-[#292336]"
                  }`}
                >
                  {chip.day}
                </span>
                <span
                  className={`mt-1.5 text-[9.5px] font-semibold leading-none sm:text-[10.5px] ${
                    active ? "text-white/85" : "text-[#292336]/75"
                  }`}
                >
                  {eventCountLabel(chip.eventCount, emptyNoun)}
                </span>
              </button>
            );
          })}
      </div>

      {dayEvents.length === 0 ? (
        <p className="sketch-card-dashed mt-5 bg-[#FAF7F2] px-4 py-6 text-sm text-[#5A5466]">
          No upcoming listings on {activeDayAria}
          {typeId === "all" ? "" : " for this filter"}. Try another day or
          browse all activities.
        </p>
      ) : (
        <>
          <ListingRail
            frameClassName="relative -mx-5 mt-5 overflow-hidden md:hidden"
            scrollerClassName="no-scrollbar flex flex-nowrap items-stretch gap-3.5 overflow-x-auto px-5 pb-1.5 pt-0.5 scroll-px-5 snap-x snap-proximity"
            ariaLabel={`Listings on ${activeDayAria}`}
          >
              {visibleEvents.map((item) => {
                const activity = item.activity;
                const href = listingHref(item);
                const orgLabel = eventOrgLabel(item);
                const category = displayPrimaryCategory(
                  activity["Primary Category"]
                );
                const media = resolveActivitySquareMedia(activity, orgLabel);
                const ageLabel = formatOrganizationAgeRange(
                  activity["Age Minimum"],
                  activity["Age Maximum"]
                );
                const priceLabel = eventPriceLabel(item);
                const secondaryMeta =
                  [
                    item.dateLabel,
                    ageLabel !== "All ages" ? ageLabel : priceLabel || null,
                  ]
                    .filter(Boolean)
                    .join(" · ") || null;

                return (
                  <li
                    key={`${activity["Activity ID"]}-${item.sessionId}-${item.sortKey}`}
                    className={MOBILE_RAIL_CARD_CLASS}
                  >
                    <MobileListingSquareCard
                      title={activity["Activity Name"]}
                      href={href}
                      orgName={orgLabel}
                      category={category}
                      imageSrc={media.src}
                      imageFit={media.fit}
                      imageAlt={media.alt}
                      textFallback={media.textFallback}
                      timeLabel={item.timeLabel}
                      secondaryMeta={secondaryMeta}
                      variant="rail"
                      sizes={MOBILE_RAIL_IMAGE_SIZES}
                    />
                  </li>
                );
              })}
          </ListingRail>

          <ul
            className={`mt-5 ${DESKTOP_SQUARE_GRID_CLASS}`}
            aria-label={`Listings on ${activeDayAria}`}
          >
          {visibleEvents.map((item) => {
            const activity = item.activity;
            const href = listingHref(item);
            const orgLabel = eventOrgLabel(item);
            const category = displayPrimaryCategory(
              activity["Primary Category"]
            );
            const media = resolveActivitySquareMedia(activity, orgLabel);
            const ageLabel = formatOrganizationAgeRange(
              activity["Age Minimum"],
              activity["Age Maximum"]
            );
            const priceLabel = eventPriceLabel(item);
            const secondaryMeta =
              [
                item.dateLabel,
                ageLabel !== "All ages" ? ageLabel : priceLabel || null,
              ]
                .filter(Boolean)
                .join(" · ") || null;

            return (
              <li
                key={`${activity["Activity ID"]}-${item.sessionId}-${item.sortKey}`}
              >
                <MobileListingSquareCard
                  title={activity["Activity Name"]}
                  href={href}
                  orgName={orgLabel}
                  category={category}
                  imageSrc={media.src}
                  imageFit={media.fit}
                  imageAlt={media.alt}
                  textFallback={media.textFallback}
                  timeLabel={item.timeLabel}
                  secondaryMeta={secondaryMeta}
                  variant="rail"
                  sizes={DESKTOP_SQUARE_IMAGE_SIZES}
                />
              </li>
            );
          })}
          </ul>
        </>
      )}
    </section>
  );
}
