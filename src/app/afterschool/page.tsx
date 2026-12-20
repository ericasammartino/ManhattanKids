import type { Metadata } from "next";
import BrowseActivitiesPage from "@/components/BrowseActivitiesPage";
import { isAfterschoolProgram, getEnrichedActivities } from "@/lib/data";
import { omitPastDatedEvents } from "@/lib/upcoming-events";

export const metadata: Metadata = {
  title: "Afterschool activities on the Upper West Side | Little City Life",
  description:
    "Search afterschool programs on the Upper West Side by age, day, time, and location.",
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
      return isAfterschoolProgram(activity);
    })
  );

  return (
    <BrowseActivitiesPage
      activities={activities}
      searchParams={params}
      title="Afterschool"
      emptyLabel="afterschool programs"
    />
  );
}
