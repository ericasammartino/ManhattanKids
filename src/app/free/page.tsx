import type { Metadata } from "next";
import DayGroupedListings from "@/components/DayGroupedListings";
import {
  DESKTOP_SQUARE_GRID_CLASS,
  DESKTOP_SQUARE_IMAGE_SIZES,
  MOBILE_RAIL_CARD_CLASS,
  MOBILE_RAIL_IMAGE_SIZES,
  MobileListingSquareCard,
  MobileSquareCardRail,
} from "@/components/MobileListingSquareCard";
import PageBackLink from "@/components/PageBackLink";
import { resolveOrganizationSquareMedia } from "@/lib/activity-card-media";
import { calendarDayKey, shuffleForDay } from "@/lib/daily-shuffle";
import { isListedAsFree } from "@/lib/data";
import { toListingCards } from "@/lib/listing-card";
import {
  formatOrganizationAgeRange,
  getOrganizationProfiles,
} from "@/lib/organization-profiles";
import { isDailyListingRegistration } from "@/lib/registration";
import { normalizePrimaryCategory } from "@/lib/taxonomy";
import { getNextOccurrenceListings } from "@/lib/upcoming-events";

export const revalidate = 3600;

export const metadata: Metadata = {
  title: "Free things to do on the Upper West Side | Little City Life",
  description:
    "Storytimes, singalongs, playgrounds, and more on the Upper West Side. No wallet required.",
};

function orgIsFree(admission: string | null, costStructure: string | null) {
  if ((costStructure ?? "").toLowerCase() === "free") return true;
  const admissionText = (admission ?? "").trim().toLowerCase();
  if (!admissionText) return false;
  if (/\$\s*\d/.test(admissionText)) return false;
  if (/select free|preview|under\s+\d/.test(admissionText)) return false;
  return /\bfree\b/.test(admissionText);
}

export default function FreePage() {
  const events = getNextOccurrenceListings(
    (activity) =>
      isListedAsFree(activity) &&
      isDailyListingRegistration(activity["Registration Requirement"])
  );
  const freePlaces = shuffleForDay(
    getOrganizationProfiles().filter((org) => {
      const status = (org.status ?? "").toString().trim().toLowerCase();
      if (status && status !== "active") return false;
      return orgIsFree(org.admission, org.costStructure);
    }),
    `${calendarDayKey()}:free-places`
  );

  return (
    <div className="mx-auto max-w-6xl px-5 pb-12 pt-5 md:px-6 md:pt-7">
      <PageBackLink />
      <header className="mt-4">
        <h1 className="font-heading text-3xl font-extrabold tracking-tight text-[#292336] sm:text-4xl">
          Free things to do
        </h1>
        <p className="mt-2 max-w-2xl text-[15px] leading-relaxed text-[#5A5466]">
          Storytimes, singalongs, playgrounds, and more on the Upper West Side.
          No wallet required.
        </p>
      </header>
      <DayGroupedListings
        events={toListingCards(events)}
        emptyLabel="No matching free activities with upcoming times are listed yet."
        greyPast={false}
      />
      {freePlaces.length > 0 && (
        <section className="mt-8 md:mt-10" aria-labelledby="free-places-heading">
          <div className="md:hidden">
            <MobileSquareCardRail
              title="Free places"
              headingId="free-places-mobile-heading"
              count={freePlaces.length}
              ariaLabel="Free places"
            >
              {freePlaces.map((org) => {
                const media = resolveOrganizationSquareMedia(org);
                const category =
                  normalizePrimaryCategory(org.categories[0]) ??
                  org.categories[0] ??
                  org.venueType ??
                  null;
                const ageRange = formatOrganizationAgeRange(
                  org.minimumAge,
                  org.maximumAge
                );
                const meta =
                  [
                    "Free",
                    org.crossStreets?.trim() ||
                      (ageRange !== "All ages" ? ageRange : null) ||
                      org.venueType ||
                      null,
                  ]
                    .filter(Boolean)
                    .join(" · ");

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
                      secondaryMeta={meta}
                      variant="rail"
                      sizes={MOBILE_RAIL_IMAGE_SIZES}
                    />
                  </li>
                );
              })}
            </MobileSquareCardRail>
          </div>

          <h2
            id="free-places-heading"
            className="hidden font-heading text-lg font-extrabold tracking-tight text-[#292336] md:block"
          >
            Free places
          </h2>
          <ul
            className={`mt-3 ${DESKTOP_SQUARE_GRID_CLASS}`}
            aria-label="Free places"
          >
            {freePlaces.map((org) => {
              const media = resolveOrganizationSquareMedia(org);
              const category =
                normalizePrimaryCategory(org.categories[0]) ??
                org.categories[0] ??
                org.venueType ??
                null;
              const ageRange = formatOrganizationAgeRange(
                org.minimumAge,
                org.maximumAge
              );
              const meta =
                [
                  "Free",
                  org.crossStreets?.trim() ||
                    (ageRange !== "All ages" ? ageRange : null) ||
                    org.venueType ||
                    null,
                ]
                  .filter(Boolean)
                  .join(" · ");
              return (
                <li key={org.slug}>
                  <MobileListingSquareCard
                    title={org.name}
                    href={`/organizations/${org.slug}`}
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
      )}
    </div>
  );
}
