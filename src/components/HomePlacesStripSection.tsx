import Link from "next/link";
import HandDrawnIcon from "@/components/HandDrawnIcon";
import ListingRail from "@/components/ListingRail";
import {
  HOME_SQUARE_RAIL_CARD_CLASS,
  HOME_SQUARE_RAIL_FRAME_CLASS,
  HOME_SQUARE_RAIL_IMAGE_SIZES,
  HOME_SQUARE_RAIL_SCROLL_CLASS,
  HOME_SQUARE_RAIL_SEE_ALL_CLASS,
  MobileListingSquareCard,
  MobileRailSeeAllCard,
} from "@/components/MobileListingSquareCard";
import { resolveOrganizationSquareMedia } from "@/lib/activity-card-media";
import {
  formatOrganizationAgeRange,
  locationHoursSummary,
  type OrganizationProfile,
} from "@/lib/organization-profiles";
import type { RailSeeAllVariant } from "@/lib/rail-see-all";
import { normalizePrimaryCategory } from "@/lib/taxonomy";

type Props = {
  title?: string;
  seeAllHref?: string;
  seeAllLabel?: string;
  seeAllVariant?: RailSeeAllVariant;
  places: OrganizationProfile[];
  headingId?: string;
  previewCount?: number;
  mobilePreviewCount?: number;
};

export default function HomePlacesStripSection({
  title = "Places to visit on the UWS",
  seeAllHref = "/organizations",
  seeAllLabel = "See all",
  seeAllVariant = "places",
  places,
  headingId = "home-places-heading",
  previewCount = 10,
  mobilePreviewCount = previewCount,
}: Props) {
  if (places.length === 0) return null;

  const railCount = Math.max(previewCount, mobilePreviewCount);
  const visible = places.slice(0, railCount);

  return (
    <section
      className="mx-auto max-w-6xl px-5 md:px-6"
      aria-labelledby={headingId}
    >
      <div className="flex items-end justify-between gap-3">
        <h2
          id={headingId}
          className="font-heading text-[1.35rem] font-extrabold leading-tight tracking-tight text-[#292336] sm:text-[1.85rem]"
        >
          <Link
            href={seeAllHref}
            className="text-inherit transition-colors hover:text-[#292336] hover:underline hover:decoration-[#4DA6B5] hover:decoration-2"
          >
            <span className="sketch-underline">{title}</span>
          </Link>
        </h2>
        <Link
          href={seeAllHref}
          className="inline-flex shrink-0 items-center gap-1.5 text-[13px] font-bold text-[#292336] transition-colors hover:text-[#292336] hover:underline hover:decoration-[#4DA6B5] hover:decoration-2"
        >
          <span>{seeAllLabel}</span>
          <HandDrawnIcon name="arrow-right" className="h-3.5 w-3.5 shrink-0" />
        </Link>
      </div>

      <ListingRail
        frameClassName={HOME_SQUARE_RAIL_FRAME_CLASS}
        scrollerClassName={HOME_SQUARE_RAIL_SCROLL_CLASS}
        ariaLabel={title}
      >
          {visible.map((org) => {
            const media = resolveOrganizationSquareMedia(org);
            const category =
              normalizePrimaryCategory(org.categories[0]) ??
              org.categories[0] ??
              null;
            const ageLabel = formatOrganizationAgeRange(
              org.minimumAge,
              org.maximumAge
            );
            const daysSummary = locationHoursSummary(org);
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
              <li key={org.slug} className={HOME_SQUARE_RAIL_CARD_CLASS}>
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
                  sizes={HOME_SQUARE_RAIL_IMAGE_SIZES}
                />
              </li>
            );
          })}
          <li className={HOME_SQUARE_RAIL_SEE_ALL_CLASS}>
            <MobileRailSeeAllCard
              href={seeAllHref}
              variant={seeAllVariant}
              count={places.length}
              squareOnDesktop
            />
          </li>
      </ListingRail>
    </section>
  );
}
