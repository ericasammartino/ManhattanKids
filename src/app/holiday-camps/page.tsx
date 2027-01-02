import type { Metadata } from "next";
import BrowseActivitiesPage from "@/components/BrowseActivitiesPage";
import { resolveActivityFilters } from "@/lib/activity-filters";
import { filterActivities, getEnrichedActivities } from "@/lib/data";
import { sortHolidayCampsByDate } from "@/lib/holiday-camp-dates";
import { isHolidayCamp } from "@/lib/home-activity-sections";
import { omitPastDatedEvents } from "@/lib/upcoming-events";

export const revalidate = 3600;

export const metadata: Metadata = {
  title: "School Break Camps | Little City Life",
  description:
    "School's closed. School break camps on the Upper West Side.",
};

type Props = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export default async function HolidayCampsPage({ searchParams }: Props) {
  const params = await searchParams;
  const activities = sortHolidayCampsByDate(
    omitPastDatedEvents(
      getEnrichedActivities().filter((activity) => {
        const status = (activity.Status ?? "").toString().trim().toLowerCase();
        if (status && status !== "active") return false;
        return isHolidayCamp(activity);
      })
    )
  );
  const filters = resolveActivityFilters(params, {
    defaultType: "all",
    defaultNeighborhood: "all",
  });
  const filteredCount = filterActivities(activities, filters).length;
  const filtersActive =
    Boolean(filters.search.trim()) ||
    filters.ages.length > 0 ||
    filters.days.length > 0 ||
    filters.startTimes.length > 0 ||
    filters.locationBands.length > 0 ||
    filters.categories.length > 0 ||
    filters.subcategories.length > 0 ||
    filters.prices.length > 0 ||
    Boolean(filters.whenPreset) ||
    Boolean(filters.dateFrom) ||
    Boolean(filters.dateTo) ||
    filters.freeAdmission;

  return (
    <BrowseActivitiesPage
      activities={activities}
      searchParams={params}
      title="School Break Camps"
      subtitle={
        filtersActive
          ? `School's closed. ${filteredCount} ${
              filteredCount === 1 ? "school break camp matches" : "school break camps match"
            } these filters.`
          : `School's closed. We found ${activities.length} camps on the Upper West Side that aren't.`
      }
      emptyLabel="school break camps"
      resultsPath="/holiday-camps"
      searchMode="camps"
      listOrder="date"
      groupBySchoolBreak
    />
  );
}
