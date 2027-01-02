import type { Metadata } from "next";
import BrowseActivitiesPage from "@/components/BrowseActivitiesPage";
import { getEnrichedActivities } from "@/lib/data";
import { sortHolidayCampsByDate } from "@/lib/holiday-camp-dates";
import { isSummerCampActivity } from "@/lib/summer-camps";
import { omitPastDatedEvents } from "@/lib/upcoming-events";

export const revalidate = 3600;

export const metadata: Metadata = {
  title: "Summer Camps on the Upper West Side | Little City Life",
  description: "Upper West Side organizations that offer summer camps.",
};

type Props = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export default async function SummerCampsPage({ searchParams }: Props) {
  const params = await searchParams;
  const activities = sortHolidayCampsByDate(
    omitPastDatedEvents(
      getEnrichedActivities().filter((activity) => isSummerCampActivity(activity))
    )
  );

  return (
    <BrowseActivitiesPage
      activities={activities}
      searchParams={params}
      title="Summer Camps"
      subtitle={`${activities.length} ${
        activities.length === 1 ? "summer camp" : "summer camps"
      } on the Upper West Side.`}
      emptyLabel="summer camps"
      resultsPath="/summer-camps"
      searchMode="camps"
      listOrder="date"
    />
  );
}
