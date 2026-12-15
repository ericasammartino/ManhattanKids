"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowRight, CalendarDays, Clock } from "lucide-react";
import OrgLogoMark from "@/components/OrgLogoMark";
import { logoForOrganization } from "@/data/org-logos";
import {
  formatOrganizationAgeRange,
} from "@/lib/organization-profiles";
import { formatPriceWithFrequency } from "@/lib/session-display";
import { safeImageUrl } from "@/lib/url";
import {
  THINGS_TO_DO_TYPE_OPTIONS,
  UPCOMING_EVENTS_TYPE_OPTIONS,
  buildUpcomingEventDayChips,
  filterThingsToDoByType,
  filterUpcomingEventsByDay,
  filterUpcomingEventsByType,
  upcomingEventDateParts,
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
  variant?: "upcoming-events" | "things-to-do";
  title?: string;
  eyebrow?: string;
  headingId?: string;
  typeOptions?: readonly TypeOption[];
  typeFilterAriaLabel?: string;
  emptyNoun?: string;
  calendarLinkHref?: string;
  calendarLinkLabel?: string;
  /** Controlled day selection (YYYYMMDD). When set, day chips are driven by parent. */
  selectedSortKey?: number | null;
  /** Hide the per-section day strip (used when a shared week strip sits above). */
  hideDayChips?: boolean;
  /** Hide type filter pills (e.g. Things to do under a shared week strip). */
  hideTypeFilters?: boolean;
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

function eventOrgLogo(item: UpcomingEventItem): {
  src: string | null;
  textFallback: string | null;
} {
  const orgLabel = eventOrgLabel(item);
  const src =
    safeImageUrl(item.activity.organization?.["Logo URL"]) ??
    safeImageUrl(logoForOrganization(orgLabel));
  return { src, textFallback: orgLabel };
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

function eventCountLabel(count: number, noun: string): string {
  return count === 1 ? `1 ${noun}` : `${count} ${noun}s`;
}

export default function UpcomingEventsSection({
  events,
  hideCalendarLink = false,
  variant = "upcoming-events",
  title = variant === "things-to-do" ? "Things to do" : "Upcoming events",
  eyebrow =
    variant === "things-to-do" ? "Drop in anytime" : "On the calendar",
  headingId =
    variant === "things-to-do"
      ? "things-to-do-heading"
      : "upcoming-events-heading",
  typeOptions =
    variant === "things-to-do"
      ? THINGS_TO_DO_TYPE_OPTIONS
      : UPCOMING_EVENTS_TYPE_OPTIONS,
  typeFilterAriaLabel =
    variant === "things-to-do"
      ? "Things to do type filters"
      : "Upcoming events type filters",
  emptyNoun = variant === "things-to-do" ? "listing" : "event",
  calendarLinkHref = "/activities",
  calendarLinkLabel,
  selectedSortKey: controlledSortKey,
  hideDayChips = false,
  hideTypeFilters = false,
  previewCount = 4,
}: Props) {
  const [typeId, setTypeId] = useState<string>("all");
  const [internalSortKey, setInternalSortKey] = useState<number | null>(null);

  const typed = useMemo(() => {
    if (variant === "things-to-do") {
      return filterThingsToDoByType(events, typeId as ThingsToDoTypeId);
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

  const isControlled = controlledSortKey !== undefined;
  const activeSortKey = isControlled
    ? (controlledSortKey ?? dayChips[0]?.sortKey ?? null)
    : (internalSortKey ?? dayChips[0]?.sortKey ?? null);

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
            <p className="mb-1.5 text-[11.5px] font-bold uppercase tracking-[0.14em] text-[#B85B2D]">
              {eyebrow}
            </p>
          )}
          <h2
            id={headingId}
            className="font-heading text-[1.65rem] font-extrabold tracking-tight text-[#1D2B4B] sm:text-[1.85rem]"
          >
            {title}
          </h2>
        </div>
        {!hideCalendarLink && (
          <Link
            href={calendarLinkHref}
            className="inline-flex items-center gap-2 rounded-full border border-[#1D2B4B]/35 bg-transparent px-3.5 py-2 text-[12px] font-bold text-[#1D2B4B] transition-colors hover:border-[#1D2B4B] hover:bg-white"
          >
            <CalendarDays className="h-3.5 w-3.5" aria-hidden />
            <span>{linkLabel}</span>
          </Link>
        )}
      </div>

      {!hideTypeFilters && typeOptions.length > 0 && (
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
                onClick={() => setTypeId(option.id)}
                className={`rounded-full border px-3.5 py-1.5 text-[12px] font-bold transition-colors ${
                  active
                    ? "border-[#1D2B4B] bg-[#1D2B4B] text-white"
                    : "border-[#E5E7EB] bg-white text-[#1D2B4B] hover:border-[#D6CBB8] hover:bg-[#FAF7F2]"
                }`}
              >
                {option.label}
              </button>
            );
          })}
        </div>
      )}

      {!hideDayChips && (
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
                onClick={() => setInternalSortKey(chip.sortKey)}
                className={`flex min-w-0 flex-col items-center rounded-[1.15rem] border px-1.5 py-2.5 text-center transition-colors sm:px-3 sm:py-3.5 ${
                  active
                    ? "border-[#1D2B4B] bg-[#1D2B4B] text-white"
                    : "border-[#E5E7EB] bg-white text-[#1D2B4B] hover:border-[#D6CBB8]"
                }`}
              >
                <span
                  className={`text-[9px] font-bold uppercase tracking-[0.1em] sm:text-[10px] ${
                    active ? "text-[#F3C9A8]" : "text-[#B85B2D]"
                  }`}
                >
                  {chip.weekday}
                </span>
                <span
                  className={`font-heading mt-1 text-[1.25rem] font-extrabold leading-none tracking-tight sm:text-[1.7rem] ${
                    active ? "text-white" : "text-[#1D2B4B]"
                  }`}
                >
                  {chip.day}
                </span>
                <span
                  className={`mt-1.5 text-[9.5px] font-semibold leading-none sm:text-[10.5px] ${
                    active ? "text-white/85" : "text-[#1D2B4B]/75"
                  }`}
                >
                  {eventCountLabel(chip.eventCount, emptyNoun)}
                </span>
              </button>
            );
          })}
        </div>
      )}

      {dayEvents.length === 0 ? (
        <p className="mt-5 rounded-2xl border border-dashed border-[#E8E1D5] bg-[#FAF7F2] px-4 py-6 text-sm text-[#5A5466]">
          No upcoming listings on {activeDayAria}
          {typeId === "all" ? "" : " for this filter"}. Try another day or
          browse all activities.
        </p>
      ) : (
        <ul
          className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4"
          aria-label={`Listings on ${activeDayAria}`}
        >
          {visibleEvents.map((item, index) => {
            const activity = item.activity;
            const href = `/activities/${activity["Activity ID"]}`;
            const orgLabel = eventOrgLabel(item);
            const { src: logoSrc, textFallback } = eventOrgLogo(item);
            const ageLabel = formatOrganizationAgeRange(
              activity["Age Minimum"],
              activity["Age Maximum"]
            );
            const priceLabel = eventPriceLabel(item);
            const typeLabel = (activity["Activity Type"] ?? "Event").trim();
            const metaBits = [
              typeLabel,
              ageLabel !== "All ages" ? ageLabel : null,
            ].filter(Boolean) as string[];

            return (
              <li
                key={`${activity["Activity ID"]}-${item.sessionId}-${item.sortKey}`}
                className="animate-fade-up"
                style={{
                  animationDelay: `${40 + Math.min(index, 8) * 30}ms`,
                }}
              >
                <article className="group flex h-full min-h-[12.5rem] flex-col rounded-2xl border border-[#E8E1D5] bg-white p-3 shadow-[0_2px_10px_rgba(29,43,75,0.03)] transition hover:border-[#D6CBB8] hover:shadow-[0_8px_22px_rgba(29,43,75,0.07)] sm:p-3.5">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-[#EFE9DF] bg-[#FAF7F2]">
                      <OrgLogoMark
                        src={logoSrc}
                        alt={
                          orgLabel
                            ? `${orgLabel} logo`
                            : "Organization logo"
                        }
                        textFallback={textFallback}
                        isLogo={Boolean(logoSrc)}
                        className="max-h-7 max-w-[2rem] object-contain"
                        textClassName="text-[8px]"
                      />
                    </div>
                    <Link
                      href={href}
                      aria-label={`View ${activity["Activity Name"]}`}
                      className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#1D2B4B] text-white transition hover:bg-[#273A63]"
                    >
                      <ArrowRight className="h-3.5 w-3.5" aria-hidden />
                    </Link>
                  </div>

                  <div className="mt-2 flex min-h-0 flex-1 flex-col">
                    <h3 className="font-heading line-clamp-3 text-[12.5px] font-extrabold leading-snug text-[#1D2B4B] sm:text-[13px]">
                      <Link
                        href={href}
                        className="transition-colors hover:text-[#B85B2D]"
                        title={activity["Activity Name"] ?? undefined}
                      >
                        {activity["Activity Name"]}
                      </Link>
                    </h3>
                    {orgLabel && (
                      <p
                        className="mt-1 line-clamp-2 text-[10.5px] font-medium leading-snug text-[#5A5466]"
                        title={orgLabel}
                      >
                        {orgLabel}
                      </p>
                    )}
                    <div className="mt-auto flex min-w-0 flex-col gap-1 pt-2">
                      {item.timeLabel && (
                        <p className="inline-flex items-center gap-1 text-[11px] font-bold text-[#1D2B4B]">
                          <Clock
                            className="h-3 w-3 shrink-0 text-[#B85B2D]"
                            aria-hidden
                          />
                          <span className="truncate">{item.timeLabel}</span>
                        </p>
                      )}
                      <p className="truncate text-[10px] font-bold uppercase tracking-[0.04em] text-[#8A8494]">
                        {metaBits.join(" · ")}
                      </p>
                      {priceLabel && (
                        <span className="line-clamp-2 text-[11px] font-semibold leading-snug text-[#1D2B4B]">
                          {priceLabel}
                        </span>
                      )}
                    </div>
                  </div>
                </article>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
