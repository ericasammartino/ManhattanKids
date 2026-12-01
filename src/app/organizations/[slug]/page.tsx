import type { Metadata } from "next";
import { notFound } from "next/navigation";
import OrganizationProfileView from "@/components/OrganizationProfileView";
import {
  getLinkedActivitiesForOrganization,
  getOrganizationProfileBySlug,
  getOrganizationProfiles,
  getOrganizationSlugs,
} from "@/lib/organization-profiles";

type Props = {
  params: Promise<{ slug: string }>;
};

export async function generateStaticParams() {
  return getOrganizationSlugs().map((slug) => ({ slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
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

export default async function OrganizationDetailPage({ params }: Props) {
  const { slug } = await params;
  const profile = getOrganizationProfileBySlug(slug);

  if (!profile) {
    notFound();
  }

  const linkedActivities = getLinkedActivitiesForOrganization(profile);
  const otherOrganizations = getOrganizationProfiles().filter(
    (org) => org.slug !== profile.slug
  );

  return (
    <OrganizationProfileView
      profile={profile}
      linkedActivities={linkedActivities}
      otherOrganizations={otherOrganizations}
    />
  );
}
