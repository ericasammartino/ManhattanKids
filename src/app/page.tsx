import { Suspense } from "react";
import { getEnrichedActivities } from "@/lib/data";
import { resolveActivityFilters } from "@/lib/activity-filters";
import { getOrganizationProfiles } from "@/lib/organization-profiles";
import { getOrganizationReviewSummaries } from "@/lib/reviews";
import {
  getHomeAfterschoolActivities,
  getHomeHolidayCamps,
  getHomeHolidayHappenings,
} from "@/lib/home-activity-sections";
import { getThingsToDo, getUpcomingEvents } from "@/lib/upcoming-events";
import HeroSearch from "@/components/HeroSearch";
import QuickShortcuts from "@/components/QuickShortcuts";
import DiscoverySearchPanel from "@/components/DiscoverySearchPanel";
import HomeActivityStripSection from "@/components/HomeActivityStripSection";
import UpcomingEventsSection from "@/components/UpcomingEventsSection";
import ActivitiesClient from "./activities/ActivitiesClient";
import uwsMap from "../../public/uws-map.jpg";

type Props = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export default async function Home({ searchParams }: Props) {
  const params = await searchParams;
  const activities = getEnrichedActivities().filter((a) => {
    const status = (a["Status"] ?? "").toString().trim().toLowerCase();
    return !status || status === "active";
  });
  const organizations = getOrganizationProfiles().filter((o) => {
    const status = (o.status ?? "").toString().trim().toLowerCase();
    return !status || status === "active";
  });
  const initialFilters = resolveActivityFilters(params, {
    defaultType: "all",
    defaultNeighborhood: "all",
  });
  const upcomingEvents = getUpcomingEvents();
  const thingsToDo = getThingsToDo();
  const afterschoolActivities = getHomeAfterschoolActivities();
  const holidayHappenings = getHomeHolidayHappenings();
  const holidayCamps = getHomeHolidayCamps();
  let reviewSummaries: Awaited<
    ReturnType<typeof getOrganizationReviewSummaries>
  > = {};
  try {
    reviewSummaries = await getOrganizationReviewSummaries();
  } catch (error) {
    console.error("Failed to load organization review summaries", error);
  }

  return (
    <div>
      <section className="mx-auto max-w-6xl px-5 pb-5 pt-5 md:px-6 md:pb-8 md:pt-10">
        <div className="grid grid-cols-1 md:grid-cols-[minmax(0,1.25fr)_minmax(0,0.75fr)] md:grid-rows-[1fr_auto_auto_auto_1fr] md:items-center md:gap-x-10 md:gap-y-0">
          <div className="animate-fade-up md:col-start-1 md:row-start-2">
            <p className="mb-2 text-[11.5px] font-bold uppercase tracking-[0.14em] text-[#E67E22] md:mb-2.5 md:text-[13px]">
              Upper West Side
            </p>
            <h1 className="font-heading text-[clamp(1.72rem,7.2vw,2.15rem)] font-extrabold leading-[1.1] tracking-tight text-[#1D2B4B] md:max-w-[18ch] md:text-[2.7rem] lg:text-[2.95rem]">
              The Best Kids&apos; Activities on the UWS
            </h1>
          </div>

          <p className="animate-fade-up mt-3 text-[15px] leading-[1.5] text-muted md:col-start-1 md:row-start-3 md:mt-3.5 md:max-w-lg md:text-base md:leading-relaxed">
            Classes, camps, museums, events and more. All in one place for NYC
            families.
          </p>

          <div className="animate-fade-up mt-4 md:col-start-1 md:row-start-4 md:mt-6">
            <Suspense fallback={null}>
              <HeroSearch resultsPath="/" />
            </Suspense>
          </div>

          <div
            className="animate-soft-pop relative hidden overflow-hidden rounded-2xl md:col-start-2 md:row-start-1 md:row-span-5 md:block md:aspect-[4/3] md:w-full md:max-w-[360px] md:justify-self-end md:self-center lg:max-w-[380px]"
            style={{ animationDelay: "120ms" }}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={uwsMap.src}
              alt="Watercolor map of the Upper West Side"
              className="absolute inset-0 h-full w-full object-cover"
              sizes="(min-width: 1024px) 380px, 360px"
              decoding="async"
            />
          </div>
        </div>
      </section>

      <div className="pb-5 md:pb-6">
        <Suspense fallback={null}>
          <QuickShortcuts resultsPath="/" />
        </Suspense>
      </div>

      <div className="pb-6">
        <Suspense fallback={null}>
          <DiscoverySearchPanel resultsPath="/" defaultType="all" />
        </Suspense>
      </div>

      {upcomingEvents.length > 0 && (
        <div className="pb-8 md:pb-10">
          <UpcomingEventsSection events={upcomingEvents} />
        </div>
      )}

      {thingsToDo.length > 0 && (
        <div className="pb-8 md:pb-10">
          <UpcomingEventsSection
            events={thingsToDo}
            variant="things-to-do"
            calendarLinkHref="/activities?type=Drop-in%20Class,Open%20Play&looking=activities"
            calendarLinkLabel="See all"
          />
        </div>
      )}

      {afterschoolActivities.length > 0 && (
        <div className="pb-8 md:pb-10">
          <HomeActivityStripSection
            title="Afterschool Activities"
            headingId="home-afterschool-heading"
            seeAllHref="/activities?type=Afterschool%20Program&looking=activities"
            seeAllLabel="See all"
            activities={afterschoolActivities}
            emptyLabel="No afterschool programs listed yet."
          />
        </div>
      )}

      {holidayHappenings.length > 0 && (
        <div className="pb-8 md:pb-10">
          <HomeActivityStripSection
            title="Holiday Happenings"
            headingId="home-holiday-happenings-heading"
            seeAllHref="/activities?type=Event,Workshop,Performance&search=holiday&looking=activities"
            seeAllLabel="See all"
            activities={holidayHappenings}
            emptyLabel="No holiday happenings listed yet."
          />
        </div>
      )}

      {holidayCamps.length > 0 && (
        <div className="pb-8 md:pb-10">
          <HomeActivityStripSection
            title="Holiday Camps"
            headingId="home-holiday-camps-heading"
            seeAllHref="/activities?type=Holiday%20Camp&looking=activities"
            seeAllLabel="See all"
            activities={holidayCamps}
            emptyLabel="No holiday camps listed yet."
          />
        </div>
      )}

      <div id="programs" className="scroll-mt-20">
        <Suspense
          fallback={
            <div className="mx-auto max-w-7xl px-4 py-8 text-muted">
              Loading places and activities…
            </div>
          }
        >
          <ActivitiesClient
            activities={activities}
            organizations={organizations}
            reviewSummaries={reviewSummaries}
            title="Explore UWS"
            defaultType="all"
            defaultNeighborhood="all"
            emptyLabel="results on the Upper West Side"
            groupedCards
            initialFilters={initialFilters}
            hideInlineFilters
            previewRows
            organizationsAtBottom
          />
        </Suspense>
      </div>
    </div>
  );
}
