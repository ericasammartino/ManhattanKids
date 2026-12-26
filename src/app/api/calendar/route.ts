import { NextResponse } from "next/server";
import { buildCalendarMonthData } from "@/lib/calendar-month";
import { todayCalendarDay } from "@/lib/session-display";

export function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const rawMonth = searchParams.get("month")?.trim() ?? "";

  let year: number;
  let monthIndex0: number;

  const match = rawMonth.match(/^(\d{4})-(\d{2})$/);
  if (match) {
    const parsedYear = Number(match[1]);
    const parsedMonth = Number(match[2]);
    if (
      !Number.isFinite(parsedYear) ||
      !Number.isFinite(parsedMonth) ||
      parsedYear < 2024 ||
      parsedYear > 2032 ||
      parsedMonth < 1 ||
      parsedMonth > 12
    ) {
      return NextResponse.json(
        { error: "Invalid month parameter. Expected YYYY-MM." },
        { status: 400 }
      );
    }
    year = parsedYear;
    monthIndex0 = parsedMonth - 1;
  } else {
    const today = todayCalendarDay();
    year = today.year;
    monthIndex0 = today.month;
  }

  const payload = buildCalendarMonthData(year, monthIndex0);
  return NextResponse.json(payload, {
    headers: {
      "Cache-Control": "public, max-age=300, stale-while-revalidate=600",
    },
  });
}
