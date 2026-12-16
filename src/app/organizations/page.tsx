import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowRight,
  Building2,
  Clock,
  MapPin,
  Sun,
  Ticket,
  Users,
} from "lucide-react";
import { ORGANIZATION_PAGES_ENABLED } from "@/lib/feature-flags";
import {
  formatDaysOpenSummary,
  formatOrganizationAgeRange,
  getOrganizationProfiles,
} from "@/lib/organization-profiles";
import { getOrganizationReviewSummaries } from "@/lib/reviews";
import { getCategoryPillStyle } from "@/lib/taxonomy";
import OrgLogoMark from "@/components/OrgLogoMark";
import RatingStars from "@/components/RatingStars";
import SafeFillImage from "@/components/SafeFillImage";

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
    title: "Organizations | Little City Life",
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
  try {
    reviewSummaries = await getOrganizationReviewSummaries();
  } catch (error) {
    console.error("Failed to load organization review summaries", error);
  }

  return (
    <div className="mx-auto max-w-6xl px-4 pb-8 pt-6 sm:px-6 sm:pt-10">
      {/* Header */}
      <header className="flex flex-col gap-4 border-b border-[#E8E1D5] pb-7 md:flex-row md:items-end md:justify-between">
        <div className="max-w-2xl">
          <p className="text-[11.5px] font-bold uppercase tracking-[0.14em] text-[#B86E08] sm:text-xs">
            Upper West Side Directory
          </p>
          <h1 className="mt-1.5 font-heading text-3xl font-extrabold leading-[1.1] tracking-tight text-[#1D2B4B] sm:text-4xl">
            Family Places &amp; Organizations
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
            href="/#programs"
            className="inline-flex items-center gap-1.5 rounded-full border border-[#DDD6CA] bg-white px-4 py-1.5 text-xs font-bold text-[#1D2B4B] transition-colors hover:border-[#C5BBA8] hover:bg-[#FAF7F2]"
          >
            <span>Afterschool Programs</span>
            <ArrowRight className="h-3.5 w-3.5" aria-hidden />
          </Link>
        </div>
      </header>

      {/* Organization Cards Grid */}
      <div className="mt-7 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
        {organizations.map((org) => {
          const ageRange = formatOrganizationAgeRange(
            org.minimumAge,
            org.maximumAge
          );
          const daysSummary = formatDaysOpenSummary(org.daysOpen);
          const isOutdoor = org.setting?.toLowerCase() === "outdoor";
          const hasPhoto = Boolean(org.featuredImage);
          const reviewSummary = reviewSummaries[org.slug];
          const showRating =
            reviewSummary != null && reviewSummary.reviewCount > 0;

          return (
            <Link
              key={org.slug}
              href={`/organizations/${org.slug}`}
              className="group flex flex-col overflow-hidden rounded-3xl border border-[#E8E1D5] bg-white shadow-[0_6px_24px_rgba(29,43,75,0.05)] transition-all hover:-translate-y-0.5 hover:border-[#D5C8B3] hover:shadow-[0_14px_34px_rgba(29,43,75,0.09)]"
            >
              {/* Card Visual Header */}
              {hasPhoto ? (
                <div className="relative h-48 w-full overflow-hidden bg-[#EFE9DF]">
                  <SafeFillImage
                    src={org.featuredImage!}
                    alt={org.featuredImageAlt ?? org.name}
                    className="object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                    sizes="(max-width: 768px) 100vw, (max-width: 1024px) 50vw, 33vw"
                  />
                  <div
                    aria-hidden
                    className="pointer-events-none absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-[#1D2B4B]/45 to-transparent"
                  />
                  <div className="absolute left-3.5 top-3.5 flex flex-wrap gap-1.5">
                    {org.venueType && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-white/95 px-2.5 py-1 text-[11px] font-bold text-[#1D2B4B] shadow-sm backdrop-blur-sm">
                        {isOutdoor ? (
                          <Sun
                            className="h-3 w-3 text-[#D9820B]"
                            aria-hidden
                          />
                        ) : (
                          <Building2
                            className="h-3 w-3 text-[#1D2B4B]"
                            aria-hidden
                          />
                        )}
                        {org.venueType}
                      </span>
                    )}
                  </div>
                  {org.logoUrl && (
                    <div className="absolute bottom-3 left-3.5 flex h-11 max-w-[160px] items-center justify-center rounded-xl border border-[#E8E1D5] bg-white/95 px-2.5 py-1.5 shadow-sm backdrop-blur-sm">
                      <OrgLogoMark
                        src={org.logoUrl}
                        alt={org.logoAlt ?? `${org.name} logo`}
                        isLogo
                        className="max-h-full w-auto max-w-full object-contain"
                      />
                    </div>
                  )}
                </div>
              ) : (
                <div
                  className="relative flex h-48 w-full flex-col items-center justify-center border-b border-[#EFE9DF] bg-[#FAF7F2] px-6 py-5"
                  style={{
                    backgroundImage:
                      "radial-gradient(ellipse 70% 80% at 92% 8%, rgba(246, 179, 70, 0.2), transparent 60%)",
                  }}
                >
                  <div
                    aria-hidden
                    className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-[#F6B346] via-[#F6B346]/70 to-[#1D2B4B]/20"
                  />
                  <div className="absolute left-3.5 top-3.5">
                    {org.venueType && (
                      <span className="inline-flex items-center gap-1 rounded-full border border-[#E8E1D5] bg-white px-2.5 py-1 text-[11px] font-bold text-[#1D2B4B]">
                        <Building2
                          className="h-3 w-3 text-[#B86E08]"
                          aria-hidden
                        />
                        {org.venueType}
                      </span>
                    )}
                  </div>
                  {org.logoUrl && (
                    <div className="mt-4 flex h-24 w-full max-w-[240px] items-center justify-center rounded-2xl border border-[#E8E1D5] bg-white px-5 py-3.5 shadow-[0_6px_18px_rgba(29,43,75,0.06)] transition-transform duration-300 group-hover:scale-[1.02]">
                      <OrgLogoMark
                        src={org.logoUrl}
                        alt={org.logoAlt ?? `${org.name} logo`}
                        isLogo
                        className="max-h-full w-auto max-w-full object-contain"
                      />
                    </div>
                  )}
                </div>
              )}

              {/* Card Body */}
              <div className="flex flex-1 flex-col p-5">
                <div className="flex flex-wrap gap-1.5">
                  {org.categories.slice(0, 2).map((cat) => {
                    const style = getCategoryPillStyle(cat);
                    return (
                      <span
                        key={cat}
                        className="inline-flex rounded-full px-2.5 py-0.5 text-[10.5px] font-bold"
                        style={{
                          backgroundColor: style.background,
                          color: style.color,
                        }}
                      >
                        {cat}
                      </span>
                    );
                  })}
                  {org.categories.length > 2 && (
                    <span className="inline-flex rounded-full border border-[#E8E1D5] bg-[#FAF7F2] px-2 py-0.5 text-[10.5px] font-semibold text-[#5A5466]">
                      +{org.categories.length - 2} more
                    </span>
                  )}
                </div>

                <h2 className="mt-2.5 font-heading text-lg font-extrabold leading-snug tracking-tight text-[#1D2B4B] transition-colors group-hover:text-[#B86E08]">
                  {org.name}
                </h2>

                {showRating && (
                  <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                    <RatingStars value={reviewSummary.averageRating} size="xs" />
                    <span className="text-[11px] font-bold text-[#1D2B4B]">
                      {reviewSummary.averageRating.toFixed(1)}
                    </span>
                    <span className="text-[11px] font-semibold text-[#8A8494]">
                      ({reviewSummary.reviewCount} review
                      {reviewSummary.reviewCount === 1 ? "" : "s"})
                    </span>
                  </div>
                )}

                {org.description && (
                  <p className="mt-1.5 text-[13.5px] leading-relaxed text-[#5A5466]">
                    {org.description}
                  </p>
                )}

                {/* Compact Meta List */}
                <div className="mt-4 space-y-1.5 text-xs text-[#5A5466]">
                  {org.crossStreets && (
                    <div className="flex items-center gap-1.5">
                      <MapPin
                        className="h-3.5 w-3.5 shrink-0 text-[#B86E08]"
                        aria-hidden
                      />
                      <span className="truncate font-medium text-[#1D2B4B]">
                        {org.crossStreets}
                      </span>
                    </div>
                  )}
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                    <span className="inline-flex items-center gap-1">
                      <Users
                        className="h-3.5 w-3.5 shrink-0 text-[#8A8494]"
                        aria-hidden
                      />
                      <span>{ageRange}</span>
                    </span>
                    {daysSummary && (
                      <span className="inline-flex items-center gap-1">
                        <Clock
                          className="h-3.5 w-3.5 shrink-0 text-[#8A8494]"
                          aria-hidden
                        />
                        <span>{daysSummary}</span>
                      </span>
                    )}
                  </div>
                  {(org.admission || org.costStructure) && (
                    <div className="flex items-center gap-1.5">
                      <Ticket
                        className="h-3.5 w-3.5 shrink-0 text-[#8A8494]"
                        aria-hidden
                      />
                      <span className="truncate">
                        {[org.admission, org.costStructure]
                          .filter(Boolean)
                          .join(" · ")}
                      </span>
                    </div>
                  )}
                </div>

                <div className="mt-auto pt-4">
                  <div className="flex items-center justify-between border-t border-[#EFE9DF] pt-3 text-xs font-bold text-[#1D2B4B]">
                    <span>View full profile</span>
                    <ArrowRight
                      className="h-4 w-4 text-[#B86E08] transition-transform group-hover:translate-x-0.5"
                      aria-hidden
                    />
                  </div>
                </div>
              </div>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
