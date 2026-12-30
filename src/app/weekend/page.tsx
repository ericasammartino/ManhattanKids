import type { Metadata } from "next";
import HomeWeekList from "@/components/HomeWeekList";
import PageBackLink from "@/components/PageBackLink";
import {
  appendMuseumVisitListings,
  getMuseumVisitListingsForDays,
} from "@/lib/museum-listings";
import {
  formatThisWeekendDateRange,
  getThisWeekendListings,
  thisWeekendDaySortKeys,
  thisWeekendDays,
} from "@/lib/upcoming-events";

export const metadata: Metadata = {
  title: "This weekend on the Upper West Side | Little City Life",
  description:
    "What to do with the kids on the Upper West Side this weekend.",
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

export default async function WeekendPage({ searchParams }: Props) {
  const params = await searchParams;
  const events = appendMuseumVisitListings(
    getThisWeekendListings(),
    getMuseumVisitListingsForDays(thisWeekendDays())
  );
  const daySortKeys = thisWeekendDaySortKeys();
  const sortKey = parseSortKey(firstParam(params.day));
  const kindRaw = firstParam(params.kind);
  const initialKind =
    kindRaw === "timed" || kindRaw === "all-day" ? kindRaw : null;
  const weekendDates = formatThisWeekendDateRange();

  return (
    <div className="pb-12 pt-5 md:pt-7">
      <div className="mx-auto mb-4 max-w-6xl px-5 md:px-6">
        <PageBackLink />
      </div>
      <HomeWeekList
        events={events}
        showAll
        initialSortKey={sortKey}
        heading="This weekend"
        headingId="weekend-heading"
        headingAs="h1"
        subheading={`What to do with the kids on the Upper West Side, ${weekendDates}.`}
        showCalendarLink={false}
        daySortKeys={daySortKeys}
        tablistLabel="This weekend"
        listPath="/weekend"
        showKindFilter
        initialKind={initialKind}
        mobileSquareCards
        mobileLayout="rail"
        desktopSquareCards
      />
    </div>
  );
}
