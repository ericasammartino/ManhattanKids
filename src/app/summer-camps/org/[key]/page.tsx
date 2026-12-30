import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import PageBackLink from "@/components/PageBackLink";
import { MobileListingSquareCard } from "@/components/MobileListingSquareCard";
import {
  activityOrgName,
  activitySquareMeta,
  displayPrimaryCategory,
  resolveActivitySquareMedia,
} from "@/lib/activity-card-media";
import { getEnrichedActivities } from "@/lib/data";
import { sortActivitiesByDateTimeAge } from "@/lib/listing-sort";
import { getOrganizationProfileBySlug } from "@/lib/organization-profiles";
import { summerCampsForOrganizationKey } from "@/lib/summer-camp-orgs";

const DESKTOP_SQUARE_GRID_CLASS =
  "hidden gap-4 md:grid md:grid-cols-3 lg:grid-cols-4";
const DESKTOP_SQUARE_IMAGE_SIZES =
  "(max-width: 767px) 50vw, (max-width: 1023px) 33vw, 25vw";

type Props = {
  params: Promise<{ key: string }>;
};

export const revalidate = 3600;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { key } = await params;
  const group = summerCampsForOrganizationKey(getEnrichedActivities(), key);
  return {
    title: group
      ? `${group.name} summer camps | Little City Life`
      : "Summer camps | Little City Life",
  };
}

export default async function SummerCampOrganizationPage({ params }: Props) {
  const { key } = await params;
  const profile = getOrganizationProfileBySlug(key);
  if (profile) {
    redirect(`/organizations/${profile.slug}?program=summer-camp`);
  }

  const group = summerCampsForOrganizationKey(getEnrichedActivities(), key);
  if (!group) notFound();
  const camps = sortActivitiesByDateTimeAge(group.camps);

  return (
    <div className="mx-auto max-w-6xl px-5 pb-12 pt-5 md:px-6 md:pt-7">
      <PageBackLink />
      <header className="mt-4">
        <h1 className="font-heading text-3xl font-extrabold tracking-tight text-[#292336] sm:text-4xl">
          {group.name}
        </h1>
        <p className="mt-2 max-w-2xl text-[15px] leading-relaxed text-[#5A5466]">
          {camps.length} {camps.length === 1 ? "summer camp" : "summer camps"}
        </p>
      </header>

      <ul
        className="mt-6 grid grid-cols-2 gap-3 md:hidden"
        aria-label={`${group.name} summer camps`}
      >
        {camps.map((activity) => {
          const org = activityOrgName(activity);
          const category = displayPrimaryCategory(activity["Primary Category"]);
          const media = resolveActivitySquareMedia(activity, org);
          return (
            <li key={activity["Activity ID"]}>
              <MobileListingSquareCard
                title={activity["Activity Name"]}
                href={`/activities/${activity["Activity ID"]}`}
                orgName={org}
                category={category}
                imageSrc={media.src}
                imageFit={media.fit}
                imageAlt={media.alt}
                textFallback={media.textFallback}
                secondaryMeta={activitySquareMeta(activity, "price")}
                variant="rail"
                sizes="(max-width: 768px) 46vw, 240px"
              />
            </li>
          );
        })}
      </ul>
      <ul
        className={`mt-6 ${DESKTOP_SQUARE_GRID_CLASS}`}
        aria-label={`${group.name} summer camps`}
      >
        {camps.map((activity) => {
          const org = activityOrgName(activity);
          const category = displayPrimaryCategory(activity["Primary Category"]);
          const media = resolveActivitySquareMedia(activity, org);
          return (
            <li key={activity["Activity ID"]}>
              <MobileListingSquareCard
                title={activity["Activity Name"]}
                href={`/activities/${activity["Activity ID"]}`}
                orgName={org}
                category={category}
                imageSrc={media.src}
                imageFit={media.fit}
                imageAlt={media.alt}
                textFallback={media.textFallback}
                secondaryMeta={activitySquareMeta(activity, "price")}
                variant="rail"
                sizes={DESKTOP_SQUARE_IMAGE_SIZES}
              />
            </li>
          );
        })}
      </ul>
    </div>
  );
}
