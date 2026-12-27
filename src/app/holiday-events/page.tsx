import type { Metadata } from "next";
import Link from "next/link";
import DayGroupedListings from "@/components/DayGroupedListings";
import PageBackLink from "@/components/PageBackLink";
import { toListingCards } from "@/lib/listing-card";
import {
  christmasCalendarDay,
  isHolidayHappening,
  isOpenOnChristmas,
} from "@/lib/home-activity-sections";
import {
  getListingsOnDay,
  getUpcomingListings,
} from "@/lib/upcoming-events";

export const revalidate = 3600;

export const metadata: Metadata = {
  title: "Holiday events on the Upper West Side | Little City Life",
  description:
    "Holiday and seasonal activities on the Upper West Side, listed in chronological order.",
};

type Props = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

function firstParam(value: string | string[] | undefined): string {
  if (Array.isArray(value)) return value[0]?.trim() ?? "";
  return value?.trim() ?? "";
}

export default async function HolidayEventsPage({ searchParams }: Props) {
  const params = await searchParams;
  const christmasOnly = firstParam(params.open) === "christmas";
  const christmas = christmasCalendarDay();
  const events = christmasOnly
    ? getListingsOnDay(isOpenOnChristmas, christmas)
    : getUpcomingListings(isHolidayHappening);

  return (
    <div className="mx-auto max-w-6xl px-5 pb-10 pt-6 md:px-6 md:pt-8">
      <div className="mb-4">
        <PageBackLink />
      </div>
      <p className="text-[11.5px] font-bold uppercase tracking-[0.14em] text-[#E67E22]">
        Upper West Side
      </p>
      <h1 className="mt-1.5 font-heading text-3xl font-extrabold tracking-tight text-[#292336] sm:text-4xl">
        Holiday events
      </h1>
      <p className="mt-2 max-w-2xl text-[15px] leading-relaxed text-[#5A5466]">
        Holiday activities and anything marked seasonal, listed in date order.
      </p>
      <div className="mt-5 flex flex-wrap gap-2">
        <Link
          href="/holiday-events"
          aria-current={!christmasOnly ? "page" : undefined}
          className={`rounded-full border px-3.5 py-1.5 text-[12px] font-bold transition-colors ${
            !christmasOnly
              ? "border-[#292336] bg-[#292336] text-white"
              : "border-[#E5E7EB] bg-white text-[#292336] hover:border-[#D6C8B4]/85"
          }`}
        >
          All holiday events
        </Link>
        <Link
          href="/holiday-events?open=christmas"
          aria-current={christmasOnly ? "page" : undefined}
          className={`rounded-full border px-3.5 py-1.5 text-[12px] font-bold transition-colors ${
            christmasOnly
              ? "border-[#292336] bg-[#292336] text-white"
              : "border-[#E5E7EB] bg-white text-[#292336] hover:border-[#D6C8B4]/85"
          }`}
        >
          Open on Christmas
        </Link>
      </div>
      <DayGroupedListings
        events={toListingCards(events)}
        emptyLabel={
          christmasOnly
            ? "Christmas Day listings will be added here."
            : "No holiday or seasonal activities are listed yet."
        }
      />
    </div>
  );
}
