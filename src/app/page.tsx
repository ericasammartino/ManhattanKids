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
import {
  getDailyActivityListings,
  omitPastDatedEvents,
} from "@/lib/upcoming-events";
import QuickShortcuts from "@/components/QuickShortcuts";
import HomeCompactSearch from "@/components/HomeCompactSearch";
import HomeActivityStripSection from "@/components/HomeActivityStripSection";
import HomeWeekList from "@/components/HomeWeekList";
import ActivitiesClient from "./activities/ActivitiesClient";
import uwsMap from "../../public/uws-map.jpg";

type Props = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export default async function Home({ searchParams }: Props) {
  const params = await searchParams;
  const activities = omitPastDatedEvents(
    getEnrichedActivities().filter((a) => {
      const status = (a["Status"] ?? "").toString().trim().toLowerCase();
      return !status || status === "active";
    })
  );
  const organizations = getOrganizationProfiles().filter((o) => {
    const status = (o.status ?? "").toString().trim().toLowerCase();
    return !status || status === "active";
  });
  const initialFilters = resolveActivityFilters(params, {
    defaultType: "all",
    defaultNeighborhood: "all",
  });
  const homeCalendarEvents = getDailyActivityListings();
  const holidayHappenings = getHomeHolidayHappenings();
  const holidayCamps = getHomeHolidayCamps();
  const afterschoolActivities = getHomeAfterschoolActivities();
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
      <section className="mx-auto max-w-6xl px-5 pb-6 pt-8 md:px-6 md:pb-8 md:pt-12">
        <div className="grid grid-cols-1 items-center gap-8 md:grid-cols-[minmax(0,1.05fr)_minmax(0,0.95fr)] md:gap-x-12">
          <div className="animate-fade-up min-w-0">
            <h1 className="font-heading text-[clamp(2.35rem,6.4vw,4.15rem)] font-extrabold leading-[1.02] tracking-tight text-[#292336]">
              Your kid&apos;s guide
              <br />
              to the Upper
              <br />
              West Side.
            </h1>
            <p className="mt-4 max-w-md text-[15px] leading-[1.55] text-[#292336]/65 md:mt-5 md:text-[17px] md:leading-relaxed">
              Stop juggling tabs, group chats, and screenshots. Find the right
              activity by age, day, and time in seconds.
            </p>
          </div>

          <div
            className="animate-soft-pop relative hidden overflow-hidden rounded-[1.75rem] md:block md:aspect-square md:w-full md:max-w-[28rem] md:justify-self-end"
            style={{ animationDelay: "120ms" }}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={uwsMap.src}
              alt="Watercolor map of the Upper West Side"
              className="absolute inset-0 h-full w-full object-cover"
              sizes="(min-width: 1024px) 448px, 380px"
              decoding="async"
            />
          </div>
        </div>

        <div className="mt-8 md:mt-10">
          <Suspense fallback={null}>
            <HomeCompactSearch resultsPath="/" defaultType="all" />
          </Suspense>
        </div>
      </section>

      <div className="pb-8 md:pb-10">
        <Suspense fallback={null}>
          <QuickShortcuts />
        </Suspense>
      </div>

      {homeCalendarEvents.length > 0 && (
        <div className="pb-8 md:pb-10">
          <HomeWeekList events={homeCalendarEvents} previewCount={6} hidePast />
        </div>
      )}

      {holidayHappenings.length > 0 && (
        <div className="pb-8 md:pb-10">
          <HomeActivityStripSection
            title="Holiday Happenings"
            headingId="home-holiday-happenings-heading"
            seeAllHref="/holiday-events"
            seeAllLabel="See all"
            activities={holidayHappenings}
            emptyLabel="No holiday happenings listed yet."
            previewCount={3}
            variant="photo"
          />
        </div>
      )}

      {holidayCamps.length > 0 && (
        <div className="pb-8 md:pb-10">
          <HomeActivityStripSection
            title="Holiday Camps"
            headingId="home-holiday-camps-heading"
            seeAllHref="/holiday-camps"
            seeAllLabel="See all"
            activities={holidayCamps}
            emptyLabel="No holiday camps listed yet."
            previewCount={3}
            variant="photo"
          />
        </div>
      )}

      {afterschoolActivities.length > 0 && (
        <div className="pb-8 md:pb-10">
          <HomeActivityStripSection
            title="Afterschool Activities"
            headingId="home-afterschool-heading"
            seeAllHref="/afterschool"
            seeAllLabel="See all"
            activities={afterschoolActivities}
            emptyLabel="No afterschool programs listed yet."
            previewCount={3}
            variant="photo"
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
