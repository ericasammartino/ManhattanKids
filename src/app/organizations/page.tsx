import type { Metadata } from "next";
import { notFound } from "next/navigation";
import OrganizationsDirectory from "@/components/OrganizationsDirectory";
import PageBackLink from "@/components/PageBackLink";
import { ORGANIZATION_PAGES_ENABLED, REVIEWS_ENABLED } from "@/lib/feature-flags";
import { getVisitablePlaces } from "@/lib/organization-profiles";
import { getOrganizationReviewSummaries } from "@/lib/reviews";

export function generateMetadata(): Metadata {
  if (!ORGANIZATION_PAGES_ENABLED) {
    return {
      robots: {
        index: false,
        follow: false,
      },
    };
  }

  return {
    title: "Places to Visit | Little City Life",
    description:
      "Upper West Side spots to play, learn, climb, and make a mess, all in one place.",
  };
}

export default async function OrganizationsDirectoryPage() {
  if (!ORGANIZATION_PAGES_ENABLED) {
    notFound();
  }

  const organizations = [...getVisitablePlaces()].sort((a, b) =>
    a.name.localeCompare(b.name, "en", {
      sensitivity: "base",
      numeric: true,
    })
  );
  let reviewSummaries: Awaited<
    ReturnType<typeof getOrganizationReviewSummaries>
  > = {};
  if (REVIEWS_ENABLED) {
    try {
      reviewSummaries = await getOrganizationReviewSummaries();
    } catch (error) {
      console.error("Failed to load organization review summaries", error);
    }
  }

  return (
    <div className="mx-auto max-w-6xl px-4 pb-8 pt-6 sm:px-6 sm:pt-10">
      <div className="mb-4">
        <PageBackLink />
      </div>
      <header className="border-b border-[#E8E1D5] pb-7">
        <h1 className="font-heading text-3xl font-extrabold leading-[1.1] tracking-tight text-[#1D2B4B] sm:text-4xl">
          Places to Visit
        </h1>
        <p className="mt-2.5 max-w-2xl text-[15px] leading-relaxed text-[#5A5466] sm:text-base">
          {organizations.length} Upper West Side spots to play, learn, climb, and
          make a mess, all in one place.
        </p>
      </header>

      <OrganizationsDirectory
        organizations={organizations}
        reviewSummaries={reviewSummaries}
      />
    </div>
  );
}
