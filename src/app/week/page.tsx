import type { Metadata } from "next";
import HomeWeekList from "@/components/HomeWeekList";
import {
  HOME_CALENDAR_TYPE_OPTIONS,
  getThingsToDo,
  getUpcomingEvents,
  mergeHomeCalendarItems,
  type HomeCalendarTypeId,
} from "@/lib/upcoming-events";

export const metadata: Metadata = {
  title: "This week on the Upper West Side | Little City Life",
  description:
    "Every listing for each day of this week on the Upper West Side, in the same list as the home page.",
};

type Props = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

function firstParam(
  value: string | string[] | undefined
): string {
  if (Array.isArray(value)) return value[0]?.trim() ?? "";
  return value?.trim() ?? "";
}

function parseTypeId(raw: string): HomeCalendarTypeId {
  return HOME_CALENDAR_TYPE_OPTIONS.some((option) => option.id === raw)
    ? (raw as HomeCalendarTypeId)
    : "all";
}

function parseSortKey(raw: string): number | null {
  if (!/^\d{8}$/.test(raw)) return null;
  const sortKey = Number(raw);
  return Number.isFinite(sortKey) ? sortKey : null;
}

export default async function WeekPage({ searchParams }: Props) {
  const params = await searchParams;
  const events = mergeHomeCalendarItems(getUpcomingEvents(), getThingsToDo());
  const typeId = parseTypeId(firstParam(params.type));
  const sortKey = parseSortKey(firstParam(params.day));

  return (
    <div className="pb-10 pt-6 md:pt-8">
      {events.length > 0 ? (
        <HomeWeekList
          events={events}
          showAll
          initialTypeId={typeId}
          initialSortKey={sortKey}
        />
      ) : (
        <p className="mx-auto max-w-6xl px-5 text-sm text-[#5A5466] md:px-6">
          No upcoming listings this week.
        </p>
      )}
    </div>
  );
}
