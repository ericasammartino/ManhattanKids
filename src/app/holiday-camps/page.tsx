import type { Metadata } from "next";
import BrowseActivitiesPage from "@/components/BrowseActivitiesPage";
import { getEnrichedActivities } from "@/lib/data";
import { isHolidayCamp } from "@/lib/home-activity-sections";
import { omitPastDatedEvents } from "@/lib/upcoming-events";

export const metadata: Metadata = {
  title: "School break camps on the Upper West Side | Little City Life",
  description:
    "Search school break camps on the Upper West Side by age, day, time, and location.",
};

type Props = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export default async function HolidayCampsPage({ searchParams }: Props) {
  const params = await searchParams;
  const activities = omitPastDatedEvents(
    getEnrichedActivities().filter((activity) => {
      const status = (activity.Status ?? "").toString().trim().toLowerCase();
      if (status && status !== "active") return false;
      return isHolidayCamp(activity);
    })
  );

  return (
    <BrowseActivitiesPage
      activities={activities}
      searchParams={params}
      title="School break camps"
      emptyLabel="school break camps"
    />
  );
}
