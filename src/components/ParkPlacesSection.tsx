import {
  DESKTOP_SQUARE_GRID_CLASS,
  DESKTOP_SQUARE_IMAGE_SIZES,
  MobileListingSquareCard,
} from "@/components/MobileListingSquareCard";
import { resolveOrganizationSquareMedia } from "@/lib/activity-card-media";
import {
  formatDaysOpenSummary,
  formatOrganizationAgeRange,
  type OrganizationProfile,
} from "@/lib/organization-profiles";
import { normalizePrimaryCategory } from "@/lib/taxonomy";

type Props = {
  parkName: string;
  places: OrganizationProfile[];
};

export default function ParkPlacesSection({ parkName, places }: Props) {
  if (places.length === 0) return null;

  const subtitle =
    parkName.toLowerCase() === "central park"
      ? "Playgrounds and Swedish Cottage"
      : parkName.toLowerCase() === "riverside park"
        ? "Playgrounds, Pier I, and Ellington in the Park"
        : "Playgrounds";

  return (
    <section>
      <div className="mb-3 flex flex-wrap items-end justify-between gap-2">
        <h2 className="font-heading text-[1.25rem] font-extrabold tracking-tight text-[#292336] sm:text-[1.35rem]">
          <span className="sketch-underline">Places to visit</span>
        </h2>
        <span className="text-xs font-semibold text-[#6B6578]">
          {places.length} spot{places.length === 1 ? "" : "s"} in {parkName}
        </span>
      </div>
      <p className="mb-4 text-sm text-[#6B6578]">
        {subtitle} in {parkName}
      </p>

      <ul className="grid grid-cols-2 gap-3 md:hidden">
        {places.map((place) => {
          const media = resolveOrganizationSquareMedia(place);
          const category =
            normalizePrimaryCategory(place.categories[0]) ??
            place.categories[0] ??
            place.venueType ??
            null;
          const ageLabel = formatOrganizationAgeRange(
            place.minimumAge,
            place.maximumAge
          );
          const daysSummary = formatDaysOpenSummary(place.daysOpen);
          const meta =
            [
              ageLabel !== "All ages" ? ageLabel : null,
              place.crossStreets?.trim() || daysSummary || place.venueType || null,
            ]
              .filter(Boolean)
              .join(" · ") || ageLabel;
          return (
            <li key={place.slug}>
              <MobileListingSquareCard
                title={place.name}
                href={`/organizations/${place.slug}`}
                category={category}
                imageSrc={media.src}
                imageFit={media.fit}
                imageAlt={media.alt}
                textFallback={media.textFallback}
                secondaryMeta={meta}
                variant="grid"
              />
            </li>
          );
        })}
      </ul>

      <ul
        className={`${DESKTOP_SQUARE_GRID_CLASS} gap-4`}
        aria-label={`Places in ${parkName}`}
      >
        {places.map((place) => {
          const media = resolveOrganizationSquareMedia(place);
          const category =
            normalizePrimaryCategory(place.categories[0]) ??
            place.categories[0] ??
            place.venueType ??
            null;
          const ageLabel = formatOrganizationAgeRange(
            place.minimumAge,
            place.maximumAge
          );
          const daysSummary = formatDaysOpenSummary(place.daysOpen);
          const meta =
            [
              ageLabel !== "All ages" ? ageLabel : null,
              place.crossStreets?.trim() || daysSummary || place.venueType || null,
            ]
              .filter(Boolean)
              .join(" · ") || ageLabel;
          return (
            <li key={place.slug}>
              <MobileListingSquareCard
                title={place.name}
                href={`/organizations/${place.slug}`}
                category={category}
                imageSrc={media.src}
                imageFit={media.fit}
                imageAlt={media.alt}
                textFallback={media.textFallback}
                secondaryMeta={meta}
                variant="rail"
                sizes={DESKTOP_SQUARE_IMAGE_SIZES}
              />
            </li>
          );
        })}
      </ul>
    </section>
  );
}
