import type { Metadata } from "next";
import { notFound } from "next/navigation";
import OrganizationsDirectory from "@/components/OrganizationsDirectory";
import PageBackLink from "@/components/PageBackLink";
import { ORGANIZATION_PAGES_ENABLED, REVIEWS_ENABLED } from "@/lib/feature-flags";
import { calendarDayKey, shuffleForDay } from "@/lib/daily-shuffle";
import { getClassOrganizations } from "@/lib/organization-profiles";
import { getOrganizationReviewSummaries } from "@/lib/reviews";

export const revalidate = 3600;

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
    title: "Classes on the UWS | Little City Life",
    description:
      "Upper West Side studios, schools, and programs where you sign up for classes in advance.",
  };
}

export default async function ClassesDirectoryPage() {
  if (!ORGANIZATION_PAGES_ENABLED) {
    notFound();
  }

  const organizations = shuffleForDay(
    getClassOrganizations(),
    `${calendarDayKey()}:classes`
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
    <div className="mx-auto max-w-6xl px-5 pb-12 pt-5 md:px-6 md:pt-7">
      <PageBackLink />
      <header className="mt-4">
        <h1 className="font-heading text-3xl font-extrabold tracking-tight text-[#292336] sm:text-4xl">
          Classes on the UWS
        </h1>
        <p className="mt-2 max-w-2xl text-[15px] leading-relaxed text-[#5A5466]">
          {organizations.length} Upper West Side studios, schools, and programs
          where you sign up for classes in advance.
        </p>
      </header>

      <OrganizationsDirectory
        organizations={organizations}
        reviewSummaries={reviewSummaries}
        searchPlaceholder="Search classes on the UWS..."
        searchAriaLabel="Search classes on the UWS"
        singularLabel="program"
        pluralLabel="programs"
        hiddenCategories={["Afterschool Care", "Museums & Culture"]}
      />
    </div>
  );
}
