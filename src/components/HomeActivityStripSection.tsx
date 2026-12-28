import Link from "next/link";
import HandDrawnIcon from "@/components/HandDrawnIcon";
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
import type { EnrichedActivity } from "@/types";

type Props = {
  title: string;
  seeAllHref: string;
  seeAllLabel?: string;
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
          <span className="sketch-underline">{title}</span>
        </h2>
        <Link
          href={seeAllHref}
          className="inline-flex shrink-0 items-center gap-1.5 text-[13px] font-bold text-[#292336] transition-colors hover:text-[#B85B2D]"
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
        <div className={HOME_SQUARE_RAIL_FRAME_CLASS}>
          <ul
            className={HOME_SQUARE_RAIL_SCROLL_CLASS}
            aria-label={title}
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
                    href={`/activities/${activity["Activity ID"]}`}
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
                label={seeAllLabel}
                squareOnDesktop
              />
            </li>
          </ul>
          {visible.length > 0 && (
            <div
              className="pointer-events-none absolute inset-y-0 right-0 w-7 bg-gradient-to-l from-[#FDFBF7]/90 via-[#FDFBF7]/35 to-transparent md:w-10"
              aria-hidden
            />
          )}
        </div>
      )}
    </section>
  );
}
