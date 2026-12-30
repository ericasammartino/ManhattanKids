import { resolveOrganizationSquareMedia } from "@/lib/activity-card-media";
import { getOrganizationProfileForActivity } from "@/lib/organization-profiles";
import { isSummerCampActivity } from "@/lib/summer-camps";
import type { EnrichedActivity } from "@/types";
import type { OrganizationProfile } from "@/lib/organization-profiles";

export interface SummerCampOrganization {
  key: string;
  name: string;
  href: string;
  campCount: number;
  imageSrc: string | null;
  imageFit: "cover" | "contain";
  imageAlt: string;
  profile: OrganizationProfile | null;
}

function orgKeyForActivity(activity: EnrichedActivity): {
  key: string;
  name: string;
  profile: OrganizationProfile | null;
} {
  const profile = getOrganizationProfileForActivity(activity) ?? null;
  if (profile) {
    return { key: profile.slug, name: profile.name, profile };
  }
  const name =
    activity.organization?.["Organization Name"]?.trim() ||
    activity["Default Location Name"]?.trim() ||
    "Summer camp";
  const id = activity["Organization ID"]?.trim() || name;
  return {
    key: id.toLowerCase().replace(/[^a-z0-9]+/g, "-"),
    name,
    profile: null,
  };
}

/** Organizations that currently list at least one summer camp. */
export function listSummerCampOrganizations(
  activities: readonly EnrichedActivity[]
): SummerCampOrganization[] {
  const groups = new Map<
    string,
    {
      name: string;
      profile: OrganizationProfile | null;
      camps: EnrichedActivity[];
    }
  >();

  for (const activity of activities) {
    if (!isSummerCampActivity(activity)) continue;
    const org = orgKeyForActivity(activity);
    const existing = groups.get(org.key);
    if (existing) {
      existing.camps.push(activity);
    } else {
      groups.set(org.key, {
        name: org.name,
        profile: org.profile,
        camps: [activity],
      });
    }
  }

  return [...groups.entries()]
    .map(([key, group]) => {
      const media = group.profile
        ? resolveOrganizationSquareMedia(group.profile)
        : {
            src: null,
            fit: "contain" as const,
            alt: group.name,
            textFallback: group.name,
          };
      const href = group.profile
        ? `/organizations/${group.profile.slug}?program=summer-camp`
        : `/summer-camps/org/${key}`;
      return {
        key,
        name: group.name,
        href,
        campCount: group.camps.length,
        imageSrc: media.src,
        imageFit: media.fit,
        imageAlt: media.alt,
        profile: group.profile,
      };
    })
    .sort((a, b) =>
      a.name.localeCompare(b.name, "en", { sensitivity: "base", numeric: true })
    );
}

export function summerCampsForOrganizationKey(
  activities: readonly EnrichedActivity[],
  key: string
): { name: string; camps: EnrichedActivity[] } | null {
  const normalized = key.trim().toLowerCase();
  const camps = activities.filter((activity) => {
    if (!isSummerCampActivity(activity)) return false;
    return orgKeyForActivity(activity).key === normalized;
  });
  if (camps.length === 0) return null;
  return { name: orgKeyForActivity(camps[0]!).name, camps };
}
