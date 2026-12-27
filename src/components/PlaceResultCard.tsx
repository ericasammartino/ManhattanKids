"use client";

import Link from "next/link";
import { useState } from "react";
import {
  formatDaysOpenSummary,
  formatOrganizationAgeRange,
  type OrganizationProfile,
} from "@/lib/organization-profiles";
import type { OrganizationReviewSummary } from "@/lib/reviews-shared";
import { getCategoryPillStyle } from "@/lib/taxonomy";
import HandDrawnIcon, { venueTypeIconName } from "@/components/HandDrawnIcon";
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
      className="sketch-card sketch-card-hover group flex h-full flex-col overflow-hidden bg-white transition-all hover:-translate-y-0.5 hover:shadow-[0_6px_18px_rgba(120,104,84,0.07)]"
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
            <span className="inline-flex items-center gap-1 rounded-full bg-white/95 px-2.5 py-1 text-[11px] font-bold text-[#292336] shadow-sm">
              Place
            </span>
          </div>
        </div>
      ) : (
        <div className="relative flex h-28 items-center justify-center sketch-border-b bg-[#FAF7F2] px-4">
          <span className="sketch-pill absolute left-3 top-3 inline-flex items-center gap-1 bg-white px-2.5 py-1 text-[11px] font-bold text-[#292336]">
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
            <HandDrawnIcon
              name={venueTypeIconName(org.setting, org.venueType)}
              className="mt-4 h-8 w-8 opacity-75"
            />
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

        <h3 className="mt-2 font-heading text-[17px] font-extrabold leading-snug tracking-tight text-[#292336] transition-colors group-hover:text-[#9B6512]">
          {org.name}
        </h3>

        {showRating && (
          <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
            <RatingStars value={reviewSummary.averageRating} size="xs" />
            <span className="text-[11px] font-bold text-[#292336]">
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
              <HandDrawnIcon name="pin" className="h-4 w-4" />
              <span className="truncate font-medium text-[#292336]">
                {org.crossStreets || org.venueType}
              </span>
            </div>
          )}
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <span className="inline-flex items-center gap-1">
              <HandDrawnIcon name="person" className="h-4 w-4" />
              {ageRange}
            </span>
            {daysSummary && (
              <span className="inline-flex items-center gap-1">
                <HandDrawnIcon name="clock" className="h-4 w-4" />
                <span>{daysSummary}</span>
              </span>
            )}
          </div>
          {costLabel && (
            <div className="flex items-center gap-1.5">
              <HandDrawnIcon name="ticket" className="h-4 w-4" />
              <span className="truncate">{costLabel}</span>
            </div>
          )}
        </div>
      </div>
    </Link>
  );
}
