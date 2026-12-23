import type { Metadata } from "next";
import HomeWeekList from "@/components/HomeWeekList";
import PageBackLink from "@/components/PageBackLink";
import {
  getThisWeekendListings,
  thisWeekendDaySortKeys,
} from "@/lib/upcoming-events";

export const metadata: Metadata = {
  title: "This weekend on the Upper West Side | Little City Life",
  description:
    "Friday, Saturday, and Sunday drop-in classes, events, exhibits, movies, attractions, open play, performances, tours, and workshops on the Upper West Side.",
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
  const events = getThisWeekendListings();
  const daySortKeys = thisWeekendDaySortKeys();
  const sortKey = parseSortKey(firstParam(params.day));

  return (
    <div className="pb-10 pt-6 md:pt-8">
      <div className="mx-auto mb-4 max-w-6xl px-5 md:px-6">
        <PageBackLink />
      </div>
      <HomeWeekList
        events={events}
        showAll
        initialSortKey={sortKey}
        heading="This weekend"
        headingId="weekend-heading"
        showCalendarLink={false}
        daySortKeys={daySortKeys}
        tablistLabel="This weekend"
        listPath="/weekend"
      />
    </div>
  );
}
