import { Suspense } from "react";
import Link from "next/link";
import HandDrawnIcon from "@/components/HandDrawnIcon";
import { getEnrichedActivities } from "@/lib/data";
import {
  resolveActivityFilters,
  type ActivityFilters,
} from "@/lib/activity-filters";
import {
  getClassOrganizations,
  getOrganizationProfiles,
  getVisitablePlaces,
} from "@/lib/organization-profiles";
import { REVIEWS_ENABLED } from "@/lib/feature-flags";
import { getOrganizationReviewSummaries } from "@/lib/reviews";
import {
  getHomeAfterschoolActivities,
  getHomeHolidayCamps,
  getHomeSummerCamps,
} from "@/lib/home-activity-sections";
import {
  appendMuseumVisitListings,
  getMuseumVisitListings,
} from "@/lib/museum-listings";
import {
  getDailyActivityListings,
  omitPastDatedEvents,
} from "@/lib/upcoming-events";
import { calendarDayKey, shuffleForDay } from "@/lib/daily-shuffle";
import QuickShortcuts from "@/components/QuickShortcuts";
import HomeCompactSearch from "@/components/HomeCompactSearch";
import HomeActivityStripSection from "@/components/HomeActivityStripSection";
import HomePlacesStripSection from "@/components/HomePlacesStripSection";
import HomeWeekList from "@/components/HomeWeekList";
import MobileHeroMap from "@/components/MobileHeroMap";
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
  const homeCalendarEvents = appendMuseumVisitListings(
    getDailyActivityListings(),
    getMuseumVisitListings()
  );
  const holidayCamps = getHomeHolidayCamps();
  const dayKey = calendarDayKey();
  const afterschoolActivities = shuffleForDay(
    getHomeAfterschoolActivities(),
    `${dayKey}:afterschool`
  );
  const shuffledSummerCamps = shuffleForDay(
    getHomeSummerCamps(),
    `${dayKey}:summer-camps`
  );
  const seenCampOrgs = new Set<string>();
  const diverseSummerCamps: typeof shuffledSummerCamps = [];
  const restSummerCamps: typeof shuffledSummerCamps = [];
  for (const camp of shuffledSummerCamps) {
    const orgKey = (
      camp.organization?.["Organization Name"] ??
      camp["Default Location Name"] ??
      camp["Activity ID"]
    )
      .trim()
      .toLowerCase();
    if (!seenCampOrgs.has(orgKey)) {
      seenCampOrgs.add(orgKey);
      diverseSummerCamps.push(camp);
    } else {
      restSummerCamps.push(camp);
    }
  }
  const homeSummerCamps = [...diverseSummerCamps, ...restSummerCamps];
  const homePlaces = shuffleForDay(getVisitablePlaces(), dayKey);
  const previewPlaceSlugs = new Set(homePlaces.slice(0, 4).map((p) => p.slug));
  const shuffledClasses = shuffleForDay(
    getClassOrganizations(),
    `${dayKey}:classes`
  );
  const homeClasses = [
    ...shuffledClasses.filter((org) => !previewPlaceSlugs.has(org.slug)),
    ...shuffledClasses.filter((org) => previewPlaceSlugs.has(org.slug)),
  ];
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
      <section className="mx-auto max-w-6xl px-4 pb-5 pt-5 md:px-6 md:pb-8 md:pt-12">
        <div className="grid grid-cols-1 items-center gap-5 md:grid-cols-[minmax(0,1.28fr)_minmax(16rem,0.72fr)] md:gap-x-10 md:gap-y-8">
          <div className="animate-fade-up min-w-0">
            <h1 className="font-heading text-[clamp(2.55rem,7.35vw,4.77rem)] font-extrabold leading-[1.02] tracking-tight text-[#292336]">
              Upper West Side,
              <br />
              kid-sized
            </h1>
            <p className="mt-3 max-w-lg text-[16px] leading-[1.5] text-[#292336]/65 md:mt-5 md:text-[20px] md:leading-relaxed">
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

          <div className="md:hidden">
            <Suspense fallback={null}>
              <MobileHeroMap mapSrc={uwsMap.src} />
            </Suspense>
          </div>
        </div>

        <div className="mt-4 md:mt-10">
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
          <div className="pb-6 md:pb-10">
            <Suspense fallback={null}>
              <QuickShortcuts />
            </Suspense>
          </div>

          {homeCalendarEvents.length > 0 && (
            <div className="pb-8 md:pb-10">
              <HomeWeekList
                events={homeCalendarEvents}
                previewCount={10}
                mobilePreviewCount={10}
                hidePast
                calendarLinkHref="/calendar"
                mobileSquareCards
                mobileLayout="rail"
                desktopSquareCards
              />
            </div>
          )}

          <div id="browse" className="scroll-mt-24">
            {afterschoolActivities.length > 0 && (
              <div className="pb-8 md:pb-10">
                <HomeActivityStripSection
                  title="Afterschool Activities"
                  headingId="home-afterschool-heading"
                  seeAllHref="/afterschool"
                  seeAllLabel="See all"
                  seeAllVariant="afterschool"
                  activities={afterschoolActivities}
                  emptyLabel="No afterschool programs listed yet."
                  previewCount={10}
                  mobilePreviewCount={10}
                  variant="photo"
                />
              </div>
            )}

            {homeSummerCamps.length > 0 && (
              <div className="pb-8 md:pb-10">
                <HomeActivityStripSection
                  title="Summer Camps"
                  headingId="home-summer-camps-heading"
                  seeAllHref="/summer-camps"
                  seeAllLabel="See all"
                  seeAllVariant="summer-camps"
                  activities={homeSummerCamps}
                  emptyLabel="No summer camps listed yet."
                  previewCount={10}
                  mobilePreviewCount={10}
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
                  seeAllVariant="holiday-camps"
                  activities={holidayCamps}
                  emptyLabel="No school break camps listed yet."
                  previewCount={10}
                  mobilePreviewCount={10}
                  variant="photo"
                />
              </div>
            )}

            {homePlaces.length > 0 && (
              <div id="programs" className="scroll-mt-20 pb-8 md:pb-10">
                <HomePlacesStripSection
                  title="Explore places to visit on the UWS"
                  headingId="home-places-heading"
                  seeAllHref="/organizations"
                  seeAllLabel="See all"
                  seeAllVariant="places"
                  places={homePlaces}
                  previewCount={10}
                  mobilePreviewCount={10}
                />
              </div>
            )}

            {homeClasses.length > 0 && (
              <div id="classes" className="scroll-mt-20 pb-8 md:pb-10">
                <HomePlacesStripSection
                  title="Explore classes on the UWS"
                  headingId="home-classes-heading"
                  seeAllHref="/classes"
                  seeAllLabel="See all"
                  seeAllVariant="classes"
                  places={homeClasses}
                  previewCount={10}
                  mobilePreviewCount={10}
                />
              </div>
            )}
          </div>
        </>
      )}

      <section
        aria-labelledby="home-about-mom-heading"
        className="mx-auto max-w-6xl px-5 pt-4 md:px-6"
      >
        <div className="sketch-card-storybook bg-[#FAF7F2] px-6 py-7 sm:px-8 sm:py-8">
          <h2
            id="home-about-mom-heading"
            className="font-heading text-xl font-extrabold tracking-tight text-[#292336] sm:text-2xl"
          >
            <span className="sketch-underline">
              Little City Life is made by an Upper West Side mom
            </span>
          </h2>
          <p className="mt-2 max-w-2xl text-[15px] leading-relaxed text-[#292336]/80 sm:text-[16px]">
            I love how much there is to do in the neighborhood, but I do not
            love trying to keep track of it all. So I made this to make all of
            our lives easier.
          </p>
          <p className="mt-3">
            <Link
              href="/about"
              className="inline-flex items-center gap-1.5 text-[13px] font-bold text-[#292336] transition-colors hover:text-[#3A324B]"
            >
              <span className="sketch-underline">Read my story</span>
              <HandDrawnIcon name="arrow-right" className="h-4 w-4 shrink-0" />
            </Link>
          </p>
        </div>
      </section>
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
          hideMobileFilterButton
          previewRows
          organizationsAtBottom
          heroAligned
        />
      </Suspense>
    </div>
  );
}
