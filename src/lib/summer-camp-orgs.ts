import { getOrganizationProfileForActivity } from "@/lib/organization-profiles";
import { isSummerCampActivity } from "@/lib/summer-camps";
import type { EnrichedActivity } from "@/types";
import type { OrganizationProfile } from "@/lib/organization-profiles";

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
