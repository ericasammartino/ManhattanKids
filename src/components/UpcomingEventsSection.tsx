import Link from "next/link";
import { ArrowRight, CalendarDays } from "lucide-react";
import {
  formatOrganizationAgeRange,
} from "@/lib/organization-profiles";
import { formatPriceWithFrequency } from "@/lib/session-display";
import type { UpcomingEventItem } from "@/lib/upcoming-events";

type Props = {
  events: UpcomingEventItem[];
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
  const label = formatPriceWithFrequency(sessions);
  return label === "Pricing varies" ? null : label;
}

export default function UpcomingEventsSection({ events }: Props) {
  if (events.length === 0) return null;

  return (
    <section
      className="mx-auto max-w-6xl px-5 md:px-6"
      aria-labelledby="upcoming-events-heading"
    >
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="mb-1.5 text-[11.5px] font-bold uppercase tracking-[0.12em] text-[#B86E08]">
            On the calendar
          </p>
          <h2
            id="upcoming-events-heading"
            className="font-heading text-lg font-extrabold tracking-tight text-[#1D2B4B] sm:text-xl"
          >
            Upcoming Events
          </h2>
          <p className="mt-1 text-sm text-[#5A5466]">
            {events.length} upcoming event{events.length === 1 ? "" : "s"} in
            chronological order
          </p>
        </div>
        <Link
          href="/?type=Event&looking=activities#programs"
          className="inline-flex items-center gap-1 text-xs font-bold text-[#1D2B4B] transition-colors hover:text-[#B86E08]"
        >
          <span>Browse events</span>
          <ArrowRight className="h-3.5 w-3.5" aria-hidden />
        </Link>
      </div>

      <ul className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {events.map((item, index) => {
          const activity = item.activity;
          const href = `/activities/${activity["Activity ID"]}`;
          const orgLabel = eventOrgLabel(item);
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
              style={{ animationDelay: `${40 + Math.min(index, 8) * 35}ms` }}
            >
              <article className="group flex h-full flex-col overflow-hidden rounded-2xl border border-[#E8E1D5] bg-white p-4 shadow-[0_2px_10px_rgba(29,43,75,0.03)] transition hover:border-[#D6CBB8] hover:shadow-[0_8px_22px_rgba(29,43,75,0.07)]">
                <div className="flex items-start gap-3">
                  <span
                    className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#FFF2D6] text-[#B86E08]"
                    aria-hidden
                  >
                    <CalendarDays className="h-4 w-4" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-[12px] font-bold tracking-wide text-[#B86E08]">
                      {item.dateLabel}
                    </p>
                    <h3 className="mt-1 font-heading text-[15px] font-extrabold leading-snug text-[#1D2B4B]">
                      <Link
                        href={href}
                        className="transition-colors hover:text-[#B86E08]"
                      >
                        {activity["Activity Name"]}
                      </Link>
                    </h3>
                    {orgLabel && (
                      <p className="mt-1 truncate text-[12px] font-medium text-[#5A5466]">
                        {orgLabel}
                      </p>
                    )}
                  </div>
                </div>

                <div className="mt-auto flex items-end justify-between gap-2 pt-3">
                  <div className="flex min-w-0 flex-wrap items-center gap-1.5">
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
                  <Link
                    href={href}
                    aria-label={`View ${activity["Activity Name"]}`}
                    className="inline-flex h-8 w-8 shrink-0 aspect-square items-center justify-center rounded-full bg-[#1D2B4B] text-white transition hover:bg-[#273A63]"
                  >
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden />
                  </Link>
                </div>
              </article>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
