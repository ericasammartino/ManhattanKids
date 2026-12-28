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
  mobilePreviewCount?: number;
};

export default function HomePlacesStripSection({
  title = "Explore places to visit on the UWS",
  seeAllHref = "/organizations",
  seeAllLabel = "See all",
  places,
  headingId = "home-places-heading",
  previewCount = 3,
  mobilePreviewCount = previewCount,
}: Props) {
  if (places.length === 0) return null;

  const maxCount = Math.max(previewCount, mobilePreviewCount);
  const visible = places.slice(0, maxCount);

  return (
    <section
      className="mx-auto max-w-6xl px-4 md:px-6"
      aria-labelledby={headingId}
    >
      <div className="flex items-end justify-between gap-3">
        <h2
          id={headingId}
          className="sketch-underline font-heading text-[1.35rem] font-extrabold leading-tight tracking-tight text-[#292336] sm:text-[1.85rem]"
        >
          {title}
        </h2>
        <Link
          href={seeAllHref}
          className="inline-flex shrink-0 items-center gap-1.5 text-[13px] font-bold text-[#292336] transition-colors hover:text-[#B85B2D]"
        >
          <span>{seeAllLabel}</span>
          <HandDrawnIcon name="arrow-right" className="h-3.5 w-3.5 shrink-0" />
        </Link>
      </div>

      <ul
        className="mt-4 grid grid-cols-2 gap-2.5 md:mt-5 md:gap-5 lg:grid-cols-3"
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
          const mobileMeta = ageLabel || location || daysSummary;

          return (
            <li
              key={org.slug}
              className={`animate-fade-up ${
                index >= previewCount ? "lg:hidden" : ""
              }`}
              style={{
                animationDelay: `${40 + Math.min(index, 8) * 30}ms`,
              }}
            >
              <Link
                href={href}
                className="sketch-card sketch-card-hover flex aspect-square h-full flex-col overflow-hidden bg-white transition hover:shadow-[0_4px_14px_rgba(120,104,84,0.06)] md:aspect-auto"
              >
                <div className="relative min-h-0 flex-1 overflow-hidden bg-[#F3ECE0] md:flex-none md:aspect-[16/10]">
                  {org.featuredImage ? (
                    <SafeFillImage
                      src={org.featuredImage}
                      alt={org.featuredImageAlt || org.name}
                      className="object-cover"
                      sizes="(max-width: 767px) 48vw, (max-width: 1024px) 50vw, 33vw"
                    />
                  ) : (
                    <div className="flex h-full items-center justify-center px-3 pb-2 pt-7 md:px-6 md:py-5">
                      <OrgLogoMark
                        src={org.logoUrl}
                        alt={org.logoAlt || `${org.name} logo`}
                        textFallback={org.name}
                        isLogo={Boolean(org.logoUrl)}
                        className="max-h-full max-w-full object-contain"
                        textClassName="text-[12px] md:text-[15px]"
                      />
                    </div>
                  )}
                  {category && (
                    <span
                      className="absolute left-2 top-2 z-[2] inline-flex max-w-[calc(100%-1rem)] truncate rounded-full px-2 py-0.5 text-[10px] font-semibold leading-tight shadow-[0_1px_4px_rgba(41,35,54,0.1)] md:hidden"
                      style={{
                        backgroundColor: categoryPillStyle.background,
                        color: categoryPillStyle.color,
                      }}
                    >
                      {category}
                    </span>
                  )}
                </div>
                <div className="flex shrink-0 flex-col bg-white px-2.5 pb-2.5 pt-2 md:flex-1 md:px-5 md:pb-5 md:pt-4">
                  {category && (
                    <span
                      className="hidden md:mb-2 md:inline-flex md:w-fit md:max-w-full md:truncate md:rounded-full md:px-2.5 md:py-1 md:text-[11px] md:font-semibold md:leading-none"
                      style={{
                        backgroundColor: categoryPillStyle.background,
                        color: categoryPillStyle.color,
                      }}
                    >
                      {category}
                    </span>
                  )}
                  <h3 className="line-clamp-2 text-[13px] font-extrabold leading-[1.2] text-[#292336] md:text-[16px] md:leading-snug">
                    {org.name}
                  </h3>
                  {mobileMeta && (
                    <p className="mt-0.5 truncate text-[11px] font-semibold leading-[1.25] text-[#6B6578] md:hidden">
                      {mobileMeta}
                    </p>
                  )}
                  <p className="hidden md:mt-2.5 md:flex md:flex-wrap md:items-center md:gap-x-2 md:gap-y-1 md:text-[12.5px] md:font-semibold md:text-[#6B6578]">
                    {ageLabel && <span>{ageLabel}</span>}
                    {ageLabel && daysSummary && <span aria-hidden>|</span>}
                    {daysSummary && <span>{daysSummary}</span>}
                  </p>
                  {location && (
                    <p className="hidden md:mt-1.5 md:flex md:items-center md:gap-1.5 md:text-[12.5px] md:font-semibold md:text-[#6B6578]">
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
