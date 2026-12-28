import Link from "next/link";
import HandDrawnIcon from "@/components/HandDrawnIcon";
import {
  MOBILE_RAIL_CARD_CLASS,
  MOBILE_RAIL_IMAGE_SIZES,
  MOBILE_RAIL_SEE_ALL_CLASS,
  MobileListingSquareCard,
  MobileRailSeeAllCard,
} from "@/components/MobileListingSquareCard";
import OrgLogoMark from "@/components/OrgLogoMark";
import SafeFillImage from "@/components/SafeFillImage";
import { resolveOrganizationSquareMedia } from "@/lib/activity-card-media";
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

  const mobileVisible = places.slice(0, mobilePreviewCount);
  const desktopVisible = places.slice(0, previewCount);

  return (
    <section
      className="mx-auto max-w-6xl px-5 md:px-6"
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

      <div className="relative -mx-5 mt-4 overflow-hidden md:hidden">
        <ul
          className="no-scrollbar flex flex-nowrap items-stretch gap-3.5 overflow-x-auto px-5 pb-1.5 pt-0.5 scroll-px-5 snap-x snap-proximity"
          aria-label={title}
        >
          {mobileVisible.map((org) => {
            const media = resolveOrganizationSquareMedia(org);
            const category =
              normalizePrimaryCategory(org.categories[0]) ??
              org.categories[0] ??
              null;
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
            const mobileMeta =
              [
                ageLabel !== "All ages" ? ageLabel : null,
                location || daysSummary,
              ]
                .filter(Boolean)
                .join(" · ") || ageLabel;

            return (
              <li key={org.slug} className={MOBILE_RAIL_CARD_CLASS}>
                <MobileListingSquareCard
                  title={org.name}
                  href={`/organizations/${org.slug}`}
                  category={category}
                  imageSrc={media.src}
                  imageFit={media.fit}
                  imageAlt={media.alt}
                  textFallback={media.textFallback}
                  secondaryMeta={mobileMeta}
                  variant="rail"
                  sizes={MOBILE_RAIL_IMAGE_SIZES}
                />
              </li>
            );
          })}
          <li className={MOBILE_RAIL_SEE_ALL_CLASS}>
            <MobileRailSeeAllCard href={seeAllHref} label={seeAllLabel} />
          </li>
        </ul>
        {mobileVisible.length > 0 && (
          <div
            className="pointer-events-none absolute inset-y-0 right-0 w-7 bg-gradient-to-l from-[#FDFBF7]/90 via-[#FDFBF7]/35 to-transparent"
            aria-hidden
          />
        )}
      </div>

      <ul
        className="mt-5 hidden gap-5 md:grid md:grid-cols-2"
        aria-label={title}
      >
        {desktopVisible.map((org, index) => {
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
                className="sketch-card sketch-card-hover flex h-full flex-col overflow-hidden bg-white transition hover:shadow-[0_4px_14px_rgba(120,104,84,0.06)]"
              >
                <div className="relative aspect-[16/10] overflow-hidden bg-[#F3ECE0]">
                  {org.featuredImage ? (
                    <SafeFillImage
                      src={org.featuredImage}
                      alt={org.featuredImageAlt || org.name}
                      className="object-cover"
                      sizes="50vw"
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
                <div className="flex flex-1 flex-col bg-white px-5 pb-5 pt-4">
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
                  <h3 className="line-clamp-2 text-[17px] font-extrabold leading-snug text-[#292336]">
                    {org.name}
                  </h3>
                  <p className="mt-2.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-[13px] font-semibold text-[#6B6578]">
                    {ageLabel && <span>{ageLabel}</span>}
                    {ageLabel && daysSummary && <span aria-hidden>|</span>}
                    {daysSummary && <span>{daysSummary}</span>}
                  </p>
                  {location && (
                    <p className="mt-1.5 flex items-center gap-1.5 text-[13px] font-semibold text-[#6B6578]">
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
