import { Suspense } from "react";
import { getEnrichedActivities } from "@/lib/data";
import {
  resolveActivityFilters,
  type ActivityFilters,
} from "@/lib/activity-filters";
import { getOrganizationProfiles } from "@/lib/organization-profiles";
import { REVIEWS_ENABLED } from "@/lib/feature-flags";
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
import { toClientActivities } from "@/lib/client-catalog";
import uwsMap from "../../public/uws-map.jpg";

type Props = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

function homeSearchIsActive(filters: ActivityFilters): boolean {
  return (
    Boolean(filters.search.trim()) ||
    filters.lookingFor !== "everything" ||
    filters.categories.length > 0 ||
    filters.subcategories.length > 0 ||
    filters.locationBands.length > 0 ||
    filters.activityTypes.length > 0 ||
    filters.schedulePatterns.length > 0 ||
    filters.ages.length > 0 ||
    filters.days.length > 0 ||
    filters.startTimes.length > 0 ||
    Boolean(filters.whenPreset) ||
    Boolean(filters.dateFrom) ||
    Boolean(filters.dateTo) ||
    filters.customTimeFrom != null ||
    filters.customTimeTo != null ||
    filters.months.length > 0 ||
    filters.prices.length > 0 ||
    filters.registrations.length > 0 ||
    filters.commitments.length > 0 ||
    filters.caregivers.length > 0 ||
    filters.schoolPickups.length > 0 ||
    filters.durations.length > 0 ||
    filters.accessibility.length > 0 ||
    filters.amenities.length > 0 ||
    filters.kidFeatures.length > 0 ||
    filters.seasons.length > 0 ||
    filters.schoolBreaks.length > 0 ||
    filters.skillLevels.length > 0 ||
    filters.settings.length > 0 ||
    filters.venueTypes.length > 0 ||
    filters.openNow ||
    filters.freeAdmission
  );
}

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
  const searched = Array.isArray(params.searched)
    ? params.searched[0]
    : params.searched;
  const showResultsUnderSearch =
    searched === "1" || homeSearchIsActive(initialFilters);
  let reviewSummaries: Awaited<
    ReturnType<typeof getOrganizationReviewSummaries>
  > = {};
  if (REVIEWS_ENABLED) {
    try {
      reviewSummaries = await getOrganizationReviewSummaries();
    } catch (error) {
      console.error("Failed to load organization review summaries", error);
    }
  }

  return (
    <div>
      <section className="mx-auto max-w-6xl px-5 pb-6 pt-8 md:px-6 md:pb-8 md:pt-12">
        <div className="grid grid-cols-1 items-center gap-8 md:grid-cols-[minmax(0,1.28fr)_minmax(16rem,0.72fr)] md:gap-x-10">
          <div className="animate-fade-up min-w-0">
            <h1 className="font-heading text-[clamp(2.7rem,7.35vw,4.77rem)] font-extrabold leading-[1.02] tracking-tight text-[#292336]">
              Upper West Side,
              <br />
              kid-sized
            </h1>
            <p className="mt-4 max-w-lg text-[17px] leading-[1.55] text-[#292336]/65 md:mt-5 md:text-[20px] md:leading-relaxed">
              Stop juggling tabs, group chats, and screenshots. Find the right
              activity by age, day, and time in seconds.
            </p>
          </div>

          <div
            className="animate-soft-pop relative hidden overflow-hidden rounded-[1.75rem] md:block md:aspect-square md:w-full md:max-w-[24rem] md:justify-self-end"
            style={{ animationDelay: "120ms" }}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={uwsMap.src}
              alt="Watercolor map of the Upper West Side"
              className="absolute inset-0 h-full w-full object-cover"
              sizes="(min-width: 1024px) 384px, 320px"
              decoding="async"
            />
          </div>
        </div>

        <div className="mt-8 md:mt-10">
          <Suspense fallback={null}>
            <HomeCompactSearch
              resultsPath="/"
              defaultType="all"
              subcategoryActivities={activities.map((activity) => ({
                "Primary Category": activity["Primary Category"],
                Subcategory: activity.Subcategory,
              }))}
            />
          </Suspense>
        </div>
      </section>

      {showResultsUnderSearch ? (
        <HomeResults
          activities={activities}
          organizations={organizations}
          reviewSummaries={reviewSummaries}
          initialFilters={initialFilters}
          includeActivities
        />
      ) : null}

      {showResultsUnderSearch ? null : (
        <>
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
                title="School Break Camps"
                headingId="home-holiday-camps-heading"
                seeAllHref="/holiday-camps"
                seeAllLabel="See all"
                activities={holidayCamps}
                emptyLabel="No school break camps listed yet."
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
        </>
      )}

      {showResultsUnderSearch ? null : (
        <HomeResults
          activities={activities}
          organizations={organizations}
          reviewSummaries={reviewSummaries}
          initialFilters={initialFilters}
          includeActivities={false}
        />
      )}
    </div>
  );
}

function HomeResults({
  activities,
  organizations,
  reviewSummaries,
  initialFilters,
  includeActivities,
}: {
  activities: ReturnType<typeof getEnrichedActivities>;
  organizations: ReturnType<typeof getOrganizationProfiles>;
  reviewSummaries: Awaited<ReturnType<typeof getOrganizationReviewSummaries>>;
  initialFilters: ActivityFilters;
  includeActivities: boolean;
}) {
  return (
    <div id="programs" className="scroll-mt-20">
      <Suspense
        fallback={
          <div className="mx-auto max-w-7xl px-4 py-8 text-muted">
            Loading places and activities…
          </div>
        }
      >
        <ActivitiesClient
          activities={includeActivities ? toClientActivities(activities) : []}
          organizations={organizations}
          reviewSummaries={reviewSummaries}
          title="Explore the Upper West Side"
          defaultType="all"
          defaultNeighborhood="all"
          emptyLabel="results on the Upper West Side"
          groupedCards
          initialFilters={initialFilters}
          hideInlineFilters
          previewRows
          organizationsAtBottom
          heroAligned
        />
      </Suspense>
    </div>
  );
}
