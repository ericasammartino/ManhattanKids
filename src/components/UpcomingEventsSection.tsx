"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowRight, SlidersHorizontal } from "lucide-react";
import OrgLogoMark from "@/components/OrgLogoMark";
import { logoForOrganization } from "@/data/org-logos";
import {
  formatOrganizationAgeRange,
} from "@/lib/organization-profiles";
import { formatPriceWithFrequency } from "@/lib/session-display";
import { safeImageUrl } from "@/lib/url";
import {
  UPCOMING_EVENTS_RANGE_OPTIONS,
  filterUpcomingEventsByRange,
  groupUpcomingEventsByDate,
  upcomingEventDateParts,
  type UpcomingEventItem,
  type UpcomingEventsRangeId,
} from "@/lib/upcoming-events";

type Props = {
  events: UpcomingEventItem[];
};

/** Homepage list cap so All Events stays scannable; filters can show the full match. */
const ALL_EVENTS_VISIBLE_LIMIT = 18;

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
  const label = formatPriceWithFrequency(sessions);
  return label === "Pricing varies" ? null : label;
}

export default function UpcomingEventsSection({ events }: Props) {
  const [rangeId, setRangeId] = useState<UpcomingEventsRangeId>("all");

  const filtered = useMemo(
    () => filterUpcomingEventsByRange(events, rangeId),
    [events, rangeId]
  );

  const visible =
    rangeId === "all"
      ? filtered.slice(0, ALL_EVENTS_VISIBLE_LIMIT)
      : filtered;
  const truncated = rangeId === "all" && filtered.length > visible.length;
  const groups = useMemo(() => groupUpcomingEventsByDate(visible), [visible]);

  if (events.length === 0) return null;

  return (
    <section
      className="mx-auto max-w-6xl px-5 md:px-6"
      aria-labelledby="upcoming-events-heading"
    >
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="min-w-0 max-w-2xl">
          <p className="mb-1.5 text-[11.5px] font-bold uppercase tracking-[0.12em] text-[#B86E08]">
            On the calendar
          </p>
          <h2
            id="upcoming-events-heading"
            className="font-heading text-lg font-extrabold tracking-tight text-[#1D2B4B] sm:text-xl md:text-[1.65rem]"
          >
            Upcoming Events
          </h2>
          <p className="mt-1.5 text-sm leading-snug text-[#5A5466]">
            Drop-ins, workshops, exhibits, and more — sorted by date.
          </p>
        </div>
        <Link
          href="/?looking=activities#programs"
          className="inline-flex items-center gap-1 text-xs font-bold text-[#1D2B4B] transition-colors hover:text-[#B86E08]"
        >
          <span>Browse activities</span>
          <ArrowRight className="h-3.5 w-3.5" aria-hidden />
        </Link>
      </div>

      <div
        className="mt-4 flex flex-wrap items-center gap-2"
        role="toolbar"
        aria-label="Upcoming events date filters"
      >
        {UPCOMING_EVENTS_RANGE_OPTIONS.map((option) => {
          const active = rangeId === option.id;
          return (
            <button
              key={option.id}
              type="button"
              aria-pressed={active}
              onClick={() => setRangeId(option.id)}
              className={`rounded-full border px-3 py-1.5 text-[12px] font-bold transition-colors ${
                active
                  ? "border-[#1D2B4B] bg-[#1D2B4B] text-white"
                  : "border-[#E8E1D5] bg-white text-[#1D2B4B] hover:border-[#D6CBB8] hover:bg-[#FAF7F2]"
              }`}
            >
              {option.label}
            </button>
          );
        })}
        <button
          type="button"
          disabled
          title="More filters coming soon"
          aria-label="More filters (coming soon)"
          className="inline-flex items-center gap-1.5 rounded-full border border-[#E8E1D5] bg-white px-3 py-1.5 text-[12px] font-bold text-[#8A8494] opacity-70"
        >
          <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden />
          <span>Filter</span>
        </button>
      </div>

      {filtered.length === 0 ? (
        <p className="mt-5 rounded-2xl border border-dashed border-[#E8E1D5] bg-[#FAF7F2] px-4 py-6 text-sm text-[#5A5466]">
          No upcoming listings in this date range. Try another filter or browse
          all activities.
        </p>
      ) : (
        <div className="mt-5 space-y-4">
          {groups.map((group, groupIndex) => {
            const parts = upcomingEventDateParts(group.sortKey);
            const dayLabel = parts
              ? `${parts.weekday}, ${parts.month} ${parts.day}`
              : group.dateLabel;

            return (
              <div
                key={group.sortKey}
                className="animate-fade-up grid grid-cols-[4.25rem_minmax(0,1fr)] gap-3 sm:grid-cols-[5rem_minmax(0,1fr)] sm:gap-4"
                style={{
                  animationDelay: `${30 + Math.min(groupIndex, 6) * 40}ms`,
                }}
              >
                <div
                  className="flex min-h-[11.5rem] flex-col items-center justify-center self-stretch rounded-2xl bg-[#1D2B4B] px-2 py-3 text-center text-white shadow-[0_6px_18px_rgba(29,43,75,0.12)] sm:min-h-[12.5rem] sm:px-2.5"
                  aria-label={dayLabel}
                >
                  <span className="text-[10px] font-bold uppercase tracking-[0.14em] text-[#F6B346] sm:text-[11px]">
                    {parts?.weekday ?? dayLabel.split(",")[0] ?? ""}
                  </span>
                  <span className="font-heading mt-1.5 text-[1.75rem] font-extrabold leading-none tracking-tight sm:text-[2rem]">
                    {parts?.day ?? ""}
                  </span>
                  <span className="mt-1.5 text-[11px] font-bold uppercase tracking-[0.08em] text-white/75 sm:text-[12px]">
                    {parts?.month ?? ""}
                  </span>
                </div>

                <div className="min-w-0">
                  <ul
                    className="flex snap-x snap-mandatory gap-3 overflow-x-auto pb-1.5 [-ms-overflow-style:none] [scrollbar-width:thin] [&::-webkit-scrollbar]:h-1.5 [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:bg-[#D6CBB8]"
                    aria-label={`Events on ${dayLabel}`}
                  >
                    {group.events.map((item, index) => {
                      const activity = item.activity;
                      const href = `/activities/${activity["Activity ID"]}`;
                      const orgLabel = eventOrgLabel(item);
                      const { src: logoSrc, textFallback } = eventOrgLogo(item);
                      const ageLabel = formatOrganizationAgeRange(
                        activity["Age Minimum"],
                        activity["Age Maximum"]
                      );
                      const priceLabel = eventPriceLabel(item);
                      const typeLabel = (
                        activity["Activity Type"] ?? "Event"
                      ).trim();
                      const metaBits = [
                        typeLabel,
                        ageLabel !== "All ages" ? ageLabel : null,
                      ].filter(Boolean) as string[];

                      return (
                        <li
                          key={activity["Activity ID"]}
                          className="w-[10.75rem] shrink-0 snap-start sm:w-[11.5rem]"
                          style={{
                            animationDelay: `${50 + Math.min(groupIndex * 3 + index, 10) * 30}ms`,
                          }}
                        >
                          <article className="group flex aspect-[6/7] flex-col rounded-2xl border border-[#E8E1D5] bg-white p-3 shadow-[0_2px_10px_rgba(29,43,75,0.03)] transition hover:border-[#D6CBB8] hover:shadow-[0_8px_22px_rgba(29,43,75,0.07)] sm:p-3.5">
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
                                <ArrowRight
                                  className="h-3.5 w-3.5"
                                  aria-hidden
                                />
                              </Link>
                            </div>

                            <div className="mt-2 flex min-h-0 flex-1 flex-col">
                              <h3 className="font-heading line-clamp-3 text-[12.5px] font-extrabold leading-snug text-[#1D2B4B] sm:text-[13px]">
                                <Link
                                  href={href}
                                  className="transition-colors hover:text-[#B86E08]"
                                  title={activity["Activity Name"] ?? undefined}
                                >
                                  {activity["Activity Name"]}
                                </Link>
                              </h3>
                              {orgLabel && (
                                <p
                                  className="mt-1 line-clamp-1 text-[10.5px] font-medium text-[#5A5466]"
                                  title={orgLabel}
                                >
                                  {orgLabel}
                                </p>
                              )}
                              <div className="mt-auto flex min-w-0 flex-col gap-1 pt-2">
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
                </div>
              </div>
            );
          })}

          {truncated && (
            <div className="pt-1">
              <Link
                href="/?looking=activities#programs"
                className="inline-flex items-center gap-1 text-xs font-bold text-[#1D2B4B] transition-colors hover:text-[#B86E08]"
              >
                <span>
                  See all {filtered.length} upcoming listings
                </span>
                <ArrowRight className="h-3.5 w-3.5" aria-hidden />
              </Link>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
