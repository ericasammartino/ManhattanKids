import Link from "next/link";
import HandDrawnIcon from "@/components/HandDrawnIcon";
import OrgLogoMark from "@/components/OrgLogoMark";
import SafeFillImage from "@/components/SafeFillImage";
import {
  formatDaysOpenSummary,
  formatOrganizationAgeRange,
  type OrganizationProfile,
} from "@/lib/organization-profiles";
import { getCategoryPillStyle, normalizePrimaryCategory } from "@/lib/taxonomy";

type Props = {
  title?: string;
  seeAllHref?: string;
  seeAllLabel?: string;
  places: OrganizationProfile[];
  headingId?: string;
  previewCount?: number;
};

export default function HomePlacesStripSection({
  title = "Explore places to visit on the UWS",
  seeAllHref = "/organizations",
  seeAllLabel = "See all",
  places,
  headingId = "home-places-heading",
  previewCount = 3,
}: Props) {
  if (places.length === 0) return null;

  const visible = places.slice(0, previewCount);

  return (
    <section
      className="mx-auto max-w-6xl px-5 md:px-6"
      aria-labelledby={headingId}
    >
      <div className="flex flex-wrap items-end justify-between gap-3">
        <h2
          id={headingId}
          className="sketch-underline font-heading text-[1.65rem] font-extrabold tracking-tight text-[#1D2B4B] sm:text-[1.85rem]"
        >
          {title}
        </h2>
        <Link
          href={seeAllHref}
          className="inline-flex items-center gap-1.5 text-[13px] font-bold text-[#1D2B4B] transition-colors hover:text-[#B85B2D]"
        >
          <span>{seeAllLabel}</span>
          <HandDrawnIcon name="arrow-right" className="h-3.5 w-3.5" />
        </Link>
      </div>

      <ul
        className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3"
        aria-label={title}
      >
        {visible.map((org, index) => {
          const href = `/organizations/${org.slug}`;
          const category =
            normalizePrimaryCategory(org.categories[0]) ??
            org.categories[0] ??
            null;
          const categoryPillStyle = getCategoryPillStyle(category);
          const ageLabel = formatOrganizationAgeRange(
            org.minimumAge,
            org.maximumAge
          );
          const daysSummary = formatDaysOpenSummary(org.daysOpen);
          const location =
            org.crossStreets?.trim() ||
            org.address?.trim() ||
            org.venueType?.trim() ||
            null;

          return (
            <li
              key={org.slug}
              className="animate-fade-up"
              style={{
                animationDelay: `${40 + Math.min(index, 8) * 30}ms`,
              }}
            >
              <Link
                href={href}
                className="sketch-card sketch-card-hover flex h-full flex-col overflow-hidden bg-white shadow-[0_4px_16px_rgba(29,43,75,0.05)] transition hover:shadow-[0_10px_24px_rgba(29,43,75,0.08)]"
              >
                <div className="relative aspect-[16/10] overflow-hidden bg-[#F3ECE0]">
                  {org.featuredImage ? (
                    <SafeFillImage
                      src={org.featuredImage}
                      alt={org.featuredImageAlt || org.name}
                      className="object-cover"
                      sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                    />
                  ) : (
                    <div className="flex h-full items-center justify-center px-6 py-5">
                      <OrgLogoMark
                        src={org.logoUrl}
                        alt={org.logoAlt || `${org.name} logo`}
                        textFallback={org.name}
                        isLogo={Boolean(org.logoUrl)}
                        className="max-h-full max-w-full object-contain"
                        textClassName="text-[15px]"
                      />
                    </div>
                  )}
                </div>
                <div className="flex flex-1 flex-col px-4 pb-4 pt-3.5">
                  {category && (
                    <span
                      className="mb-2 inline-flex w-fit max-w-full truncate rounded-full px-2.5 py-1 text-[11px] font-semibold leading-none"
                      style={{
                        backgroundColor: categoryPillStyle.background,
                        color: categoryPillStyle.color,
                      }}
                    >
                      {category}
                    </span>
                  )}
                  <h3 className="line-clamp-2 text-[15px] font-extrabold leading-snug text-[#1D2B4B]">
                    {org.name}
                  </h3>
                  <p className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-[12px] font-semibold text-[#6B6578]">
                    {ageLabel && <span>{ageLabel}</span>}
                    {ageLabel && daysSummary && <span aria-hidden>|</span>}
                    {daysSummary && <span>{daysSummary}</span>}
                  </p>
                  {location && (
                    <p className="mt-1.5 flex items-center gap-1.5 text-[12px] font-semibold text-[#6B6578]">
                      <HandDrawnIcon name="pin" className="h-4 w-4" />
                      <span className="truncate">{location}</span>
                    </p>
                  )}
                </div>
              </Link>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
