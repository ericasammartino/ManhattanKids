import Link from "next/link";
import {
  ArrowRight,
  Calendar,
  ChevronDown,
  MapPin,
  Users,
} from "lucide-react";
import OrgLogoMark from "@/components/OrgLogoMark";
import { formatAgeRange, resolveActivityImage } from "@/lib/data";
import {
  closedCardStartTimeSummary,
  collectSessionDays,
  formatPriceWithFrequency,
  scopeSessionsForClosedCard,
  sortSessionsByDay,
} from "@/lib/session-display";
import {
  formatDayRange,
  getCategoryPillStyle,
  normalizePrimaryCategory,
  splitSubcategories,
} from "@/lib/taxonomy";
import { safeImageUrl } from "@/lib/url";
import { logoForOrganization } from "@/data/org-logos";
import type { EnrichedActivity } from "@/types";

type Props = {
  title: string;
  seeAllHref: string;
  seeAllLabel?: string;
  activities: EnrichedActivity[];
  emptyLabel: string;
  headingId: string;
};

const DAY_SHORT: Record<string, string> = {
  Monday: "Mon",
  Tuesday: "Tue",
  Wednesday: "Wed",
  Thursday: "Thu",
  Friday: "Fri",
  Saturday: "Sat",
  Sunday: "Sun",
};

function orgLabel(activity: EnrichedActivity): string | null {
  return (
    activity.organization?.["Organization Name"]?.trim() ||
    activity["Default Location Name"]?.trim() ||
    null
  );
}

function priceLabel(activity: EnrichedActivity): string | null {
  const sessions = activity.sessions ?? [];
  if (sessions.length === 0) return null;
  const label = formatPriceWithFrequency(sessions);
  return label === "Pricing varies" ? null : label;
}

function displayPrimaryCategory(raw: string | null | undefined): string | null {
  const tokens = splitSubcategories(raw)
    .map((t) => normalizePrimaryCategory(t))
    .filter((t): t is string => Boolean(t));
  if (tokens.length > 0) return tokens[0];
  return normalizePrimaryCategory(raw);
}

function shortDaySummary(days: string[]): string | null {
  const range = formatDayRange(days);
  if (!range) return null;
  return range.replace(
    /\b(Monday|Tuesday|Wednesday|Thursday|Friday|Saturday|Sunday)\b/g,
    (day) => DAY_SHORT[day] ?? day
  );
}

function scheduleLabel(activity: EnrichedActivity): string | null {
  const sessions = sortSessionsByDay(activity.sessions ?? []);
  if (sessions.length === 0) return null;
  const scoped = scopeSessionsForClosedCard(sessions);
  const days = shortDaySummary(scoped.days);
  const { singleStartTime, hasMultipleStartTimes } =
    closedCardStartTimeSummary(scoped.sessions);
  if (days && singleStartTime) return `${days} · ${singleStartTime}`;
  if (days && hasMultipleStartTimes) return days;
  if (days) return days;
  if (singleStartTime) return singleStartTime;
  const allDays = shortDaySummary(collectSessionDays(sessions));
  return allDays;
}

function locationLabel(activity: EnrichedActivity): string | null {
  const crossStreets = activity.location?.["Cross Streets"]?.trim() || "";
  return (
    crossStreets ||
    activity.location?.["Location Name"]?.trim() ||
    activity.location?.["Neighborhood"]?.trim() ||
    activity["Default Location Name"]?.trim() ||
    null
  );
}

export default function HomeActivityStripSection({
  title,
  seeAllHref,
  seeAllLabel = "See more",
  activities,
  emptyLabel,
  headingId,
}: Props) {
  if (activities.length === 0) return null;

  const visible = activities.slice(0, 12);

  return (
    <section
      className="mx-auto max-w-6xl px-5 md:px-6"
      aria-labelledby={headingId}
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2
          id={headingId}
          className="text-[12px] font-bold uppercase tracking-[0.14em] text-[#B86E08] sm:text-[13px]"
        >
          {title}
        </h2>
        <Link
          href={seeAllHref}
          className="inline-flex items-center gap-1 text-[13px] font-bold text-[#1D2B4B] transition-colors hover:text-[#B86E08]"
        >
          <span>{seeAllLabel}</span>
          <ArrowRight className="h-3.5 w-3.5" aria-hidden />
        </Link>
      </div>

      {visible.length === 0 ? (
        <p className="mt-5 rounded-2xl border border-dashed border-[#E8E1D5] bg-[#FAF7F2] px-4 py-6 text-sm text-[#5A5466]">
          {emptyLabel}
        </p>
      ) : (
        <ul
          className="mt-4 flex snap-x snap-mandatory gap-3.5 overflow-x-auto pb-2 [-ms-overflow-style:none] [scrollbar-width:thin] [&::-webkit-scrollbar]:h-1.5 [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:bg-[#D6CBB8]"
          aria-label={title}
        >
          {visible.map((activity, index) => {
            const href = `/activities/${activity["Activity ID"]}`;
            const org = orgLabel(activity);
            const { src: resolvedSrc, isLogo, textFallback } =
              resolveActivityImage(activity);
            const logoSrc =
              resolvedSrc ||
              safeImageUrl(activity.organization?.["Logo URL"]) ||
              safeImageUrl(logoForOrganization(org));
            const category = displayPrimaryCategory(
              activity["Primary Category"]
            );
            const categoryPillStyle = getCategoryPillStyle(category);
            const ageLabel = formatAgeRange(
              activity["Age Minimum"],
              activity["Age Maximum"]
            );
            const schedule = scheduleLabel(activity);
            const location = locationLabel(activity);
            const price = priceLabel(activity) ?? "Pricing varies";

            return (
              <li
                key={activity["Activity ID"]}
                className="animate-fade-up w-[18.5rem] shrink-0 snap-start sm:w-[20rem]"
                style={{
                  animationDelay: `${40 + Math.min(index, 8) * 30}ms`,
                }}
              >
                <article className="flex h-full flex-col overflow-hidden rounded-[14px] border border-[#E8E4DC] bg-white shadow-[0_4px_16px_rgba(29,43,75,0.06)] transition hover:border-[#D6CBB8] hover:shadow-[0_8px_22px_rgba(29,43,75,0.08)]">
                  <div className="flex flex-1 flex-col px-4 pb-3.5 pt-4 sm:px-5">
                    <div className="flex items-center gap-2.5">
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-[10px] border border-[#E5DFD5] bg-white">
                        <OrgLogoMark
                          src={logoSrc}
                          alt={org ? `${org} logo` : "Organization logo"}
                          textFallback={textFallback || org}
                          isLogo={Boolean(logoSrc) || isLogo}
                          className="max-h-8 max-w-[2.25rem] object-contain"
                          textClassName="text-[8px]"
                        />
                      </div>
                      {category && (
                        <span
                          className="inline-flex max-w-[calc(100%-3rem)] truncate rounded-full px-2.5 py-1 text-[11px] font-semibold leading-none tracking-wide"
                          style={{
                            backgroundColor: categoryPillStyle.background,
                            color: categoryPillStyle.color,
                          }}
                        >
                          {category}
                        </span>
                      )}
                    </div>

                    <h3 className="mt-3 line-clamp-2 text-[15px] font-bold leading-snug tracking-tight text-[#1D2B4B]">
                      <Link
                        href={href}
                        className="transition-colors hover:text-[#B85B2D]"
                        title={activity["Activity Name"] ?? undefined}
                      >
                        {activity["Activity Name"]}
                      </Link>
                    </h3>
                    {org && (
                      <p
                        className="mt-0.5 line-clamp-1 text-[13px] text-[#8A8494]"
                        title={org}
                      >
                        {org}
                      </p>
                    )}

                    <div className="mb-3.5 mt-3 flex flex-col gap-1.5 text-[12px] text-[#4B5563]">
                      {ageLabel && (
                        <p className="inline-flex items-center gap-1.5">
                          <Users
                            className="h-3.5 w-3.5 shrink-0 text-[#6B6578]"
                            aria-hidden
                          />
                          <span className="truncate">{ageLabel}</span>
                        </p>
                      )}
                      {schedule && (
                        <p className="inline-flex items-center gap-1.5">
                          <Calendar
                            className="h-3.5 w-3.5 shrink-0 text-[#6B6578]"
                            aria-hidden
                          />
                          <span className="truncate">{schedule}</span>
                        </p>
                      )}
                      {location && (
                        <p className="inline-flex items-center gap-1.5">
                          <MapPin
                            className="h-3.5 w-3.5 shrink-0 text-[#6B6578]"
                            aria-hidden
                          />
                          <span className="truncate">{location}</span>
                        </p>
                      )}
                    </div>

                    <div className="mt-auto flex flex-nowrap items-center justify-between gap-2 border-t border-[#EEE9E1] pt-3">
                      <p
                        title={price}
                        className="min-w-0 flex-1 truncate text-[11.5px] font-bold leading-snug text-[#1D2B4B]"
                      >
                        {price}
                      </p>
                      <Link
                        href={href}
                        className="inline-flex shrink-0 items-center gap-0.5 whitespace-nowrap text-[12px] font-semibold leading-none text-[#3B6EA5] transition-colors hover:text-[#1D2B4B]"
                      >
                        View class times
                        <ChevronDown
                          className="h-3.5 w-3.5 shrink-0"
                          aria-hidden
                        />
                      </Link>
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
