import { Suspense } from "react";
import { getEnrichedActivities } from "@/lib/data";
import { resolveActivityFilters } from "@/lib/activity-filters";
import {
  getUpcomingEvents,
  omitPastDatedEvents,
} from "@/lib/upcoming-events";
import UpcomingEventsSection from "@/components/UpcomingEventsSection";
import ActivitiesClient from "./ActivitiesClient";
import PageBackLink from "@/components/PageBackLink";
import { toClientActivities } from "@/lib/client-catalog";

type Props = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export default async function ActivitiesPage({ searchParams }: Props) {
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
  const upcomingEvents = getUpcomingEvents();
  const hasDiscoveryQuery = Object.keys(params).some((key) => {
    const value = params[key];
    if (value == null) return false;
    if (Array.isArray(value)) return value.some((v) => Boolean(v?.trim()));
    return Boolean(value.trim());
  });

  return (
    <div className="pb-12">
      <div className="mx-auto max-w-6xl px-5 pt-5 md:px-6 md:pt-7">
        <PageBackLink />
      </div>
      {!hasDiscoveryQuery && upcomingEvents.length > 0 && (
        <div className="mx-auto max-w-6xl px-5 pb-8 pt-6 md:px-6 md:pb-10 md:pt-8">
          <UpcomingEventsSection
            events={upcomingEvents}
            hideCalendarLink
            previewCount={8}
          />
        </div>
      )}

      <Suspense
        fallback={
          <div className="mx-auto max-w-6xl px-4 py-8 text-muted">
            Loading activities…
          </div>
        }
      >
        <ActivitiesClient
          activities={toClientActivities(activities)}
          initialFilters={initialFilters}
          title="Activities calendar"
          emptyLabel="activities"
          groupedCards
        />
      </Suspense>
    </div>
  );
}
