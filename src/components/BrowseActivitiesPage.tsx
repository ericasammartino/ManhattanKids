import { Suspense } from "react";
import ActivitiesClient from "@/app/activities/ActivitiesClient";
import HomeCompactSearch, {
  type CompactSearchMode,
} from "@/components/HomeCompactSearch";
import PageBackLink from "@/components/PageBackLink";
import { resolveActivityFilters } from "@/lib/activity-filters";
import { toClientActivities } from "@/lib/client-catalog";
import type { EnrichedActivity } from "@/types";

type Props = {
  activities: EnrichedActivity[];
  searchParams: Record<string, string | string[] | undefined>;
  title: string;
  subtitle: string;
  emptyLabel: string;
  resultsPath: string;
  searchMode: CompactSearchMode;
  /** Activity lists default to date, time, then age. */
  listOrder?: "shuffle" | "date";
  /** School Break Camps page: split listings under each school break. */
  groupBySchoolBreak?: boolean;
};

export default function BrowseActivitiesPage({
  activities,
  searchParams,
  title,
  subtitle,
  emptyLabel,
  resultsPath,
  searchMode,
  listOrder = "shuffle",
  groupBySchoolBreak = false,
}: Props) {
  const initialFilters = resolveActivityFilters(searchParams, {
    defaultType: "all",
    defaultNeighborhood: "all",
  });
  const clientActivities = toClientActivities(activities);

  return (
    <div className="pb-12">
      <div className="mx-auto max-w-6xl px-5 pt-5 md:px-6 md:pt-7">
        <PageBackLink />
        <header className="mt-4">
          <h1 className="font-heading text-3xl font-extrabold tracking-tight text-[#292336] sm:text-4xl">
            {title}
          </h1>
          <p className="mt-2 max-w-2xl text-[15px] leading-relaxed text-[#5A5466]">
            {subtitle}
          </p>
        </header>
        <div className="mt-5">
          <Suspense fallback={null}>
            <HomeCompactSearch
              resultsPath={resultsPath}
              defaultType="all"
              mode={searchMode}
              subcategoryActivities={clientActivities}
            />
          </Suspense>
        </div>
      </div>
      <Suspense
        fallback={
          <div className="mx-auto max-w-6xl px-5 py-8 text-muted md:px-6">
            Loading activities…
          </div>
        }
      >
        <ActivitiesClient
          activities={clientActivities}
          initialFilters={initialFilters}
          title={title}
          subtitle={subtitle}
          emptyLabel={emptyLabel}
          groupedCards
          hideInlineFilters
          hideMobileFilterButton
          hideHeading
          heroAligned
          listOrder={listOrder}
          groupBySchoolBreak={groupBySchoolBreak}
        />
      </Suspense>
    </div>
  );
}
