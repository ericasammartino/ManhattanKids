import type { Metadata } from "next";
import BrowseActivitiesPage from "@/components/BrowseActivitiesPage";
import { getEnrichedActivities } from "@/lib/data";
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

  return (
    <BrowseActivitiesPage
      activities={activities}
      searchParams={params}
      title="School Break Camps"
      subtitle={`School's closed. We found ${activities.length} camps on the Upper West Side that aren't.`}
      emptyLabel="school break camps"
      resultsPath="/holiday-camps"
      searchMode="camps"
      listOrder="date"
    />
  );
}
