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
        <div className="mt-5 space-y-3">
          {groups.map((group, groupIndex) => (
            <div key={group.sortKey} className="space-y-2">
              <div
                className="animate-fade-up rounded-xl bg-[#F3EDE3] px-3.5 py-2"
                style={{
                  animationDelay: `${30 + Math.min(groupIndex, 6) * 40}ms`,
                }}
              >
                <p className="text-[12px] font-extrabold tracking-wide text-[#1D2B4B]">
                  {group.dateLabel}
                </p>
              </div>

              <ul className="space-y-2">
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
                  const typeLabel = (activity["Activity Type"] ?? "Event").trim();

                  return (
                    <li
                      key={activity["Activity ID"]}
                      className="animate-fade-up"
                      style={{
                        animationDelay: `${50 + Math.min(groupIndex * 3 + index, 10) * 30}ms`,
                      }}
                    >
                      <article className="group flex items-center gap-3 rounded-2xl border border-[#E8E1D5] bg-white px-3 py-3 shadow-[0_2px_10px_rgba(29,43,75,0.03)] transition hover:border-[#D6CBB8] hover:shadow-[0_8px_22px_rgba(29,43,75,0.07)] sm:gap-4 sm:px-4">
                        <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-[#EFE9DF] bg-[#FAF7F2] sm:h-14 sm:w-14">
                          <OrgLogoMark
                            src={logoSrc}
                            alt={
                              orgLabel ? `${orgLabel} logo` : "Organization logo"
                            }
                            textFallback={textFallback}
                            isLogo={Boolean(logoSrc)}
                            className="max-h-10 max-w-[2.75rem] object-contain sm:max-h-11 sm:max-w-[3.25rem]"
                            textClassName="text-[9px] sm:text-[10px]"
                          />
                        </div>

                        <div className="min-w-0 flex-1">
                          <h3 className="font-heading text-[14.5px] font-extrabold leading-snug text-[#1D2B4B] sm:text-[15.5px]">
                            <Link
                              href={href}
                              className="transition-colors hover:text-[#B86E08]"
                            >
                              {activity["Activity Name"]}
                            </Link>
                          </h3>
                          {orgLabel && (
                            <p className="mt-0.5 truncate text-[12px] font-medium text-[#5A5466]">
                              {orgLabel}
                            </p>
                          )}
                          <div className="mt-2 flex min-w-0 flex-wrap items-center gap-1.5">
                            <span className="inline-flex rounded-full border border-[#E8E1D5] bg-[#FAF7F2] px-2.5 py-0.5 text-[11px] font-bold text-[#5A5466]">
                              {typeLabel}
                            </span>
                            {ageLabel !== "All ages" && (
                              <span className="inline-flex rounded-full border border-[#E8E1D5] bg-[#FAF7F2] px-2.5 py-0.5 text-[11px] font-bold text-[#5A5466]">
                                {ageLabel}
                              </span>
                            )}
                            {priceLabel && (
                              <span className="text-[11px] font-semibold text-[#1D2B4B]">
                                {priceLabel}
                              </span>
                            )}
                          </div>
                        </div>

                        <Link
                          href={href}
                          aria-label={`View ${activity["Activity Name"]}`}
                          className="inline-flex h-9 w-9 shrink-0 aspect-square items-center justify-center rounded-full bg-[#1D2B4B] text-white transition hover:bg-[#273A63] sm:h-10 sm:w-10"
                        >
                          <ArrowRight className="h-3.5 w-3.5 sm:h-4 sm:w-4" aria-hidden />
                        </Link>
                      </article>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}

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
