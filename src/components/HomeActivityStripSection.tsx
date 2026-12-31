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
import {
  activityOrgName,
  activitySquareMeta,
  displayPrimaryCategory,
  resolveActivitySquareMedia,
} from "@/lib/activity-card-media";
import { activityDetailHref } from "@/lib/activity-detail";
import type { RailSeeAllVariant } from "@/lib/rail-see-all";
import type { EnrichedActivity } from "@/types";

type Props = {
  title: string;
  seeAllHref: string;
  seeAllLabel?: string;
  seeAllVariant: RailSeeAllVariant;
  activities: EnrichedActivity[];
  emptyLabel: string;
  headingId: string;
  /** Max cards shown on desktop before See all. */
  previewCount?: number;
  /** Max cards shown in the mobile rail (defaults to previewCount). */
  mobilePreviewCount?: number;
  /** Photo cards (mockup) vs compact logo cards. Homepage rails use square cards either way. */
  variant?: "default" | "photo";
};

export default function HomeActivityStripSection({
  title,
  seeAllHref,
  seeAllLabel = "See all",
  seeAllVariant,
  activities,
  emptyLabel,
  headingId,
  previewCount = 10,
  mobilePreviewCount = previewCount,
}: Props) {
  if (activities.length === 0) return null;

  const railCount = Math.max(previewCount, mobilePreviewCount);
  const visible = activities.slice(0, railCount);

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
            className="text-inherit transition-colors hover:text-[#292336] hover:underline hover:decoration-[#FFD333] hover:decoration-2"
          >
            <span className="sketch-underline">{title}</span>
          </Link>
        </h2>
        <Link
          href={seeAllHref}
          className="inline-flex shrink-0 items-center gap-1.5 text-[13px] font-bold text-[#292336] transition-colors hover:text-[#292336] hover:underline hover:decoration-[#FFD333] hover:decoration-2"
        >
          <span>{seeAllLabel}</span>
          <HandDrawnIcon name="arrow-right" className="h-3.5 w-3.5 shrink-0" />
        </Link>
      </div>

      {visible.length === 0 ? (
        <p className="sketch-card-dashed mt-5 bg-[#FAF7F2] px-4 py-6 text-sm text-[#5A5466]">
          {emptyLabel}
        </p>
      ) : (
        <ListingRail
          frameClassName={HOME_SQUARE_RAIL_FRAME_CLASS}
          scrollerClassName={HOME_SQUARE_RAIL_SCROLL_CLASS}
          ariaLabel={title}
        >
            {visible.map((activity) => {
              const org = activityOrgName(activity);
              const media = resolveActivitySquareMedia(activity, org);
              const category = displayPrimaryCategory(
                activity["Primary Category"]
              );
              return (
                <li
                  key={activity["Activity ID"]}
                  className={HOME_SQUARE_RAIL_CARD_CLASS}
                >
                  <MobileListingSquareCard
                    title={activity["Activity Name"]}
                    href={activityDetailHref(activity)}
                    orgName={org}
                    category={category}
                    imageSrc={media.src}
                    imageFit={media.fit}
                    imageAlt={media.alt}
                    textFallback={media.textFallback}
                    secondaryMeta={activitySquareMeta(activity, "schedule")}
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
                count={activities.length}
                squareOnDesktop
              />
            </li>
        </ListingRail>
      )}
    </section>
  );
}
