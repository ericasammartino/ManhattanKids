"use client";

import { useMemo } from "react";
import Link from "next/link";
import type { EnrichedActivity } from "@/types";
import {
  formatAgeRange,
  resolveActivityImage,
  safeExternalUrl,
} from "@/lib/data";
import { ORGANIZATION_PAGES_ENABLED } from "@/lib/feature-flags";
import { getOrganizationProfileForActivity } from "@/lib/organization-profiles";
import {
  displaySubcategory,
  formatDayRange,
  getCategoryPillStyle,
  normalizePrimaryCategory,
  parseDaysOfWeek,
  splitSubcategories,
} from "@/lib/taxonomy";
import {
  closedCardStartTimeSummary,
  collectSessionDays,
  formatPriceWithFrequency,
  formatSessionTimeRange,
  scopeSessionsForClosedCard,
  sessionDurationMinutes,
  sessionSeasonMeta,
  sortSessionsByDay,
} from "@/lib/session-display";
import {
  sessionMatchesStartTime,
  type StartTimeBucket,
} from "@/lib/activity-filters";
import OrgLogoMark from "@/components/OrgLogoMark";
import {
  ArrowRight,
  ArrowUpRight,
  Calendar,
  ChevronDown,
  Clock,
  Info,
  MapPin,
  Users,
} from "lucide-react";

interface Props {
  activity: EnrichedActivity;
  /** Active day filters (including days parsed from search) to scope closed-card times. */
  selectedDays?: string[];
  /** Active start-time bucket filters to further scope closed-card times when day-filtered. */
  selectedStartTimes?: StartTimeBucket[];
  /** Controlled expand state for accordion (one open at a time). */
  expanded?: boolean;
  onToggle?: () => void;
}

const DAY_SHORT: Record<string, string> = {
  Monday: "Mon",
  Tuesday: "Tue",
  Wednesday: "Wed",
  Thursday: "Thu",
  Friday: "Fri",
  Saturday: "Sat",
  Sunday: "Sun",
};

const MONTH_SHORT: Record<string, string> = {
  January: "Jan",
  February: "Feb",
  March: "Mar",
  April: "Apr",
  May: "May",
  June: "Jun",
  July: "Jul",
  August: "Aug",
  September: "Sep",
  October: "Oct",
  November: "Nov",
  December: "Dec",
};

function shortDaySummary(days: string[]): string | null {
  const range = formatDayRange(days);
  if (!range) return null;
  return range.replace(
    /\b(Monday|Tuesday|Wednesday|Thursday|Friday|Saturday|Sunday)\b/g,
    (day) => DAY_SHORT[day] ?? day
  );
}

function shortDateRange(range: string | null): string | null {
  if (!range) return null;
  return range
    .replace(
      /\b(January|February|March|April|May|June|July|August|September|October|November|December)\b/g,
      (month) => MONTH_SHORT[month] ?? month
    )
    .replace(/\s*[–—-]\s*/g, "–");
}

function displayPrimaryCategory(raw: string | null | undefined): string | null {
  const tokens = splitSubcategories(raw)
    .map((t) => normalizePrimaryCategory(t))
    .filter((t): t is string => Boolean(t));
  if (tokens.length > 0) return tokens[0];
  return normalizePrimaryCategory(raw);
}

export default function GroupedActivityCard({
  activity,
  selectedDays,
  selectedStartTimes,
  expanded: expandedProp,
  onToggle,
}: Props) {
  const sessions = useMemo(
    () => sortSessionsByDay(activity.sessions ?? []),
    [activity.sessions]
  );
  const expanded = Boolean(expandedProp);

  const category = displayPrimaryCategory(activity["Primary Category"]);
  const subcategory = displaySubcategory(activity.Subcategory);
  const taxonomyPill = [category, subcategory].filter(Boolean).join(" • ");
  const categoryPillStyle = getCategoryPillStyle(category);

  const provider =
    activity.organization?.["Organization Name"] ??
    activity["Default Location Name"] ??
    "";
  const organizationProfile = ORGANIZATION_PAGES_ENABLED
    ? getOrganizationProfileForActivity(activity)
    : undefined;
  const ageRange = formatAgeRange(
    activity["Age Minimum"],
    activity["Age Maximum"]
  );
  const daySummary = shortDaySummary(collectSessionDays(sessions));
  const crossStreets = activity.location?.["Cross Streets"]?.trim() || "";
  const locationLabel =
    crossStreets ||
    activity.location?.["Location Name"]?.trim() ||
    activity.location?.["Neighborhood"]?.trim() ||
    activity["Default Location Name"]?.trim() ||
    "";
  const website =
    safeExternalUrl(activity["Registration URL"]) ||
    safeExternalUrl(activity["Source URL"]) ||
    safeExternalUrl(activity.organization?.Website) ||
    safeExternalUrl(activity.location?.Website) ||
    null;
  const cardNotes = useMemo(() => {
    const dayNotePairs: { day: string | null; note: string }[] = [];
    const distinctSessionNotes = new Set<string>();
    for (const session of sessions) {
      const note = session.Notes?.trim();
      if (!note) continue;
      distinctSessionNotes.add(note);
      const day = parseDaysOfWeek(session["Days of the Week"])[0] ?? null;
      dayNotePairs.push({ day, note });
    }
    if (distinctSessionNotes.size > 1) {
      const seen = new Set<string>();
      const lines: string[] = [];
      for (const { day, note } of dayNotePairs) {
        const line = day ? `${day}: ${note}` : note;
        if (!seen.has(line)) {
          seen.add(line);
          lines.push(line);
        }
      }
      return lines;
    }
    const single =
      activity["Notes"]?.trim() ||
      (distinctSessionNotes.size === 1 ? [...distinctSessionNotes][0] : null);
    return single ? [single] : [];
  }, [activity, sessions]);
  const priceLabel = formatPriceWithFrequency(sessions);
  const { src: imgSrc, isLogo, textFallback } = resolveActivityImage(activity);
  const { seasonBadge, dateRange } = sessionSeasonMeta(sessions);
  const {
    closedDaySummary,
    singleStartTime,
    hasMultipleStartTimes,
    validTimeSessionCount,
  } = useMemo(() => {
    const scoped = scopeSessionsForClosedCard(sessions, {
      selectedDays,
      matchesStartTime:
        selectedStartTimes && selectedStartTimes.length > 0
          ? (startTime) =>
              selectedStartTimes.some((bucket) =>
                sessionMatchesStartTime(startTime, bucket)
              )
          : undefined,
    });
    const summary = closedCardStartTimeSummary(scoped.sessions);
    return {
      closedDaySummary: shortDaySummary(scoped.days),
      ...summary,
    };
  }, [sessions, selectedDays, selectedStartTimes]);

  function toggleExpanded() {
    onToggle?.();
  }

  if (expanded) {
    const seasonLine = [seasonBadge, dateRange].filter(Boolean).join(": ");
    const mobileDateLabel =
      shortDateRange(dateRange) || seasonBadge || daySummary;
    const description = activity["Description"]?.trim() || "";
    return (
      <article className="open-class-card flex h-full flex-col overflow-hidden rounded-[1.35rem] border border-[#E8E2D8] bg-white shadow-[0_12px_32px_rgba(29,43,75,0.08)] xl:col-span-2">
        <div className="open-class-card__header relative flex flex-1 flex-col gap-3.5 p-4 sm:gap-4 sm:p-5">
          {/* Header: mobile = [logo | pill + title] then full-width description; sm+ = logo | divider | pill + title + description */}
          <div className="relative z-[1] grid grid-cols-[auto_minmax(0,1fr)] items-start gap-x-3 gap-y-2.5 sm:grid-cols-[144px_1px_minmax(0,1fr)] sm:grid-rows-[auto_1fr] sm:items-stretch sm:gap-x-4 sm:gap-y-0">
            <div className="flex w-[88px] flex-shrink-0 flex-col items-center justify-center sm:row-span-2 sm:w-[144px]">
              <div className="flex h-[64px] w-full items-center justify-center overflow-hidden rounded-xl border border-[#E5DFD5] bg-white px-2 py-1.5 sm:h-[100px] sm:px-2.5 sm:py-2">
                <OrgLogoMark
                  src={imgSrc}
                  alt={provider || activity["Activity Name"]}
                  textFallback={textFallback}
                  isLogo={isLogo}
                  className="max-h-full max-w-full object-contain"
                  textClassName="text-[11px] sm:text-[13px]"
                />
              </div>
              {provider && !textFallback && (
                <p className="mt-1 line-clamp-2 text-center text-[10px] font-semibold leading-tight text-[#1D2B4B]/80 sm:mt-1.5">
                  {organizationProfile ? (
                    <Link
                      href={`/organizations/${organizationProfile.slug}`}
                      className="underline decoration-[#E8E1D5] underline-offset-2 transition-colors hover:text-[#1D2B4B] hover:decoration-[#F6B346]"
                    >
                      {provider}
                    </Link>
                  ) : (
                    provider
                  )}
                </p>
              )}
            </div>

            <div
              className="hidden w-px flex-shrink-0 self-stretch bg-[#E5E0D8] sm:row-span-2 sm:block"
              aria-hidden
            />

            <div className="flex min-w-0 flex-col items-start sm:col-start-3 sm:row-start-1 sm:pt-0.5">
              {taxonomyPill && (
                <span
                  className="inline-flex max-w-full truncate rounded-full px-2.5 py-[3px] text-[11px] font-semibold leading-[1.25] tracking-wide sm:py-0.5 sm:text-[10px] sm:leading-normal"
                  style={{
                    backgroundColor: categoryPillStyle.background,
                    color: categoryPillStyle.color,
                  }}
                >
                  {taxonomyPill}
                </span>
              )}
              <h3 className="mt-1.5 text-[1.05rem] font-extrabold leading-snug tracking-tight text-[#1D2B4B] sm:mt-2 sm:text-[1.15rem]">
                {activity["Activity Name"]}
              </h3>
            </div>

            {description && (
              <p className="col-span-2 text-[13px] leading-relaxed text-[#6B6578] sm:col-span-1 sm:col-start-3 sm:row-start-2 sm:mt-1.5 sm:self-start sm:text-[14px]">
                {description}
              </p>
            )}
          </div>

          {/* Info row: age pill + season/date + location (single row on mobile) */}
          <div className="relative z-[1] flex flex-nowrap items-center gap-1.5 overflow-hidden sm:flex-wrap sm:gap-x-3.5 sm:gap-y-2.5 sm:overflow-visible">
            {ageRange && (
              <span className="inline-flex flex-shrink-0 items-center gap-1 whitespace-nowrap rounded-full bg-[#FFE8C2] px-2 py-0.5 text-[11.5px] font-bold text-[#7A4B2A] sm:gap-1.5 sm:px-3.5 sm:py-1.5 sm:text-[14px]">
                <Users className="h-3 w-3 flex-shrink-0 sm:h-4 sm:w-4" aria-hidden />
                {ageRange}
              </span>
            )}
            {(seasonLine || daySummary) && (
              <>
                {ageRange && (
                  <span
                    className="h-3.5 w-px flex-shrink-0 bg-[#E5E0D8] sm:h-[18px]"
                    aria-hidden
                  />
                )}
                <span className="inline-flex min-w-0 shrink items-center gap-1 text-[11.5px] font-semibold text-[#1D2B4B] sm:gap-1.5 sm:text-[14.5px]">
                  <Calendar className="h-3 w-3 flex-shrink-0 text-[#6B6578] sm:h-4 sm:w-4" aria-hidden />
                  <span className="truncate sm:hidden">{mobileDateLabel}</span>
                  <span className="hidden truncate sm:inline">
                    {seasonLine || daySummary}
                  </span>
                </span>
              </>
            )}
            {locationLabel && (
              <>
                {(ageRange || seasonLine || daySummary) && (
                  <span
                    className="h-3.5 w-px flex-shrink-0 bg-[#E5E0D8] sm:h-[18px]"
                    aria-hidden
                  />
                )}
                <span className="inline-flex min-w-0 shrink items-center gap-1 text-[11.5px] font-semibold text-[#1D2B4B] sm:gap-1.5 sm:text-[14.5px]">
                  <MapPin className="h-3 w-3 flex-shrink-0 text-[#6B6578] sm:h-4 sm:w-4" aria-hidden />
                  <span className="truncate">{locationLabel}</span>
                </span>
              </>
            )}
          </div>

          {(website || organizationProfile) && (
            <div className="relative z-[1] -mt-1 flex flex-wrap items-center gap-x-4 gap-y-1.5">
              {website && (
                <a
                  href={website}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex w-fit items-center gap-1 text-[12px] font-semibold text-[#3B6EA5] transition-colors hover:text-[#1D2B4B] hover:underline"
                >
                  <span>Website</span>
                  <ArrowUpRight className="h-3.5 w-3.5 flex-shrink-0" aria-hidden />
                </a>
              )}
              {organizationProfile && (
                <Link
                  href={`/organizations/${organizationProfile.slug}`}
                  className="inline-flex w-fit items-center gap-1 text-[12px] font-semibold text-[#1D2B4B] transition-colors hover:text-[#B86E08] hover:underline"
                >
                  <span>View organization page</span>
                  <ArrowRight className="h-3.5 w-3.5 flex-shrink-0 text-[#B86E08]" aria-hidden />
                </Link>
              )}
            </div>
          )}

          <p className="relative z-[1] text-[13px] font-bold text-[#1D2B4B]">
            {priceLabel}
          </p>

          {cardNotes.length > 0 && (
            <div
              className="relative z-[1] flex flex-wrap gap-2"
              aria-label="Notes"
            >
              {cardNotes.map((line) => (
                <span
                  key={line}
                  className="inline-flex max-w-full items-start gap-1.5 rounded-2xl border border-[#E8E1D5] bg-[#F8F5F0] px-3 py-1.5 text-[12px] font-medium leading-snug text-[#5A5466]"
                >
                  <Info
                    className="mt-0.5 h-3.5 w-3.5 flex-shrink-0 text-[#8A8094]"
                    aria-hidden
                  />
                  <span className="break-words">{line}</span>
                </span>
              ))}
            </div>
          )}

          {/* Plain class-time schedule (non-interactive) */}
          {sessions.length > 0 && (
            <div className="relative z-[1]">
              <h4 className="text-[13px] font-bold text-[#1D2B4B]">
                Class times
              </h4>
              <ul className="mt-2.5 space-y-2">
                {sessions.map((session) => {
                  const id = session["Session ID"];
                  const day =
                    parseDaysOfWeek(session["Days of the Week"])[0] ?? "Day TBA";
                  const time = formatSessionTimeRange(
                    session["Start Time"],
                    session["End Time"]
                  );
                  const mins = sessionDurationMinutes(
                    session["Start Time"],
                    session["End Time"]
                  );
                  return (
                    <li
                      key={id}
                      className="flex w-full items-center gap-3 rounded-xl border border-[#E8E2D8] bg-[#FBF9F6] px-3 py-2.5"
                    >
                      <span className="min-w-0 flex-1 text-[13px] font-semibold text-[#1D2B4B]">
                        {day}
                      </span>
                      <span className="text-[12px] font-medium text-[#374151]">
                        {time}
                      </span>
                      {mins != null && (
                        <span className="w-12 text-right text-[12px] text-[#9CA3AF]">
                          {mins} min
                        </span>
                      )}
                    </li>
                  );
                })}
              </ul>
            </div>
          )}
        </div>

        <div className="flex justify-center pb-3 pt-0">
          <button
            type="button"
            onClick={toggleExpanded}
            className="flex h-8 w-8 items-center justify-center rounded-full border border-[#E8E2D8] text-[#6B6578] transition-colors hover:bg-[#FFF6F0]"
            aria-label="Collapse class times"
          >
            <ChevronDown className="h-4 w-4 rotate-180" />
          </button>
        </div>
      </article>
    );
  }

  return (
    <article className="flex h-full flex-col overflow-hidden rounded-[14px] border border-[#E8E4DC] bg-white shadow-[0_4px_16px_rgba(29,43,75,0.06)]">
      <div className="flex flex-1 flex-col px-4 pb-3.5 pt-4 sm:px-5">
        {/* Header: logo | title + org */}
        <div className="flex items-start gap-3">
          <div className="flex h-[68px] w-[68px] flex-shrink-0 items-center justify-center overflow-hidden rounded-xl border border-[#E5DFD5] bg-white sm:h-[76px] sm:w-[76px]">
            <OrgLogoMark
              src={imgSrc}
              alt={provider || activity["Activity Name"]}
              textFallback={textFallback}
              isLogo={isLogo}
              className={
                isLogo
                  ? "h-full w-full object-contain p-1.5"
                  : "h-full w-full object-cover"
              }
              textClassName="text-[10px] sm:text-[11px] px-1.5"
            />
          </div>
          <div className="min-w-0 flex-1 pt-0.5">
            {category && (
              <span
                className="mb-1.5 inline-flex max-w-full truncate rounded-full px-2.5 py-1 text-[11.5px] font-semibold leading-[1.2] tracking-wide sm:mb-1 sm:px-2 sm:py-0.5 sm:text-[9px] sm:leading-normal"
                style={{
                  backgroundColor: categoryPillStyle.background,
                  color: categoryPillStyle.color,
                }}
              >
                {category}
              </span>
            )}
            <h3 className="line-clamp-2 text-[15px] font-bold leading-snug tracking-tight text-[#1D2B4B]">
              {activity["Activity Name"]}
            </h3>
            {provider && (
              <p className="mt-0.5 truncate text-[13px] text-[#8A8494]">
                {organizationProfile ? (
                  <Link
                    href={`/organizations/${organizationProfile.slug}`}
                    className="text-[#5A5466] underline decoration-[#E8E1D5] underline-offset-2 transition-colors hover:text-[#1D2B4B] hover:decoration-[#F6B346]"
                  >
                    {provider}
                  </Link>
                ) : (
                  provider
                )}
              </p>
            )}
          </div>
        </div>

        {/* Meta: ages + days + valid start time (or "View X class times") then location on both mobile and desktop */}
        <div
          className={`mb-3 mt-3.5 text-[11px] text-[#4B5563] sm:block sm:overflow-visible sm:text-[12px] ${
            hasMultipleStartTimes
              ? "block"
              : "flex flex-nowrap items-center gap-1.5 overflow-hidden"
          }`}
        >
          <div
            className={`${
              hasMultipleStartTimes
                ? "flex flex-nowrap items-center gap-1.5 overflow-hidden"
                : "contents"
            } sm:flex sm:flex-wrap sm:items-center sm:gap-x-3 sm:gap-y-1.5`}
          >
            {ageRange && (
              <p className="inline-flex flex-shrink-0 items-center gap-1 whitespace-nowrap sm:gap-1.5">
                <Users
                  className="h-3 w-3 flex-shrink-0 text-[#6B6578] sm:h-3.5 sm:w-3.5"
                  aria-hidden
                />
                <span>{ageRange}</span>
              </p>
            )}
            {ageRange &&
              (closedDaySummary ||
                singleStartTime ||
                hasMultipleStartTimes ||
                (!hasMultipleStartTimes && locationLabel)) && (
                <span
                  className="h-3 w-px flex-shrink-0 bg-[#E5E0D8] sm:hidden"
                  aria-hidden
                />
              )}
            {closedDaySummary ? (
              <p className="inline-flex flex-shrink-0 items-center gap-1 whitespace-nowrap sm:min-w-0 sm:flex-shrink sm:gap-1.5">
                <Calendar
                  className="h-3 w-3 flex-shrink-0 text-[#6B6578] sm:h-3.5 sm:w-3.5"
                  aria-hidden
                />
                <span className="truncate">
                  {closedDaySummary}
                  {singleStartTime && <span> · {singleStartTime}</span>}
                </span>
              </p>
            ) : singleStartTime ? (
              <p className="inline-flex flex-shrink-0 items-center gap-1 whitespace-nowrap sm:gap-1.5">
                <Clock
                  className="h-3 w-3 flex-shrink-0 text-[#6B6578] sm:h-3.5 sm:w-3.5"
                  aria-hidden
                />
                <span>{singleStartTime}</span>
              </p>
            ) : null}
            {hasMultipleStartTimes && (
              <>
                {closedDaySummary && (
                  <span
                    className="h-3 w-px flex-shrink-0 bg-[#E5E0D8] sm:hidden"
                    aria-hidden
                  />
                )}
                <button
                  type="button"
                  onClick={toggleExpanded}
                  className="inline-flex flex-shrink-0 items-center gap-1 whitespace-nowrap font-semibold text-[#3B6EA5] transition-colors hover:text-[#1D2B4B] hover:underline sm:gap-1.5"
                >
                  <Clock
                    className="hidden h-3.5 w-3.5 flex-shrink-0 sm:inline-block"
                    aria-hidden
                  />
                  <span>View {validTimeSessionCount} class times</span>
                </button>
              </>
            )}
          </div>
          {!hasMultipleStartTimes &&
            (closedDaySummary || singleStartTime) &&
            locationLabel && (
              <span
                className="h-3 w-px flex-shrink-0 bg-[#E5E0D8] sm:hidden"
                aria-hidden
              />
            )}
          {locationLabel && (
            <p
              className={`inline-flex max-w-full min-w-0 shrink items-center gap-1 sm:gap-1.5 ${
                hasMultipleStartTimes ? "mt-1.5" : ""
              } ${
                ageRange ||
                closedDaySummary ||
                singleStartTime ||
                hasMultipleStartTimes
                  ? "sm:mt-2"
                  : ""
              }`}
            >
              <MapPin
                className="h-3 w-3 flex-shrink-0 text-[#6B6578] sm:h-3.5 sm:w-3.5"
                aria-hidden
              />
              <span className="truncate">{locationLabel}</span>
            </p>
          )}
        </div>

        {/* Footer: price / frequency | View class times */}
        <div className="mt-auto flex flex-nowrap items-center justify-between gap-2 border-t border-[#EEE9E1] pt-3">
          <p
            title={priceLabel}
            className="min-w-0 flex-1 truncate whitespace-nowrap text-[11.5px] font-bold leading-none text-[#1D2B4B] sm:text-[12px]"
          >
            {priceLabel}
          </p>
          <button
            type="button"
            onClick={toggleExpanded}
            className="inline-flex flex-shrink-0 items-center gap-0.5 whitespace-nowrap text-[11.5px] font-semibold leading-none text-[#3B6EA5] transition-colors hover:text-[#1D2B4B] sm:text-[12px]"
          >
            View class times
            <ChevronDown className="h-3.5 w-3.5 flex-shrink-0" aria-hidden />
          </button>
        </div>
      </div>
    </article>
  );
}
