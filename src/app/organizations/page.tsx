import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowRight } from "lucide-react";
import OrganizationsDirectory from "@/components/OrganizationsDirectory";
import PageBackLink from "@/components/PageBackLink";
import { ORGANIZATION_PAGES_ENABLED, REVIEWS_ENABLED } from "@/lib/feature-flags";
import { getOrganizationProfiles } from "@/lib/organization-profiles";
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
    title: "Browse Places | Little City Life",
    description:
      "Explore Upper West Side museums, playgrounds, and indoor play centers for NYC families on Little City Life.",
  };
}

export default async function OrganizationsDirectoryPage() {
  if (!ORGANIZATION_PAGES_ENABLED) {
    notFound();
  }

  const organizations = [...getOrganizationProfiles()].sort((a, b) =>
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
      <header className="flex flex-col gap-4 border-b border-[#E8E1D5] pb-7 md:flex-row md:items-end md:justify-between">
        <div className="max-w-2xl">
          <p className="text-[11.5px] font-bold uppercase tracking-[0.14em] text-[#B86E08] sm:text-xs">
            Upper West Side Directory
          </p>
          <h1 className="mt-1.5 font-heading text-3xl font-extrabold leading-[1.1] tracking-tight text-[#1D2B4B] sm:text-4xl">
            Browse Places
          </h1>
          <p className="mt-2.5 text-[15px] leading-relaxed text-[#5A5466] sm:text-base">
            Explore dedicated guides for Upper West Side museums, playgrounds,
            and indoor play spaces — including hours, admission, age ranges, and
            family amenities.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <span className="inline-flex items-center rounded-full border border-[#E8E1D5] bg-[#FAF7F2] px-3.5 py-1.5 text-xs font-bold text-[#1D2B4B]">
            {organizations.length} organizations
          </span>
          <Link
            href="/afterschool"
            className="inline-flex items-center gap-1.5 rounded-full border border-[#DDD6CA] bg-white px-4 py-1.5 text-xs font-bold text-[#1D2B4B] transition-colors hover:border-[#C5BBA8] hover:bg-[#FAF7F2]"
          >
            <span>Afterschool Programs</span>
            <ArrowRight className="h-3.5 w-3.5" aria-hidden />
          </Link>
        </div>
      </header>

      <OrganizationsDirectory
        organizations={organizations}
        reviewSummaries={reviewSummaries}
      />
    </div>
  );
}
