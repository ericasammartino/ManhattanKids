import type { Metadata } from "next";
import PageBackLink from "@/components/PageBackLink";
import { MobileListingSquareCard } from "@/components/MobileListingSquareCard";
import { getEnrichedActivities } from "@/lib/data";
import { listSummerCampOrganizations } from "@/lib/summer-camp-orgs";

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

export default function SummerCampsPage() {
  const organizations = listSummerCampOrganizations(getEnrichedActivities());

  return (
    <div className="mx-auto max-w-6xl px-5 pb-12 pt-5 md:px-6 md:pt-7">
      <PageBackLink />
      <header className="mt-4">
        <h1 className="font-heading text-3xl font-extrabold tracking-tight text-[#292336] sm:text-4xl">
          Summer Camps
        </h1>
        <p className="mt-2 max-w-2xl text-[15px] leading-relaxed text-[#5A5466]">
          {organizations.length}{" "}
          {organizations.length === 1 ? "organization" : "organizations"} with
          summer camp options.
        </p>
      </header>

      {organizations.length === 0 ? (
        <p className="sketch-card-dashed mt-6 bg-[#FAF7F2] px-4 py-6 text-sm text-[#5A5466]">
          No summer camp organizations are listed yet.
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
