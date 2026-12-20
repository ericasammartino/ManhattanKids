import type { Metadata } from "next";
import DayGroupedListings from "@/components/DayGroupedListings";
import { toListingCards } from "@/lib/listing-card";
import { getThisWeekendListings } from "@/lib/upcoming-events";

export const metadata: Metadata = {
  title: "This weekend on the Upper West Side | Little City Life",
  description:
    "Friday, Saturday, and Sunday activities on the Upper West Side, listed by day and start time.",
};

export default function WeekendPage() {
  const events = getThisWeekendListings();

  return (
    <div className="mx-auto max-w-6xl px-5 pb-10 pt-6 md:px-6 md:pt-8">
      <p className="text-[11.5px] font-bold uppercase tracking-[0.14em] text-[#E67E22]">
        Upper West Side
      </p>
      <h1 className="mt-1.5 font-heading text-3xl font-extrabold tracking-tight text-[#1D2B4B] sm:text-4xl">
        This weekend
      </h1>
      <p className="mt-2 max-w-2xl text-[15px] leading-relaxed text-[#5A5466]">
        Friday, Saturday, and Sunday activities, listed by day and start time.
      </p>
      <DayGroupedListings
        events={toListingCards(events)}
        emptyLabel="No activities are listed for this weekend yet."
      />
    </div>
  );
}
