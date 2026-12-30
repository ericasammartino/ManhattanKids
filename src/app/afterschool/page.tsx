import type { Metadata } from "next";
import BrowseActivitiesPage from "@/components/BrowseActivitiesPage";
import { getEnrichedActivities, isAfterschoolSearchActivity } from "@/lib/data";
import { omitPastDatedEvents } from "@/lib/upcoming-events";

export const metadata: Metadata = {
  title: "Afterschool activities on the Upper West Side | Little City Life",
  description:
    "Ways to fill the hours after pickup on the Upper West Side.",
};

type Props = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export default async function AfterschoolPage({ searchParams }: Props) {
  const params = await searchParams;
  const activities = omitPastDatedEvents(
    getEnrichedActivities().filter((activity) => {
      const status = (activity.Status ?? "").toString().trim().toLowerCase();
      if (status && status !== "active") return false;
      if (!isAfterschoolSearchActivity(activity)) return false;
      const category = (activity["Primary Category"] ?? "").trim();
      return category !== "Dining" && category !== "Museums & Culture";
    })
  );

  return (
    <BrowseActivitiesPage
      activities={activities}
      searchParams={params}
      title="Afterschool activities"
      subtitle={`${activities.length} ways to fill the hours after pickup on the Upper West Side.`}
      emptyLabel="afterschool programs"
      resultsPath="/afterschool"
      searchMode="afterschool"
    />
  );
}
