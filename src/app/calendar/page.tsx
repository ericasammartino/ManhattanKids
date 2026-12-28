import type { Metadata } from "next";
import Link from "next/link";
import HandDrawnIcon from "@/components/HandDrawnIcon";
import MonthlyCalendarView from "@/components/MonthlyCalendarView";
import PageBackLink from "@/components/PageBackLink";
import { buildCalendarMonthData } from "@/lib/calendar-month";
import { todayCalendarDay } from "@/lib/session-display";
import { calendarDayToSortKey } from "@/lib/upcoming-events";

export const metadata: Metadata = {
  title: "Full Calendar | Little City Life",
  description:
    "Browse the monthly calendar of drop-in classes, open play, events, exhibits, workshops, performances, and tours on the Upper West Side.",
};

type Props = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

function firstParam(value: string | string[] | undefined): string {
  if (Array.isArray(value)) return value[0]?.trim() ?? "";
  return value?.trim() ?? "";
}

function normalizeDayParam(rawDay: string, rawDate: string): string {
  if (/^\d{8}$/.test(rawDay)) return rawDay;
  const isoMatch = rawDate.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (isoMatch) return `${isoMatch[1]}${isoMatch[2]}${isoMatch[3]}`;
  return "";
}

function parseInitialSelection(
  rawDay: string,
  rawDate: string,
  rawMonth: string,
  today: { year: number; month: number; day: number }
): { year: number; monthIndex0: number; selectedSortKey: number } {
  const todaySortKey = calendarDayToSortKey(today);
  const normalizedDay = normalizeDayParam(rawDay, rawDate);

  if (normalizedDay) {
    const year = Number(normalizedDay.slice(0, 4));
    const month1 = Number(normalizedDay.slice(4, 6));
    const day = Number(normalizedDay.slice(6, 8));
    const daysInMonth = new Date(year, month1, 0).getDate();
    if (
      year >= 2024 &&
      year <= 2032 &&
      month1 >= 1 &&
      month1 <= 12 &&
      day >= 1 &&
      day <= daysInMonth
    ) {
      return {
        year,
        monthIndex0: month1 - 1,
        selectedSortKey: year * 10000 + month1 * 100 + day,
      };
    }
  }

  const monthMatch = rawMonth.match(/^(\d{4})-(\d{2})$/);
  if (monthMatch) {
    const year = Number(monthMatch[1]);
    const month1 = Number(monthMatch[2]);
    if (year >= 2024 && year <= 2032 && month1 >= 1 && month1 <= 12) {
      const sameAsTodayMonth = year === today.year && month1 - 1 === today.month;
      return {
        year,
        monthIndex0: month1 - 1,
        selectedSortKey: sameAsTodayMonth
          ? todaySortKey
          : year * 10000 + month1 * 100 + 1,
      };
    }
  }

  return {
    year: today.year,
    monthIndex0: today.month,
    selectedSortKey: todaySortKey,
  };
}

export default async function FullCalendarPage({ searchParams }: Props) {
  const params = await searchParams;
  const today = todayCalendarDay();
  const todaySortKey = calendarDayToSortKey(today);
  const { year, monthIndex0, selectedSortKey } = parseInitialSelection(
    firstParam(params.day),
    firstParam(params.date),
    firstParam(params.month),
    today
  );

  const initialMonth = buildCalendarMonthData(year, monthIndex0);

  return (
    <div className="mx-auto max-w-6xl px-5 pb-12 pt-5 md:px-6 md:pt-7">
      <PageBackLink />
      <header className="mt-4 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-heading text-3xl font-extrabold tracking-tight text-[#292336] sm:text-4xl">
            Full Calendar
          </h1>
          <p className="mt-2 max-w-2xl text-[15px] leading-relaxed text-[#5A5466]">
            Pick any day to see drop-in classes, open play, events, exhibits,
            workshops, performances, and tours on the Upper West Side.
          </p>
        </div>
        <Link
          href="/week"
          className="inline-flex items-center gap-1.5 text-[13px] font-bold text-[#292336] transition-colors hover:text-[#B85B2D]"
        >
          <span>This week view</span>
          <HandDrawnIcon name="arrow-right" className="h-4 w-4 shrink-0" />
        </Link>
      </header>

      <MonthlyCalendarView
        initialMonth={initialMonth}
        initialSelectedSortKey={selectedSortKey}
        todaySortKey={todaySortKey}
      />
    </div>
  );
}
