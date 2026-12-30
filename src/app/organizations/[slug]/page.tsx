import type { Metadata } from "next";
import { notFound } from "next/navigation";
import OrganizationProfileView from "@/components/OrganizationProfileView";
import { ORGANIZATION_PAGES_ENABLED } from "@/lib/feature-flags";
import {
  getLinkedActivitiesForOrganization,
  getOrganizationProfileBySlug,
  getOrganizationProfiles,
  getOrganizationSlugs,
  getRelatedPlacesForPark,
} from "@/lib/organization-profiles";

type Props = {
  params: Promise<{ slug: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export const revalidate = 3600;

export async function generateStaticParams() {
  if (!ORGANIZATION_PAGES_ENABLED) {
    return [];
  }
  return getOrganizationSlugs().map((slug) => ({ slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  if (!ORGANIZATION_PAGES_ENABLED) {
    return {
      robots: {
        index: false,
        follow: false,
      },
    };
  }

  const { slug } = await params;
  const profile = getOrganizationProfileBySlug(slug);

  if (!profile) {
    return {
      title: "Organization Not Found | Little City Life",
    };
  }

  return {
    title: `${profile.name} | Little City Life`,
    description: profile.description,
  };
}

export default async function OrganizationDetailPage({
  params,
  searchParams,
}: Props) {
  if (!ORGANIZATION_PAGES_ENABLED) {
    notFound();
  }

  const { slug } = await params;
  const profile = getOrganizationProfileBySlug(slug);

  if (!profile) {
    notFound();
  }

  const query = await searchParams;
  const rawProgram = query.program;
  const initialProgram = Array.isArray(rawProgram)
    ? rawProgram[0] ?? null
    : rawProgram ?? null;

  const linkedActivities = getLinkedActivitiesForOrganization(profile);
  const parkPlaces = getRelatedPlacesForPark(profile);
  const otherOrganizations = getOrganizationProfiles().filter(
    (org) => org.slug !== profile.slug
  );

  return (
    <OrganizationProfileView
      profile={profile}
      linkedActivities={linkedActivities}
      parkPlaces={parkPlaces}
      otherOrganizations={otherOrganizations}
      initialProgram={initialProgram}
    />
  );
}
