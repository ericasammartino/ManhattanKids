import { Suspense } from "react";
import ActivitiesClient from "@/app/activities/ActivitiesClient";
import PageBackLink from "@/components/PageBackLink";
import { resolveActivityFilters } from "@/lib/activity-filters";
import { toClientActivities } from "@/lib/client-catalog";
import type { EnrichedActivity } from "@/types";

type Props = {
  activities: EnrichedActivity[];
  searchParams: Record<string, string | string[] | undefined>;
  title: string;
  emptyLabel: string;
};

export default function BrowseActivitiesPage({
  activities,
  searchParams,
  title,
  emptyLabel,
}: Props) {
  const initialFilters = resolveActivityFilters(searchParams, {
    defaultType: "all",
    defaultNeighborhood: "all",
  });

  return (
    <div className="pb-8">
      <div className="mx-auto max-w-6xl px-5 pt-5 md:px-6">
        <PageBackLink />
      </div>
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
          title={title}
          emptyLabel={emptyLabel}
          groupedCards
        />
      </Suspense>
    </div>
  );
}
