import { logoForOrganization } from "@/data/org-logos";
import { resolveActivityImage } from "@/lib/data";
import { getOrganizationProfileForActivity } from "@/lib/organization-profiles";
import { normalizePrimaryCategory, splitSubcategories } from "@/lib/taxonomy";
import { safeImageUrl } from "@/lib/url";
import type { EnrichedActivity } from "@/types";

export interface SquareCardMedia {
  src: string | null;
  fit: "cover" | "contain";
  alt: string;
  textFallback: string | null;
}

export function displayPrimaryCategory(
  raw: string | null | undefined
): string | null {
  const tokens = splitSubcategories(raw)
    .map((token) => normalizePrimaryCategory(token))
    .filter((token): token is string => Boolean(token));
  if (tokens.length > 0) return tokens[0];
  return normalizePrimaryCategory(raw);
}

/** Resolve organization photo or logo for a compact square activity card. */
export function resolveActivitySquareMedia(
  activity: EnrichedActivity,
  orgName: string | null
): SquareCardMedia {
  const profile = getOrganizationProfileForActivity(activity);
  const featured = safeImageUrl(profile?.featuredImage);
  if (featured) {
    return {
      src: featured,
      fit: "cover",
      alt: profile?.featuredImageAlt || orgName || "Organization image",
      textFallback: orgName,
    };
  }

  const resolved = resolveActivityImage(activity);
  if (resolved.src && !resolved.isLogo) {
    return {
      src: resolved.src,
      fit: "cover",
      alt: activity["Activity Name"] || orgName || "Activity image",
      textFallback: orgName,
    };
  }

  const logo =
    resolved.src ||
    safeImageUrl(profile?.logoUrl) ||
    safeImageUrl(activity.organization?.["Logo URL"]) ||
    safeImageUrl(logoForOrganization(orgName));
  return {
    src: logo,
    fit: "contain",
    alt: orgName ? `${orgName} logo` : "Organization logo",
    textFallback: resolved.textFallback || orgName,
  };
}
