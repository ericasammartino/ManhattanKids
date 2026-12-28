"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  ChevronDown,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import HandDrawnIcon from "@/components/HandDrawnIcon";
import {
  MOBILE_RAIL_CARD_CLASS,
  MOBILE_RAIL_IMAGE_SIZES,
  MobileGroupOptionsSheet,
  MobileListingSquareCard,
} from "@/components/MobileListingSquareCard";
import OrgLogoMark from "@/components/OrgLogoMark";
import type {
  CalendarGroupSummary,
  CalendarMonthPayload,
} from "@/lib/calendar-month";
import { formatMonthKey } from "@/lib/calendar-month";

const WEEKDAY_HEADERS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

type Props = {
  initialMonth: CalendarMonthPayload;
  initialSelectedSortKey: number;
  todaySortKey: number;
};

function monthHeading(year: number, month1: number): string {
  return new Date(year, month1 - 1, 1).toLocaleDateString("en-US", {
    month: "long",
    year: "numeric",
  });
}

function formatFullDayHeading(sortKey: number): string {
  const year = Math.floor(sortKey / 10000);
  const month1 = Math.floor((sortKey % 10000) / 100);
  const day = sortKey % 100;
  return new Date(year, month1 - 1, day).toLocaleDateString("en-US", {
    weekday: "long",
    month: "long",
    day: "numeric",
    year: "numeric",
  });
}

function shiftMonth(year: number, month1: number, delta: number): {
  year: number;
  month: number;
} {
  const next = new Date(year, month1 - 1 + delta, 1);
  return { year: next.getFullYear(), month: next.getMonth() + 1 };
}

export default function MonthlyCalendarView({
  initialMonth,
  initialSelectedSortKey,
  todaySortKey,
}: Props) {
  const router = useRouter();
  const pathname = usePathname();
  const cacheRef = useRef<Map<string, CalendarMonthPayload>>(
    new Map([[initialMonth.monthKey, initialMonth]])
  );

  const [monthData, setMonthData] = useState<CalendarMonthPayload>(initialMonth);
  const [selectedSortKey, setSelectedSortKey] = useState<number>(
    initialSelectedSortKey
  );
  const [loadingMonthKey, setLoadingMonthKey] = useState<string | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [expandedKey, setExpandedKey] = useState<string | null>(null);
  const [mobileSheetKey, setMobileSheetKey] = useState<string | null>(null);

  const selectDay = useCallback((sortKey: number) => {
    setSelectedSortKey(sortKey);
    setExpandedKey(null);
    setMobileSheetKey(null);
  }, []);

  useEffect(() => {
    const params = new URLSearchParams();
    params.set("day", String(selectedSortKey));
    const next = params.toString();
    const current = window.location.search.replace(/^\?/, "");
    if (next === current) return;
    router.replace(`${pathname}?${next}`, { scroll: false });
  }, [selectedSortKey, pathname, router]);

  const loadMonth = useCallback(
    async (year: number, month1: number, preferredSortKey?: number) => {
      const key = formatMonthKey(year, month1);
      setLoadError(null);

      const applyMonth = (payload: CalendarMonthPayload) => {
        setMonthData(payload);
        if (preferredSortKey && payload.days[preferredSortKey]) {
          selectDay(preferredSortKey);
          return;
        }
        if (payload.days[todaySortKey]) {
          selectDay(todaySortKey);
          return;
        }
        const firstDayKey = year * 10000 + month1 * 100 + 1;
        selectDay(firstDayKey);
      };

      const cached = cacheRef.current.get(key);
      if (cached) {
        applyMonth(cached);
        return;
      }

      setLoadingMonthKey(key);
      try {
        const response = await fetch(`/api/calendar?month=${key}`);
        if (!response.ok) {
          throw new Error(`Calendar request failed (${response.status})`);
        }
        const payload = (await response.json()) as CalendarMonthPayload;
        cacheRef.current.set(key, payload);
        applyMonth(payload);
      } catch (err) {
        console.error("Failed to load calendar month", err);
        setLoadError("Could not load that month. Please try again.");
      } finally {
        setLoadingMonthKey((current) => (current === key ? null : current));
      }
    },
    [todaySortKey, selectDay]
  );

  const handleStepMonth = (delta: number) => {
    const { year, month } = shiftMonth(monthData.year, monthData.month, delta);
    if (year < 2024 || year > 2032) return;
    void loadMonth(year, month);
  };

  const handleGoToday = () => {
    const year = Math.floor(todaySortKey / 10000);
    const month1 = Math.floor((todaySortKey % 10000) / 100);
    if (monthData.year === year && monthData.month === month1) {
      selectDay(todaySortKey);
      return;
    }
    void loadMonth(year, month1, todaySortKey);
  };

  const cells = useMemo(() => {
    const list: Array<{ day: number; sortKey: number } | null> = [];
    for (let i = 0; i < monthData.firstWeekday; i += 1) {
      list.push(null);
    }
    for (let day = 1; day <= monthData.daysInMonth; day += 1) {
      const sortKey = monthData.year * 10000 + monthData.month * 100 + day;
      list.push({ day, sortKey });
    }
    return list;
  }, [monthData]);

  const activeDay = monthData.days[selectedSortKey] ?? null;
  const activeDayHeading = formatFullDayHeading(selectedSortKey);
  const isTodaySelected = selectedSortKey === todaySortKey;
  const isLoading = loadingMonthKey !== null;

  const activeMobileSheetGroup = useMemo(() => {
    if (!activeDay || !mobileSheetKey) return null;
    return (
      activeDay.timed.find((group) => group.key === mobileSheetKey) ??
      activeDay.allDay.find((group) => group.key === mobileSheetKey) ??
      null
    );
  }, [activeDay, mobileSheetKey]);

  return (
    <div className="mt-6 grid grid-cols-1 items-start gap-6 lg:grid-cols-[360px_minmax(0,1fr)] lg:gap-8">
      <div className="sketch-card-storybook bg-white p-4 sm:p-5 lg:sticky lg:top-[6.25rem]">
        <div className="flex items-center justify-between gap-2">
          <h2 className="font-heading text-lg font-extrabold tracking-tight text-[#292336]">
            {monthHeading(monthData.year, monthData.month)}
          </h2>
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={handleGoToday}
              disabled={isLoading}
              className="sketch-pill bg-[#FAF7F2] px-2.5 py-1 text-[11px] font-bold text-[#292336] transition hover:bg-white disabled:opacity-50"
            >
              Today
            </button>
            <button
              type="button"
              onClick={() => handleStepMonth(-1)}
              disabled={isLoading}
              aria-label="Previous month"
              className="sketch-pill inline-flex h-8 w-8 items-center justify-center bg-white text-[#292336] transition hover:bg-[#FAF7F2] disabled:opacity-50"
            >
              <ChevronLeft className="h-4 w-4" aria-hidden />
            </button>
            <button
              type="button"
              onClick={() => handleStepMonth(1)}
              disabled={isLoading}
              aria-label="Next month"
              className="sketch-pill inline-flex h-8 w-8 items-center justify-center bg-white text-[#292336] transition hover:bg-[#FAF7F2] disabled:opacity-50"
            >
              <ChevronRight className="h-4 w-4" aria-hidden />
            </button>
          </div>
        </div>

        <div className="mt-4 grid grid-cols-7 text-center text-[11px] font-extrabold uppercase tracking-wider text-[#8A8494]">
          {WEEKDAY_HEADERS.map((label) => (
            <div key={label} className="py-1.5">
              {label}
            </div>
          ))}
        </div>

        <div
          className={`mt-1 grid grid-cols-7 gap-1 transition-opacity ${
            isLoading ? "opacity-55" : "opacity-100"
          }`}
          role="grid"
          aria-label={`Calendar for ${monthHeading(monthData.year, monthData.month)}`}
        >
          {cells.map((cell, idx) => {
            if (!cell) {
              return <div key={`empty-${idx}`} aria-hidden className="h-11" />;
            }
            const dayInfo = monthData.days[cell.sortKey];
            const count = dayInfo?.totalGroups ?? 0;
            const selected = cell.sortKey === selectedSortKey;
            const isToday = cell.sortKey === todaySortKey;
            return (
              <button
                key={cell.sortKey}
                type="button"
                onClick={() => selectDay(cell.sortKey)}
                aria-pressed={selected}
                aria-label={`${formatFullDayHeading(cell.sortKey)}, ${count} ${count === 1 ? "option" : "options"}`}
                className={`relative flex h-11 flex-col items-center justify-center rounded-xl text-[13px] font-bold transition ${
                  selected
                    ? "bg-[#292336] text-white shadow-[0_4px_12px_rgba(41,35,54,0.2)]"
                    : isToday
                      ? "border border-[#E6D38A] bg-[#FFEEAE] text-[#292336] hover:bg-[#F7E396]"
                      : count > 0
                        ? "bg-[#FAF7F2]/70 text-[#292336] hover:bg-[#F3ECE0]"
                        : "text-[#9B95A6] hover:bg-[#FAF7F2]"
                }`}
              >
                <span className="tabular-nums leading-none">{cell.day}</span>
                {count > 0 && (
                  <span
                    className={`mt-1 h-1.5 w-1.5 rounded-full ${
                      selected ? "bg-[#FFEEAE]" : "bg-[#292336]/55"
                    }`}
                    aria-hidden
                  />
                )}
              </button>
            );
          })}
        </div>

        <div className="mt-4 flex items-center justify-between sketch-border-t pt-3 text-[11.5px] font-semibold text-[#6B6578]">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-[#292336]/55" aria-hidden />
            Options available
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span
              className="h-2.5 w-2.5 rounded-full border border-[#E6D38A] bg-[#FFEEAE]"
              aria-hidden
            />
            Today
          </span>
        </div>

        {loadError && (
          <p className="mt-3 rounded-xl bg-[#FDF2F2] px-3 py-2 text-xs font-semibold text-[#9B2C2C]">
            {loadError}
          </p>
        )}
      </div>

      <div className="min-w-0">
        <div className="flex flex-wrap items-baseline justify-between gap-2 sketch-border-b-storybook pb-3">
          <div>
            <h2 className="font-heading text-xl font-extrabold tracking-tight text-[#292336] sm:text-2xl">
              {activeDayHeading}
            </h2>
            <p className="mt-0.5 text-[13px] font-semibold text-[#6B6578]">
              {isTodaySelected ? "Today · " : ""}
              {activeDay
                ? `${activeDay.totalGroups} ${activeDay.totalGroups === 1 ? "option" : "options"} available`
                : "No options listed"}
            </p>
          </div>
        </div>

        {!activeDay || activeDay.totalGroups === 0 ? (
          <p className="sketch-card-dashed mt-5 bg-[#FAF7F2] px-4 py-8 text-center text-sm text-[#5A5466]">
            No daily listings scheduled for {activeDayHeading}. Try selecting
            another day on the calendar.
          </p>
        ) : (
          <div className="mt-5 space-y-6">
            {activeDay.timed.length > 0 && (
              <CalendarGroupSection
                title="Timed"
                headingId="calendar-timed-heading"
                groups={activeDay.timed}
                dayLabel={activeDayHeading}
                expandedKey={expandedKey}
                setExpandedKey={setExpandedKey}
                mobileSheetKey={mobileSheetKey}
                setMobileSheetKey={setMobileSheetKey}
              />
            )}
            {activeDay.allDay.length > 0 && (
              <CalendarGroupSection
                title="All-day drop-ins"
                headingId="calendar-all-day-heading"
                groups={activeDay.allDay}
                dayLabel={activeDayHeading}
                expandedKey={expandedKey}
                setExpandedKey={setExpandedKey}
                mobileSheetKey={mobileSheetKey}
                setMobileSheetKey={setMobileSheetKey}
              />
            )}
          </div>
        )}
      </div>

      {activeMobileSheetGroup && (
        <MobileGroupOptionsSheet
          open
          title={activeMobileSheetGroup.title}
          subtitle={
            [activeMobileSheetGroup.timeLabel, activeMobileSheetGroup.orgLabel]
              .filter(Boolean)
              .join(" · ") || null
          }
          options={activeMobileSheetGroup.options.map((option) => ({
            id: option.id,
            href: option.href,
            name: option.name,
            meta: [option.ageLabel, option.priceLabel, option.timeLabel]
              .filter(Boolean)
              .join(" · "),
          }))}
          onClose={() => setMobileSheetKey(null)}
        />
      )}
    </div>
  );
}

function CalendarGroupSection({
  title,
  headingId,
  groups,
  dayLabel,
  expandedKey,
  setExpandedKey,
  mobileSheetKey,
  setMobileSheetKey,
}: {
  title: string;
  headingId: string;
  groups: CalendarGroupSummary[];
  dayLabel: string;
  expandedKey: string | null;
  setExpandedKey: (
    value: string | null | ((current: string | null) => string | null)
  ) => void;
  mobileSheetKey: string | null;
  setMobileSheetKey: (value: string | null) => void;
}) {
  return (
    <section aria-labelledby={headingId}>
      <h3
        id={headingId}
        className="mb-2 text-[12px] font-extrabold uppercase tracking-[0.12em] text-[#8A8494]"
      >
        {title}
      </h3>

      <div className="relative -mx-5 overflow-hidden md:hidden">
        <ul
          className="no-scrollbar flex flex-nowrap items-stretch gap-3.5 overflow-x-auto px-5 pb-1.5 pt-0.5 scroll-px-5 snap-x snap-proximity"
          aria-label={`${title} listings on ${dayLabel}`}
        >
          {groups.map((group) => {
            const grouped = group.options.length > 1;
            const secondaryMeta = grouped
              ? `${group.options.length} options`
              : group.ageLabel || group.priceLabel || null;

            return (
              <li
                key={group.key}
                className={MOBILE_RAIL_CARD_CLASS}
              >
                <MobileListingSquareCard
                  title={group.title}
                  href={group.href}
                  orgName={group.orgLabel}
                  category={group.category}
                  imageSrc={group.imageSrc}
                  imageFit={group.imageFit}
                  imageAlt={group.imageAlt}
                  textFallback={group.orgLabel}
                  timeLabel={group.timeLabel}
                  secondaryMeta={secondaryMeta}
                  grouped={grouped}
                  expanded={mobileSheetKey === group.key}
                  onOpenGroup={
                    grouped ? () => setMobileSheetKey(group.key) : undefined
                  }
                  variant="rail"
                  sizes={MOBILE_RAIL_IMAGE_SIZES}
                />
              </li>
            );
          })}
        </ul>
        {groups.length > 1 && (
          <div
            className="pointer-events-none absolute inset-y-0 right-0 w-7 bg-gradient-to-l from-[#FDFBF7]/90 via-[#FDFBF7]/35 to-transparent"
            aria-hidden
          />
        )}
      </div>

      <ul
        className="sketch-card sketch-divide-y hidden overflow-hidden bg-white md:block"
        aria-label={`${title} listings on ${dayLabel}`}
      >
        {groups.map((group) => {
          const grouped = group.options.length > 1;
          const expanded = expandedKey === group.key;

          const summary = (
            <>
              <p className="w-[4.5rem] shrink-0 text-[12px] font-extrabold tabular-nums text-[#292336] sm:w-[5.25rem] sm:text-[13px]">
                {group.timeLabel}
              </p>
              <div className="sketch-logo-box flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden bg-[#FAF7F2]">
                <OrgLogoMark
                  src={group.logoSrc}
                  alt={
                    group.orgLabel
                      ? `${group.orgLabel} logo`
                      : "Organization logo"
                  }
                  textFallback={group.orgLabel}
                  isLogo={Boolean(group.logoSrc)}
                  className="max-h-8 max-w-[2.25rem] object-contain"
                  textClassName="text-[8px]"
                />
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate text-[14px] font-extrabold text-[#292336]">
                  {group.title}
                </p>
                {(group.orgLabel || group.crossStreets) && (
                  <p className="truncate text-[12px] font-medium text-[#8A8494]">
                    {[group.orgLabel, group.crossStreets]
                      .filter(Boolean)
                      .join(" · ")}
                  </p>
                )}
                <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11.5px] font-semibold text-[#6B6578]">
                  {group.ageLabel && (
                    <span className="inline-flex items-center gap-1">
                      <HandDrawnIcon name="person" className="h-3.5 w-3.5 shrink-0" />
                      {group.ageLabel}
                    </span>
                  )}
                  {group.priceLabel && <span>{group.priceLabel}</span>}
                  {group.registrationLabel && (
                    <span>{group.registrationLabel}</span>
                  )}
                  {grouped && <span>{group.options.length} options</span>}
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
            <li key={group.key}>
              {grouped ? (
                <div>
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
                      {group.options.map((option) => (
                        <li key={option.id}>
                          <Link
                            href={option.href}
                            className="flex items-center justify-between gap-3 rounded-xl px-2 py-2.5 transition-colors hover:bg-white"
                          >
                            <div className="min-w-0">
                              <p className="truncate text-[13px] font-bold text-[#292336]">
                                {option.name}
                              </p>
                              <p className="mt-0.5 text-[11.5px] font-semibold text-[#6B6578]">
                                {[
                                  option.ageLabel,
                                  option.priceLabel,
                                  option.timeLabel,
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
                      ))}
                    </ul>
                  )}
                </div>
              ) : (
                <Link
                  href={group.href}
                  className="flex items-center gap-3 px-3.5 py-3.5 transition-colors hover:bg-[#FAF7F2] sm:gap-4 sm:px-5"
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
