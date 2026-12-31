import { Suspense } from "react";
import Link from "next/link";
import HandDrawnIcon from "@/components/HandDrawnIcon";
import { filterActivities, getEnrichedActivities } from "@/lib/data";
import {
  resolveActivityFilters,
  type ActivityFilters,
} from "@/lib/activity-filters";
import { filterOrganizations } from "@/lib/org-filters";
import { normalizePrimaryCategory } from "@/lib/taxonomy";
import {
  getClassOrganizations,
  getVisitablePlaces,
  type OrganizationProfile,
} from "@/lib/organization-profiles";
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
  type UpcomingEventItem,
} from "@/lib/upcoming-events";
import { calendarDayKey, shuffleForDay } from "@/lib/daily-shuffle";
import { sortActivitiesByDateTimeAge } from "@/lib/listing-sort";
import QuickShortcuts from "@/components/QuickShortcuts";
import HomeCompactSearch from "@/components/HomeCompactSearch";
import HomeActivityStripSection from "@/components/HomeActivityStripSection";
import HomePlacesStripSection from "@/components/HomePlacesStripSection";
import HomeWeekList from "@/components/HomeWeekList";
import MobileHeroMap from "@/components/MobileHeroMap";
import uwsMap from "../../public/uws-map.jpg";
import type { EnrichedActivity } from "@/types";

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

function filterHomeActivities(
  activities: EnrichedActivity[],
  filters: ActivityFilters,
  active: boolean,
  resort = true
): EnrichedActivity[] {
  if (!active) return activities;
  const filtered = filterActivities(activities, filters);
  return resort ? sortActivitiesByDateTimeAge(filtered) : filtered;
}

function orgHasArtsAndCrafts(org: OrganizationProfile): boolean {
  const categories = org.categories.map(
    (category) => normalizePrimaryCategory(category) ?? category
  );
  if (categories.includes("Arts & Crafts")) return true;
  return org.subcategories.some(
    (subcategory) => subcategory.trim().toLowerCase() === "arts & crafts"
  );
}

function homeOrgMatchesCategory(
  org: OrganizationProfile,
  selected: string
): boolean {
  const want = normalizePrimaryCategory(selected) ?? selected;
  if (want === "Arts & Crafts") return orgHasArtsAndCrafts(org);
  const categories = org.categories.map(
    (category) => normalizePrimaryCategory(category) ?? category
  );
  return categories.includes(want);
}

function filterHomePlaces(
  places: OrganizationProfile[],
  filters: ActivityFilters,
  active: boolean
): OrganizationProfile[] {
  if (!active) return places;
  // Keep non-category home filters, then match organization category fields
  // directly. Do not treat legacy "Arts & Creativity" as Arts & Crafts.
  const withoutCategories: ActivityFilters = {
    ...filters,
    categories: [],
    category: "all",
  };
  const matched = filterOrganizations(places, withoutCategories);
  if (filters.categories.length === 0) return matched;
  return matched.filter((org) =>
    filters.categories.some((category) =>
      homeOrgMatchesCategory(org, category)
    )
  );
}

function filterHomeEvents(
  events: UpcomingEventItem[],
  filters: ActivityFilters,
  active: boolean
): UpcomingEventItem[] {
  if (!active) return events;
  return events.filter(
    (item) => filterActivities([item.activity], filters).length > 0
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
  const initialFilters = resolveActivityFilters(params, {
    defaultType: "all",
    defaultNeighborhood: "all",
  });
  const filtersActive = homeSearchIsActive(initialFilters);
  const homeCalendarEvents = filterHomeEvents(
    appendMuseumVisitListings(
      getDailyActivityListings(),
      getMuseumVisitListings()
    ),
    initialFilters,
    filtersActive
  );
  const holidayCamps = filterHomeActivities(
    getHomeHolidayCamps(),
    initialFilters,
    filtersActive,
    false
  );
  const dayKey = calendarDayKey();
  const afterschoolActivities = filterHomeActivities(
    getHomeAfterschoolActivities(),
    initialFilters,
    filtersActive
  );
  const homeSummerCamps = filterHomeActivities(
    getHomeSummerCamps(),
    initialFilters,
    filtersActive
  );
  const homePlaces = filterHomePlaces(
    shuffleForDay(getVisitablePlaces(), dayKey),
    initialFilters,
    filtersActive
  );
  const previewPlaceSlugs = new Set(homePlaces.slice(0, 4).map((p) => p.slug));
  const shuffledClasses = shuffleForDay(
    getClassOrganizations(),
    `${dayKey}:classes`
  );
  const homeClasses = filterHomePlaces(
    [
      ...shuffledClasses.filter((org) => !previewPlaceSlugs.has(org.slug)),
      ...shuffledClasses.filter((org) => previewPlaceSlugs.has(org.slug)),
    ],
    initialFilters,
    filtersActive
  );
  const hasHomeListings =
    homeCalendarEvents.length > 0 ||
    afterschoolActivities.length > 0 ||
    homeSummerCamps.length > 0 ||
    holidayCamps.length > 0 ||
    homePlaces.length > 0 ||
    homeClasses.length > 0;

  return (
    <div>
      <section className="mx-auto max-w-6xl px-4 pb-5 pt-5 md:px-6 md:pb-8 md:pt-12">
        <div className="grid grid-cols-1 items-center gap-5 md:grid-cols-[minmax(0,1.28fr)_minmax(16rem,0.72fr)] md:gap-x-10 md:gap-y-8">
          <div className="animate-fade-up min-w-0">
            <h1 className="font-heading text-[clamp(2.55rem,7.35vw,4.77rem)] font-extrabold leading-[1.02] tracking-tight text-[#292336]">
              Upper West Side, kid-sized.
            </h1>
            <p className="mt-3 max-w-lg text-[16px] leading-[1.5] text-[#292336]/65 md:mt-5 md:text-[20px] md:leading-relaxed">
              Stop juggling tabs, group chats, and screenshots. Find the right
              activity for your child by age, day, and time in seconds.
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
              title="Places to visit on the UWS"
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
              title="Classes on the UWS"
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

      {filtersActive && !hasHomeListings ? (
        <p className="mx-auto max-w-6xl px-5 pb-8 text-[15px] text-[#5A5466] md:px-6">
          No matching activities or programs on the Upper West Side.
        </p>
      ) : null}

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
            love trying to keep track of it all. So I built this to make life
            easier for all of us.
          </p>
          <p className="mt-3">
            <Link
              href="/about"
              className="inline-flex items-center gap-1.5 text-[13px] font-bold text-[#292336] transition-colors hover:text-[#292336] hover:underline hover:decoration-[#47C5B4] hover:decoration-2"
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
