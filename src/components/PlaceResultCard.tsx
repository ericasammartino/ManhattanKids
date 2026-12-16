"use client";

import Link from "next/link";
import { useState } from "react";
import { Building2, Clock, MapPin, Sun, Ticket, Users } from "lucide-react";
import {
  formatDaysOpenSummary,
  formatOrganizationAgeRange,
  type OrganizationProfile,
} from "@/lib/organization-profiles";
import type { OrganizationReviewSummary } from "@/lib/reviews-shared";
import { getCategoryPillStyle } from "@/lib/taxonomy";
import OrgLogoMark from "@/components/OrgLogoMark";
import RatingStars from "@/components/RatingStars";
import SafeFillImage from "@/components/SafeFillImage";

type Props = {
  org: OrganizationProfile;
  reviewSummary?: OrganizationReviewSummary | null;
};

export default function PlaceResultCard({ org, reviewSummary = null }: Props) {
  const ageRange = formatOrganizationAgeRange(org.minimumAge, org.maximumAge);
  const daysSummary = formatDaysOpenSummary(org.daysOpen);
  const isOutdoor = org.setting?.toLowerCase() === "outdoor";
  const [photoFailed, setPhotoFailed] = useState(false);
  const hasPhoto = Boolean(org.featuredImage) && !photoFailed;
  const showRating =
    reviewSummary != null && reviewSummary.reviewCount > 0;
  const costLabel = [org.admission, org.costStructure]
    .filter(Boolean)
    .join(" · ");

  return (
    <Link
      href={`/organizations/${org.slug}`}
      className="group flex h-full flex-col overflow-hidden rounded-3xl border border-[#E8E1D5] bg-white shadow-[0_6px_24px_rgba(29,43,75,0.05)] transition-all hover:-translate-y-0.5 hover:border-[#D5C8B3] hover:shadow-[0_14px_34px_rgba(29,43,75,0.09)]"
    >
      {hasPhoto ? (
        <div className="relative h-40 w-full overflow-hidden bg-[#EFE9DF]">
          <SafeFillImage
            src={org.featuredImage!}
            alt={org.featuredImageAlt ?? org.name}
            className="object-cover transition-transform duration-300 group-hover:scale-[1.03]"
            sizes="(max-width: 768px) 100vw, (max-width: 1024px) 50vw, 33vw"
            onFailed={() => setPhotoFailed(true)}
          />
          <div className="absolute left-3 top-3">
            <span className="inline-flex items-center gap-1 rounded-full bg-white/95 px-2.5 py-1 text-[11px] font-bold text-[#1D2B4B] shadow-sm">
              Place
            </span>
          </div>
        </div>
      ) : (
        <div className="relative flex h-28 items-center justify-center border-b border-[#EFE9DF] bg-[#FAF7F2] px-4">
          <span className="absolute left-3 top-3 inline-flex items-center gap-1 rounded-full border border-[#E8E1D5] bg-white px-2.5 py-1 text-[11px] font-bold text-[#1D2B4B]">
            Place
          </span>
          {org.logoUrl ? (
            <div className="mt-4 flex h-14 max-w-[180px] items-center justify-center">
              <OrgLogoMark
                src={org.logoUrl}
                alt={org.logoAlt ?? `${org.name} logo`}
                isLogo
                className="max-h-14 w-auto max-w-[180px] object-contain"
              />
            </div>
          ) : (
            <Building2 className="mt-4 h-8 w-8 text-[#B86E08]" aria-hidden />
          )}
        </div>
      )}

      <div className="flex flex-1 flex-col p-4">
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
        </div>

        <h3 className="mt-2 font-heading text-[17px] font-extrabold leading-snug tracking-tight text-[#1D2B4B] transition-colors group-hover:text-[#B86E08]">
          {org.name}
        </h3>

        {showRating && (
          <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
            <RatingStars value={reviewSummary.averageRating} size="xs" />
            <span className="text-[11px] font-bold text-[#1D2B4B]">
              {reviewSummary.averageRating.toFixed(1)}
            </span>
            <span className="text-[11px] font-semibold text-[#8A8494]">
              ({reviewSummary.reviewCount})
            </span>
          </div>
        )}

        {org.description && (
          <p className="mt-1.5 text-[13px] leading-relaxed text-[#5A5466]">
            {org.description}
          </p>
        )}

        <div className="mt-3 space-y-1 text-xs text-[#5A5466]">
          {(org.crossStreets || org.venueType) && (
            <div className="flex items-center gap-1.5">
              {isOutdoor ? (
                <Sun className="h-3.5 w-3.5 shrink-0 text-[#D9820B]" aria-hidden />
              ) : (
                <MapPin
                  className="h-3.5 w-3.5 shrink-0 text-[#B86E08]"
                  aria-hidden
                />
              )}
              <span className="truncate font-medium text-[#1D2B4B]">
                {org.crossStreets || org.venueType}
              </span>
            </div>
          )}
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <span className="inline-flex items-center gap-1">
              <Users className="h-3.5 w-3.5 shrink-0 text-[#8A8494]" aria-hidden />
              {ageRange}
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
          {costLabel && (
            <div className="flex items-center gap-1.5">
              <Ticket
                className="h-3.5 w-3.5 shrink-0 text-[#8A8494]"
                aria-hidden
              />
              <span className="truncate">{costLabel}</span>
            </div>
          )}
        </div>
      </div>
    </Link>
  );
}
