import type { Metadata } from "next";
import PageBackLink from "@/components/PageBackLink";
import SummerCampsBrowser from "@/components/SummerCampsBrowser";
import { toClientActivities } from "@/lib/client-catalog";
import { calendarDayKey, shuffleForDay } from "@/lib/daily-shuffle";
import { getEnrichedActivities } from "@/lib/data";
import { isSummerCampActivity } from "@/lib/summer-camps";

export const revalidate = 3600;

export const metadata: Metadata = {
  title: "Summer Camps on the Upper West Side | Little City Life",
  description:
    "Summer camps on the Upper West Side, filterable by age, week, hours, camp type, location, and weekly price.",
};

export default function SummerCampsPage() {
  const camps = shuffleForDay(
    getEnrichedActivities().filter(isSummerCampActivity),
    `${calendarDayKey()}:summer-camps`
  );
  const clientCamps = toClientActivities(camps);

  return (
    <div className="mx-auto max-w-6xl px-5 pb-12 pt-5 md:px-6 md:pt-7">
      <PageBackLink />
      <header className="mt-4">
        <h1 className="font-heading text-3xl font-extrabold tracking-tight text-[#292336] sm:text-4xl">
          Summer Camps
        </h1>
        <p className="mt-2 max-w-2xl text-[15px] leading-relaxed text-[#5A5466]">
          {clientCamps.length} ways to fill the ten weeks school doesn&apos;t.
        </p>
      </header>

      <SummerCampsBrowser activities={clientCamps} />
    </div>
  );
}
