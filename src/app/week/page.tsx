import type { Metadata } from "next";
import HomeWeekList from "@/components/HomeWeekList";
import PageBackLink from "@/components/PageBackLink";
import {
  appendMuseumVisitListings,
  getMuseumVisitListings,
} from "@/lib/museum-listings";
import { getDailyActivityListings } from "@/lib/upcoming-events";

export const metadata: Metadata = {
  title: "This week on the Upper West Side | Little City Life",
  description:
    "This week’s drop-in classes, open play, events, exhibits, workshops, performances, tours, screenings, and rentals on the Upper West Side.",
};

type Props = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

function firstParam(value: string | string[] | undefined): string {
  if (Array.isArray(value)) return value[0]?.trim() ?? "";
  return value?.trim() ?? "";
}

function parseSortKey(raw: string): number | null {
  if (!/^\d{8}$/.test(raw)) return null;
  const sortKey = Number(raw);
  return Number.isFinite(sortKey) ? sortKey : null;
}

export default async function WeekPage({ searchParams }: Props) {
  const params = await searchParams;
  const events = appendMuseumVisitListings(
    getDailyActivityListings(),
    getMuseumVisitListings()
  );
  const sortKey = parseSortKey(firstParam(params.day));

  return (
    <div className="pb-12 pt-5 md:pt-7">
      <div className="mx-auto mb-4 max-w-6xl px-5 md:px-6">
        <PageBackLink />
      </div>
      {events.length > 0 ? (
        <HomeWeekList
          events={events}
          showAll
          initialSortKey={sortKey}
          headingAs="h1"
          showCalendarLink
          calendarLinkHref="/calendar"
          calendarLinkLabel="Full calendar"
          mobileSquareCards
          mobileLayout="rail"
          desktopSquareCards
        />
      ) : (
        <p className="mx-auto max-w-6xl px-5 text-sm text-[#5A5466] md:px-6">
          No upcoming listings this week.
        </p>
      )}
    </div>
  );
}
