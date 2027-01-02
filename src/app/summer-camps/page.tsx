import type { Metadata } from "next";
import { Suspense } from "react";
import HomeCompactSearch from "@/components/HomeCompactSearch";
import { MobileListingSquareCard } from "@/components/MobileListingSquareCard";
import PageBackLink from "@/components/PageBackLink";
import { resolveActivityFilters } from "@/lib/activity-filters";
import { toClientActivities } from "@/lib/client-catalog";
import { filterActivities, getEnrichedActivities } from "@/lib/data";
import { listSummerCampOrganizations } from "@/lib/summer-camp-orgs";
import { isSummerCampActivity } from "@/lib/summer-camps";

const DESKTOP_SQUARE_GRID_CLASS =
  "hidden gap-4 md:grid md:grid-cols-3 lg:grid-cols-4";
const DESKTOP_SQUARE_IMAGE_SIZES =
  "(max-width: 767px) 50vw, (max-width: 1023px) 33vw, 25vw";

export const revalidate = 3600;

export const metadata: Metadata = {
  title: "Summer Camps on the Upper West Side | Little City Life",
  description:
    "Upper West Side organizations that offer summer camps.",
};

type Props = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

function summerCampFiltersActive(
  filters: ReturnType<typeof resolveActivityFilters>
): boolean {
  return (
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
    filters.freeAdmission
  );
}

export default async function SummerCampsPage({ searchParams }: Props) {
  const params = await searchParams;
  const filters = resolveActivityFilters(params, {
    defaultType: "all",
    defaultNeighborhood: "all",
  });
  const camps = getEnrichedActivities().filter((activity) =>
    isSummerCampActivity(activity)
  );
  const filteredCamps = filterActivities(camps, filters);
  const organizations = listSummerCampOrganizations(filteredCamps);
  const filtersActive = summerCampFiltersActive(filters);
  const clientCamps = toClientActivities(camps);

  const subtitle = filtersActive
    ? `${organizations.length} ${
        organizations.length === 1 ? "organization" : "organizations"
      } with ${filteredCamps.length} ${
        filteredCamps.length === 1 ? "summer camp" : "summer camps"
      } matching these filters.`
    : `${organizations.length} ${
        organizations.length === 1 ? "organization" : "organizations"
      } with summer camp options.`;

  return (
    <div className="mx-auto max-w-6xl px-5 pb-12 pt-5 md:px-6 md:pt-7">
      <PageBackLink />
      <header className="mt-4">
        <h1 className="font-heading text-3xl font-extrabold tracking-tight text-[#292336] sm:text-4xl">
          Summer Camps
        </h1>
        <p className="mt-2 max-w-2xl text-[15px] leading-relaxed text-[#5A5466]">
          {subtitle}
        </p>
      </header>

      <div className="mt-5">
        <Suspense fallback={null}>
          <HomeCompactSearch
            resultsPath="/summer-camps"
            defaultType="all"
            mode="camps"
            subcategoryActivities={clientCamps}
          />
        </Suspense>
      </div>

      {organizations.length === 0 ? (
        <p className="sketch-card-dashed mt-6 bg-[#FAF7F2] px-4 py-6 text-sm text-[#5A5466]">
          {filtersActive
            ? "No summer camp organizations match these filters."
            : "No summer camp organizations are listed yet."}
        </p>
      ) : (
        <>
          <ul
            className="mt-6 grid grid-cols-2 gap-3 md:hidden"
            aria-label="Organizations with summer camps"
          >
            {organizations.map((org) => (
              <li key={org.key}>
                <MobileListingSquareCard
                  title={org.name}
                  href={org.href}
                  orgName={null}
                  category="Summer camps"
                  imageSrc={org.imageSrc}
                  imageFit={org.imageFit}
                  imageAlt={org.imageAlt}
                  textFallback={org.name}
                  secondaryMeta={
                    org.campCount === 1
                      ? "1 summer camp"
                      : `${org.campCount} summer camps`
                  }
                  variant="rail"
                  sizes="(max-width: 768px) 46vw, 240px"
                />
              </li>
            ))}
          </ul>
          <ul
            className={`mt-6 ${DESKTOP_SQUARE_GRID_CLASS}`}
            aria-label="Organizations with summer camps"
          >
            {organizations.map((org) => (
              <li key={org.key}>
                <MobileListingSquareCard
                  title={org.name}
                  href={org.href}
                  orgName={null}
                  category="Summer camps"
                  imageSrc={org.imageSrc}
                  imageFit={org.imageFit}
                  imageAlt={org.imageAlt}
                  textFallback={org.name}
                  secondaryMeta={
                    org.campCount === 1
                      ? "1 summer camp"
                      : `${org.campCount} summer camps`
                  }
                  variant="rail"
                  sizes={DESKTOP_SQUARE_IMAGE_SIZES}
                />
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}
