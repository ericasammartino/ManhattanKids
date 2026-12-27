import Link from "next/link";
import { ChevronRight } from "lucide-react";
import {
  buildWeeklyHoursRows,
  formatOrganizationAgeRange,
  getOrganizationAddressParts,
  type OrganizationAddressParts,
  type OrganizationLinkedActivities,
  type OrganizationProfile,
} from "@/lib/organization-profiles";
import { FEEDBACK_FORM_URL } from "@/lib/constants";
import { REVIEWS_ENABLED } from "@/lib/feature-flags";
import { VENUE_TYPE_OPTIONS } from "@/lib/filter-options";
import {
  formatSignUpWording,
  normalizeRegistrationLabel,
} from "@/lib/registration";
import { formatPriceWithFrequency } from "@/lib/session-display";
import {
  getCategoryPillStyle,
  normalizePrimaryCategory,
  splitSubcategories,
} from "@/lib/taxonomy";
import { safeImageUrl } from "@/lib/url";
import ActivityCategoryArt from "@/components/ActivityCategoryArt";
import BackNavLink from "@/components/BackNavLink";
import HandDrawnIcon, {
  venueTypeIconName,
  type HandDrawnIconName,
} from "@/components/HandDrawnIcon";
import OrganizationActivitiesSection from "@/components/OrganizationActivitiesSection";
import OrganizationHeroCarousel, {
  type HeroCarouselImage,
} from "@/components/OrganizationHeroCarousel";
import OrganizationReviews from "@/components/OrganizationReviews";
import OrgLogoMark from "@/components/OrgLogoMark";
import ParkPlacesSection from "@/components/ParkPlacesSection";

const MUTED_ADDRESS_CLASS = "font-medium text-[#6B6578]";

function OrganizationAddressText({
  parts,
  zipCode,
}: {
  parts: OrganizationAddressParts;
  zipCode?: string | null;
}) {
  const { street, cross, neighborhood } = parts;
  if (!street && !cross && !neighborhood) return null;

  return (
    <span>
      {street && <span className="font-semibold text-[#292336]">{street}</span>}
      {cross && (
        <span className={MUTED_ADDRESS_CLASS}>
          {street ? " " : ""}@ {cross}
        </span>
      )}
      {neighborhood && (
        <>
          {(street || cross) && (
            <span className={MUTED_ADDRESS_CLASS} aria-hidden>
              {" "}
              ·{" "}
            </span>
          )}
          <span className={MUTED_ADDRESS_CLASS}>{neighborhood}</span>
        </>
      )}
      {zipCode?.trim() && (
        <span className="font-semibold text-[#292336]"> {zipCode.trim()}</span>
      )}
    </span>
  );
}

function placesDiscoveryHref(params: Record<string, string>): string {
  const search = new URLSearchParams({ looking: "places", ...params });
  return `/?${search.toString()}`;
}

function heroMetaTypeHref(profile: OrganizationProfile): string | null {
  const venue = profile.venueType?.trim();
  if (venue) {
    const matched = VENUE_TYPE_OPTIONS.find(
      (option) => option.toLowerCase() === venue.toLowerCase()
    );
    return placesDiscoveryHref({ venue: matched ?? venue });
  }

  const category = profile.categories[0]?.trim();
  if (category) {
    return placesDiscoveryHref({ category });
  }

  if (profile.organizationType?.trim()) {
    return "/organizations";
  }

  return null;
}

interface Props {
  profile: OrganizationProfile;
  linkedActivities: OrganizationLinkedActivities;
  parkPlaces?: OrganizationProfile[];
  otherOrganizations: OrganizationProfile[];
}

function InstagramIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      className={className}
      aria-hidden
    >
      <rect x="3" y="3" width="18" height="18" rx="5" />
      <circle cx="12" cy="12" r="4" />
      <circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none" />
    </svg>
  );
}

function FacebookIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden>
      <path d="M14 9h3V6h-3c-1.7 0-3 1.3-3 3v2H9v3h2v7h3v-7h2.2l.8-3H14V9z" />
    </svg>
  );
}

function amenityIconWash(label: string, kind: "feature" | "amenity"): string {
  const lower = label.toLowerCase();
  if (lower.includes("toddler") || lower.includes("play")) return "#F6DEDC";
  if (
    lower.includes("stroller") ||
    lower.includes("wheelchair") ||
    lower.includes("accessible") ||
    lower.includes("elevator")
  ) {
    return "#DCEDEB";
  }
  if (lower.includes("family") || lower.includes("kids") || lower.includes("hands-on")) {
    return "#EBDFE6";
  }
  if (kind === "feature") return "#FFEEAE";
  return "#E6EDD4";
}

function buildMapsEmbedUrl(profile: OrganizationProfile): string | null {
  const parts = [
    profile.address,
    profile.neighborhood,
    profile.borough || "Manhattan",
    "NY",
    profile.zipCode,
  ].filter(Boolean);
  if (parts.length === 0) return null;
  return `https://maps.google.com/maps?q=${encodeURIComponent(parts.join(", "))}&z=15&output=embed`;
}

function formatWebsiteHost(website: string): string {
  try {
    return new URL(website).hostname.replace(/^www\./, "");
  } catch {
    return website.replace(/^https?:\/\//, "").replace(/\/$/, "");
  }
}

function formatLastVerified(iso: string | null): string | null {
  if (!iso) return null;
  const parsed = new Date(`${iso}T12:00:00Z`);
  if (Number.isNaN(parsed.getTime())) return null;
  return `Last checked ${parsed.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  })}`;
}

function collectHeroImages(
  profile: OrganizationProfile,
  linkedActivities: OrganizationLinkedActivities
): HeroCarouselImage[] {
  const images: HeroCarouselImage[] = [];
  const seen = new Set<string>();

  function push(src: string | null | undefined, alt: string) {
    const safe = safeImageUrl(src);
    if (!safe || seen.has(safe)) return;
    seen.add(safe);
    images.push({ src: safe, alt });
  }

  push(profile.featuredImage, profile.featuredImageAlt ?? profile.name);

  for (const activity of [
    ...linkedActivities.programs,
    ...linkedActivities.afterschool,
  ]) {
    push(activity["Image URL"], activity["Activity Name"] ?? profile.name);
  }

  return images;
}

/**
 * Collect all applicable primary categories from the organization's profile
 * AND every linked activity, deduplicating legacy "Arts & Creativity" when
 * specific modern equivalents ("Arts & Crafts" or "Performing Arts") are present.
 */
function collectOrganizationPrimaryCategories(
  profile: OrganizationProfile,
  linkedActivities: OrganizationLinkedActivities
): string[] {
  const ordered: string[] = [];
  const seen = new Set<string>();

  const pushCategory = (raw: string | null | undefined) => {
    for (const token of splitSubcategories(raw)) {
      const normalized = normalizePrimaryCategory(token);
      if (normalized && !seen.has(normalized)) {
        seen.add(normalized);
        ordered.push(normalized);
      }
    }
  };

  for (const cat of profile.categories) {
    pushCategory(cat);
  }

  const extraFromActivities: string[] = [];
  const allLinked = [
    ...linkedActivities.programs,
    ...linkedActivities.afterschool,
  ];
  for (const activity of allLinked) {
    for (const token of splitSubcategories(activity["Primary Category"])) {
      const normalized = normalizePrimaryCategory(token);
      if (normalized && !seen.has(normalized)) {
        seen.add(normalized);
        extraFromActivities.push(normalized);
      }
    }
  }
  extraFromActivities.sort((a, b) => a.localeCompare(b));

  const merged = [...ordered, ...extraFromActivities];
  const hasSpecificArts =
    merged.includes("Arts & Crafts") || merged.includes("Performing Arts");

  return hasSpecificArts
    ? merged.filter((cat) => cat !== "Arts & Creativity")
    : merged;
}

function SectionHeading({
  title,
  icon,
  wash,
  trailing,
}: {
  title: string;
  icon: HandDrawnIconName;
  wash: string;
  trailing?: string | null;
}) {
  return (
    <div
      className="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-2xl px-4 py-2.5"
      style={{ backgroundColor: wash }}
    >
      <div className="flex items-center gap-2">
        <HandDrawnIcon name={icon} className="h-5 w-5" />
        <h2 className="text-lg font-extrabold text-[#292336]">{title}</h2>
      </div>
      {trailing && (
        <span className="text-xs font-bold text-[#5A5466]">{trailing}</span>
      )}
    </div>
  );
}

interface GlanceFact {
  id: string;
  label: string;
  value: string;
  hint: string | null;
  wash: string;
  icon: HandDrawnIconName;
}

function capitalizeFirst(text: string): string {
  if (!text) return text;
  return text.charAt(0).toUpperCase() + text.slice(1);
}

function formatGlanceAgeMain(min: number | null, max: number | null): string {
  const raw = formatOrganizationAgeRange(min, max);
  return raw.replace(/^Ages?\s+/i, "");
}

function inferAgesSmallLine(
  profile: OrganizationProfile,
  allLinked: OrganizationLinkedActivities["programs"]
): string | null {
  const venueLower = (profile.venueType ?? "").toLowerCase();
  if (venueLower.includes("indoor play")) {
    return "Grown-up stays";
  }

  for (const act of allLinked) {
    const dropOff = act["Drop-Off Allowed"]?.trim();
    if (dropOff && /^(yes|y|true|allowed|drop-?off)/i.test(dropOff)) {
      return "Drop-off";
    }
    const adult = act["Adult Required"]?.trim();
    if (adult && !/^(no|n|false|not required)$/i.test(adult)) {
      return "Grown-up stays";
    }
  }

  const blob = [
    profile.description,
    profile.notes,
    ...allLinked.map((act) => act["Notes"]),
  ]
    .filter(Boolean)
    .join(" ")
    .toLowerCase();
  if (
    /\b(?:adult required|caregiver required|grown-up stays|parent-child|caregiver\s*&\s*me)\b/.test(
      blob
    )
  ) {
    return "Grown-up stays";
  }

  return null;
}

function humanizePerUnit(text: string): string {
  return text
    .replace(/^from\s+/i, "From ")
    .replace(
      /\/(class|term|session|lesson|month|week|hour|visit|child|adult|day)\b/gi,
      (_match, unit: string) => ` per ${unit.toLowerCase()}`
    );
}

function formatCostFact(
  profile: OrganizationProfile,
  allLinked: OrganizationLinkedActivities["programs"]
): { value: string; hint: string | null; isClassPricing: boolean } | null {
  const admission = profile.admission?.trim() || null;
  const admissionNotes = profile.admissionNotes?.trim() || null;
  const costStructure = profile.costStructure?.trim() || null;

  if (admission) {
    const isClassPricing =
      /class|semester|tuition|session|lesson|program|month|paid/i.test(
        `${admission} ${costStructure ?? ""}`
      );

    if (/^free(?:\s+general\s+access)?$/i.test(admission)) {
      return {
        value: "Free",
        hint:
          admissionNotes && admissionNotes.length <= 48
            ? admissionNotes
            : "No admission fee",
        isClassPricing: false,
      };
    }

    // Parse child + adult admission pairs cleanly (e.g. "$35 child ages 1–8; $10 adult",
    // "Standard adult $37, child 3–12 $22", "Adults $24; ages 5–13 $6",
    // "$10 children; $15 adults; under 2 free")
    const childPriceMatch =
      admission.match(/(\$[\d,]+(?:\.\d{2})?)\s*(?:per\s+)?child(?:ren)?\b/i) ??
      admission.match(/\bchild(?:ren)?\b[^;,$]{0,20}(\$[\d,]+(?:\.\d{2})?)/i) ??
      admission.match(/\bages?\s*\d+\s*[–-]\s*\d+\s*(\$[\d,]+(?:\.\d{2})?)/i);
    const adultPriceMatch =
      admission.match(/(\$[\d,]+(?:\.\d{2})?)\s*(?:per\s+)?adults?\b/i) ??
      admission.match(/\badults?\b[^;,$]{0,20}(\$[\d,]+(?:\.\d{2})?)/i);

    if (childPriceMatch && adultPriceMatch) {
      const underFreeMatch = admission.match(/\bunder\s+\d+\s+free\b/i);
      const extra = underFreeMatch?.[0]
        ? ` · ${underFreeMatch[0].toLowerCase()}`
        : "";
      return {
        value: `${childPriceMatch[1]} per child`,
        hint: `${adultPriceMatch[1]} per adult${extra}`,
        isClassPricing: false,
      };
    }

    // Split semicolon-separated admission into main + small line
    const semiParts = admission
      .split(/\s*;\s*/)
      .map((part) => part.trim())
      .filter(Boolean);
    if (semiParts.length >= 2 && semiParts[0].length <= 44) {
      const rest = semiParts.slice(1).join(" · ");
      return {
        value: humanizePerUnit(semiParts[0]),
        hint:
          rest.length <= 54
            ? humanizePerUnit(rest)
            : `${humanizePerUnit(rest).slice(0, 51).trimEnd()}…`,
        isClassPricing,
      };
    }

    const formatted = humanizePerUnit(admission);
    if (formatted.length <= 44) {
      let hint: string | null = null;
      if (admissionNotes && admissionNotes.length <= 48) {
        hint = admissionNotes;
      } else if (
        costStructure &&
        costStructure.toLowerCase() !== admission.toLowerCase() &&
        costStructure.toLowerCase() !== "visit" &&
        costStructure.toLowerCase() !== "paid"
      ) {
        hint = costStructure;
      }
      return { value: formatted, hint, isClassPricing };
    }

    return {
      value: costStructure ?? `${formatted.slice(0, 41).trimEnd()}…`,
      hint:
        formatted.length > 56
          ? `${formatted.slice(0, 53).trimEnd()}…`
          : formatted,
      isClassPricing,
    };
  }

  if (allLinked.length > 0) {
    const allSessions = allLinked.flatMap((act) => act.sessions ?? []);
    const sessionPrice =
      allSessions.length > 0 ? formatPriceWithFrequency(allSessions) : null;
    if (sessionPrice && sessionPrice !== "Pricing varies") {
      return {
        value: humanizePerUnit(sessionPrice),
        hint:
          admissionNotes && admissionNotes.length <= 48 ? admissionNotes : null,
        isClassPricing: true,
      };
    }
    const prices = allLinked
      .map((act) => act["Price Minimum"])
      .filter((v): v is number => typeof v === "number" && Number.isFinite(v));
    if (prices.length > 0) {
      const min = Math.min(...prices);
      return {
        value: min === 0 ? "Free options" : `From $${min}`,
        hint:
          admissionNotes && admissionNotes.length <= 48 ? admissionNotes : null,
        isClassPricing: min > 0,
      };
    }
  }

  if (costStructure) {
    const isFree = costStructure.toLowerCase() === "free";
    return {
      value: isFree ? "Free" : costStructure,
      hint: isFree ? "No admission fee" : null,
      isClassPricing: !isFree && costStructure.toLowerCase() !== "visit",
    };
  }

  return null;
}

const FORMAT_NATURAL_PLURAL: Record<string, string> = {
  "open play": "open play",
  workshop: "workshops",
  workshops: "workshops",
  "birthday party": "birthday parties",
  "birthday parties": "birthday parties",
  "weekly class": "weekly classes",
  "weekly classes": "weekly classes",
  "drop-in class": "drop-in classes",
  "drop in class": "drop-in classes",
  "afterschool program": "afterschool programs",
  afterschool: "afterschool programs",
  "summer camp": "summer camps",
  "school break camp": "school break camps",
  "holiday camp": "holiday camps",
  camp: "camps",
  event: "events",
  events: "events",
  exhibit: "exhibits",
  performance: "performances",
  "private lesson": "private lessons",
  "private lessons": "private lessons",
  "team / league": "teams & leagues",
  "movie screening": "movie screenings",
  "ongoing attraction": "ongoing attractions",
  "preschool program": "preschool programs",
  "facility rental": "facility rentals",
  tour: "tours",
};

function naturalizeFormatLabel(raw: string): string {
  const key = raw.trim().toLowerCase();
  return FORMAT_NATURAL_PLURAL[key] ?? key;
}

function collectOrganizationFormats(
  profile: OrganizationProfile,
  linkedActivities: OrganizationLinkedActivities
): string[] {
  const seen = new Set<string>();
  const formats: string[] = [];

  const pushFormat = (raw: string | null | undefined) => {
    if (!raw) return;
    for (const part of raw.split(",")) {
      const trimmed = part.trim();
      if (!trimmed) continue;
      const key = trimmed.toLowerCase();
      if (seen.has(key)) continue;
      seen.add(key);
      formats.push(trimmed);
    }
  };

  for (const type of profile.activityTypes) {
    pushFormat(type);
  }
  for (const activity of [
    ...linkedActivities.programs,
    ...linkedActivities.afterschool,
  ]) {
    pushFormat(activity["Activity Type"]);
  }

  let filtered = formats;
  const hasSpecificCamp = filtered.some((f) =>
    /summer camp|school break camp|holiday camp/i.test(f)
  );
  if (hasSpecificCamp) {
    filtered = filtered.filter((f) => f.toLowerCase() !== "camp");
  }
  // Drop generic "Ongoing Attraction" when paired with a more specific play/event format
  if (filtered.length > 1) {
    filtered = filtered.filter((f) => f.toLowerCase() !== "ongoing attraction");
  }
  return filtered;
}

function formatWhatsHereFact(
  formats: string[]
): { value: string; hint: string | null } {
  const items = formats.map(naturalizeFormatLabel);
  // Keep birthday parties at the end when multiple formats exist so it reads "Birthday parties too"
  const bdayIdx = items.indexOf("birthday parties");
  if (bdayIdx >= 0 && items.length >= 2 && bdayIdx !== items.length - 1) {
    items.splice(bdayIdx, 1);
    items.push("birthday parties");
  }

  if (items.length === 1) {
    return { value: capitalizeFirst(items[0]), hint: null };
  }
  if (items.length === 2) {
    if (items[1] === "birthday parties") {
      return {
        value: capitalizeFirst(items[0]),
        hint: "Birthday parties too",
      };
    }
    return {
      value: `${capitalizeFirst(items[0])} and ${items[1]}`,
      hint: null,
    };
  }
  if (items.length === 3) {
    return {
      value: `${capitalizeFirst(items[0])} and ${items[1]}`,
      hint: `${capitalizeFirst(items[2])} too`,
    };
  }
  const rest = items.slice(2);
  const twoRest = `${capitalizeFirst(rest[0])} and ${rest[1]} too`;
  if (rest.length === 2 && twoRest.length <= 36) {
    return {
      value: `${capitalizeFirst(items[0])} and ${items[1]}`,
      hint: twoRest,
    };
  }
  return {
    value: `${capitalizeFirst(items[0])} and ${items[1]}`,
    hint: `${capitalizeFirst(rest[0])}, ${rest[1]}, and more`,
  };
}

function buildAtAGlanceFacts(
  profile: OrganizationProfile,
  linkedActivities: OrganizationLinkedActivities
): GlanceFact[] {
  const facts: GlanceFact[] = [];
  const allLinked = [
    ...linkedActivities.programs,
    ...linkedActivities.afterschool,
  ];
  const orgContextText = [
    profile.description,
    profile.notes,
    profile.hoursNotes,
    profile.admissionNotes,
  ]
    .filter(Boolean)
    .join(" ");

  // 1. Ages
  let minAge = profile.minimumAge;
  let maxAge = profile.maximumAge;
  if (minAge === null && maxAge === null && allLinked.length > 0) {
    for (const act of allLinked) {
      const aMin = act["Age Minimum"];
      const aMax = act["Age Maximum"];
      if (typeof aMin === "number" && Number.isFinite(aMin)) {
        minAge = minAge === null ? aMin : Math.min(minAge, aMin);
      }
      if (typeof aMax === "number" && Number.isFinite(aMax)) {
        maxAge = maxAge === null ? aMax : Math.max(maxAge, aMax);
      }
    }
  }
  const hasExplicitAge = minAge !== null || maxAge !== null;
  const venueLower = (profile.venueType ?? "").toLowerCase();
  const isAllAgesVenue =
    venueLower.includes("playground") ||
    venueLower.includes("park") ||
    venueLower.includes("museum") ||
    venueLower.includes("library") ||
    venueLower.includes("garden") ||
    venueLower.includes("bookstore") ||
    venueLower.includes("toy");
  const agesHint = inferAgesSmallLine(profile, allLinked);

  if (hasExplicitAge) {
    facts.push({
      id: "ages",
      label: "Ages",
      value: formatGlanceAgeMain(minAge, maxAge),
      hint: agesHint,
      wash: "#EBDFE6",
      icon: "person",
    });
  } else if (isAllAgesVenue) {
    facts.push({
      id: "ages",
      label: "Ages",
      value: "All ages",
      hint: agesHint,
      wash: "#EBDFE6",
      icon: "person",
    });
  }

  // 2. Cost
  const costFact = formatCostFact(profile, allLinked);
  if (costFact) {
    facts.push({
      id: "price",
      label: "Cost",
      value: costFact.value,
      hint: costFact.hint,
      wash: "#FFEEAE",
      icon: costFact.isClassPricing ? "cash" : "ticket",
    });
  }

  // 3. Sign-up
  let regWording = formatSignUpWording(
    profile.reservationRequired,
    orgContextText
  );
  if (!regWording && allLinked.length > 0) {
    const regLabels = new Set(
      allLinked
        .map((act) =>
          normalizeRegistrationLabel(act["Registration Requirement"])
        )
        .filter((label): label is NonNullable<typeof label> => Boolean(label))
    );
    if (regLabels.size === 1) {
      regWording = formatSignUpWording([...regLabels][0], orgContextText);
    } else if (regLabels.size > 1) {
      regWording = { main: "Varies by program", small: null };
    }
  }
  if (regWording) {
    facts.push({
      id: "registration",
      label: "Sign-up",
      value: regWording.main,
      hint: regWording.small,
      wash: "#E6EDD4",
      icon: "arrow-right",
    });
  }

  // 4. What's here
  const formats = collectOrganizationFormats(profile, linkedActivities);
  if (formats.length > 0) {
    const formatted = formatWhatsHereFact(formats);
    facts.push({
      id: "format",
      label: "What\u2019s here",
      value: formatted.value,
      hint: formatted.hint,
      wash: "#DCEDEB",
      icon: "star",
    });
  } else if (profile.venueType?.trim()) {
    facts.push({
      id: "format",
      label: "What\u2019s here",
      value: profile.venueType.trim(),
      hint: null,
      wash: "#DCEDEB",
      icon: venueTypeIconName(profile.setting, profile.venueType),
    });
  }

  return facts.slice(0, 4);
}

export default function OrganizationProfileView({
  profile,
  linkedActivities,
  parkPlaces = [],
  otherOrganizations,
}: Props) {
  const mapsEmbedUrl = buildMapsEmbedUrl(profile);
  const addressParts = getOrganizationAddressParts(profile);
  const hasAddressLine = Boolean(
    addressParts.street || addressParts.cross || addressParts.neighborhood
  );
  const neighborhoodHref = profile.neighborhood
    ? placesDiscoveryHref({ neighborhood: profile.neighborhood })
    : null;
  const typeHref = heroMetaTypeHref(profile);
  const weeklyHoursRows = buildWeeklyHoursRows(profile);
  const hasWeeklyHours =
    Boolean(profile.hoursOfOperation?.trim()) || profile.daysOpen.length > 0;
  const heroImages = collectHeroImages(profile, linkedActivities);
  const reservationCtaUrl = profile.hoursUrl ?? profile.website;
  const showReservationCta =
    Boolean(reservationCtaUrl) &&
    Boolean(
      profile.reservationRequired &&
        /required|recommend|reserv/i.test(profile.reservationRequired)
    );
  const breadcrumbCategory =
    profile.venueType || profile.categories[0] || profile.organizationType;

  const displayCategories = collectOrganizationPrimaryCategories(
    profile,
    linkedActivities
  );
  const primaryCategory = displayCategories[0] ?? profile.categories[0] ?? "";
  const primaryPillStyle = getCategoryPillStyle(primaryCategory);

  const atAGlanceFacts = buildAtAGlanceFacts(profile, linkedActivities);

  const hasAmenities = profile.amenities.length > 0;
  const hasKidFeatures = profile.kidFriendlyFeatures.length > 0;
  const hoursNotes = profile.hoursNotes?.trim() || null;
  const admissionNotes = profile.admissionNotes?.trim() || null;

  const hasGoodToKnow = Boolean(
    hasAmenities || hasKidFeatures || hoursNotes || admissionNotes
  );

  const lastCheckedLabel = formatLastVerified(profile.lastVerified);
  const primaryActionUrl = showReservationCta
    ? reservationCtaUrl
    : profile.website;
  const primaryActionLabel = showReservationCta
    ? "Make a reservation"
    : "Visit website";

  const hasContactDetails = Boolean(
    profile.phone ||
      profile.contactEmail ||
      profile.website ||
      profile.instagramUrl ||
      profile.facebookUrl
  );

  const showLocationCard = Boolean(
    hasAddressLine || mapsEmbedUrl || primaryActionUrl || hasWeeklyHours
  );

  return (
    <div className="mx-auto max-w-6xl px-4 py-7 sm:px-5 md:px-6 md:py-9">
      {/* Top bar: back link + subtle breadcrumbs */}
      <div className="mb-6 flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
        <BackNavLink
          href="/organizations"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-[#6B6578] hover:text-[#292336]"
        >
          <HandDrawnIcon name="arrow-left" className="h-4 w-4" />
          <span>Back to places</span>
        </BackNavLink>

        <nav
          aria-label="Breadcrumb"
          className="flex flex-wrap items-center gap-1.5 text-xs font-medium text-[#6B6578] sm:text-sm"
        >
          {profile.neighborhood &&
            (neighborhoodHref ? (
              <Link
                href={neighborhoodHref}
                className="inline-flex items-center gap-1 transition-colors hover:text-[#292336]"
              >
                <HandDrawnIcon name="pin" className="h-4 w-4" />
                {profile.neighborhood}
              </Link>
            ) : (
              <span className="inline-flex items-center gap-1">
                <HandDrawnIcon name="pin" className="h-4 w-4" />
                {profile.neighborhood}
              </span>
            ))}
          {profile.neighborhood && breadcrumbCategory && (
            <ChevronRight className="h-3.5 w-3.5 text-[#C9C0B2]" aria-hidden />
          )}
          {breadcrumbCategory &&
            (typeHref ? (
              <Link
                href={typeHref}
                className="transition-colors hover:text-[#292336]"
              >
                {breadcrumbCategory}
              </Link>
            ) : (
              <span>{breadcrumbCategory}</span>
            ))}
        </nav>
      </div>

      {/* Open Hero */}
      <header className="grid items-start gap-6 md:grid-cols-[minmax(0,1fr)_280px] lg:grid-cols-[minmax(0,1fr)_340px]">
        <div>
          {displayCategories.length > 0 && (
            <div className="flex flex-wrap items-center gap-2">
              {displayCategories.map((cat) => {
                const style = getCategoryPillStyle(cat);
                return (
                  <span
                    key={cat}
                    className="inline-flex rounded-full px-3 py-1 text-xs font-bold"
                    style={{
                      backgroundColor: style.background,
                      color: style.color,
                    }}
                  >
                    {cat}
                  </span>
                );
              })}
            </div>
          )}

          <div className="mt-3 flex items-center gap-3.5">
            {profile.logoUrl && (
              <span className="sketch-logo-box inline-flex h-12 max-w-[116px] shrink-0 items-center justify-center bg-white px-2.5 py-1.5 sm:h-14 sm:max-w-[144px]">
                <OrgLogoMark
                  src={profile.logoUrl}
                  alt={profile.logoAlt ?? `${profile.name} logo`}
                  isLogo
                  className="max-h-full w-auto max-w-full object-contain"
                />
              </span>
            )}
            <h1 className="min-w-0 flex-1 text-[1.7rem] font-extrabold leading-tight tracking-tight text-[#292336] sm:text-[2.35rem]">
              {profile.name}
            </h1>
          </div>

          {hasAddressLine && (
            <p className="mt-2.5 text-sm text-[#6B6578]">
              <OrganizationAddressText parts={addressParts} />
            </p>
          )}

          {profile.description && (
            <p className="mt-4 max-w-xl text-[15px] leading-relaxed text-[#4C4658]">
              {profile.description}
            </p>
          )}

          {profile.website && (
            <div className="mt-5 flex flex-wrap items-center gap-3">
              <a
                href={profile.website}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-1.5 rounded-full bg-[#292336] px-5 py-2.5 text-sm font-bold text-white transition-colors hover:bg-[#3A324B]"
              >
                <span>Visit website</span>
                <HandDrawnIcon
                  name="external-link"
                  className="h-4 w-4"
                  inverted
                />
              </a>
            </div>
          )}
        </div>

        <div className="w-full">
          {heroImages.length > 0 ? (
            <OrganizationHeroCarousel
              images={heroImages}
              setting={profile.setting}
              venueType={profile.venueType}
            />
          ) : (
            <div
              className="relative mx-auto h-56 w-full overflow-hidden rounded-[32px] md:h-56 md:max-w-[340px] lg:h-60"
              style={{ backgroundColor: primaryPillStyle.background }}
            >
              <ActivityCategoryArt
                category={primaryCategory}
                className="h-full w-full"
              />
            </div>
          )}
        </div>
      </header>

      {/* At a glance strip (compact horizontal icon + text cards) */}
      {atAGlanceFacts.length > 0 && (
        <section className="mt-8">
          <SectionHeading
            title="At a glance"
            icon="clipboard"
            wash="#E6EDD4"
          />
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {atAGlanceFacts.map((fact) => (
              <div
                key={fact.id}
                className="sketch-card-storybook flex items-center gap-3 bg-white px-3.5 py-3"
              >
                <span
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl"
                  style={{ backgroundColor: fact.wash }}
                >
                  <HandDrawnIcon name={fact.icon} className="h-5 w-5" />
                </span>
                <div className="min-w-0 flex-1">
                  <div className="text-[11px] font-bold uppercase tracking-wide text-[#6B6578]">
                    {fact.label}
                  </div>
                  <div className="text-[14px] font-bold leading-snug text-[#292336]">
                    {fact.value}
                  </div>
                  {fact.hint && (
                    <div className="mt-0.5 text-[11.5px] leading-snug text-[#6B6578]">
                      {fact.hint}
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Main + sticky sidebar */}
      <div className="mt-10 grid items-start gap-10 lg:grid-cols-[minmax(0,1fr)_310px]">
        <div className="space-y-10">
          {parkPlaces.length > 0 ? (
            <ParkPlacesSection parkName={profile.name} places={parkPlaces} />
          ) : (
            <OrganizationActivitiesSection
              organizationName={profile.name}
              afterschool={linkedActivities.afterschool}
              programs={linkedActivities.programs}
            />
          )}

          {/* Good to know: Amenities & accessibility, Kid-friendly features, Hours notes, Admission notes */}
          {hasGoodToKnow && (
            <section>
              <SectionHeading
                title="Good to know"
                icon="wand"
                wash="#FFEEAE"
              />

              <div className="space-y-3.5">
                {hasAmenities && (
                  <article className="sketch-card bg-white p-4">
                    <h3 className="text-sm font-extrabold text-[#292336]">
                      Amenities &amp; accessibility
                    </h3>
                    <ul className="mt-3 flex flex-wrap gap-2">
                      {profile.amenities.map((label) => (
                        <li
                          key={label}
                          className="sketch-pill inline-flex items-center gap-2 bg-[#FAF7F2]/60 py-1.5 pl-1.5 pr-3 text-xs font-semibold text-[#292336]"
                        >
                          <span
                            className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full"
                            style={{
                              backgroundColor: amenityIconWash(label, "amenity"),
                            }}
                          >
                            <HandDrawnIcon name="check" className="h-3.5 w-3.5" />
                          </span>
                          <span>{label}</span>
                        </li>
                      ))}
                    </ul>
                  </article>
                )}

                {hasKidFeatures && (
                  <article className="sketch-card bg-white p-4">
                    <h3 className="text-sm font-extrabold text-[#292336]">
                      Kid-friendly features
                    </h3>
                    <ul className="mt-3 flex flex-wrap gap-2">
                      {profile.kidFriendlyFeatures.map((label) => (
                        <li
                          key={label}
                          className="sketch-pill inline-flex items-center gap-2 bg-[#FAF7F2]/60 py-1.5 pl-1.5 pr-3 text-xs font-semibold text-[#292336]"
                        >
                          <span
                            className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full"
                            style={{
                              backgroundColor: amenityIconWash(label, "feature"),
                            }}
                          >
                            <HandDrawnIcon name="smiley" className="h-3.5 w-3.5" />
                          </span>
                          <span>{label}</span>
                        </li>
                      ))}
                    </ul>
                  </article>
                )}

                {(hoursNotes || admissionNotes) && (
                  <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                    {hoursNotes && (
                      <article className="sketch-card bg-white px-4 py-3.5">
                        <h3 className="text-sm font-extrabold text-[#292336]">
                          Hours notes
                        </h3>
                        <p className="mt-1 text-sm leading-relaxed text-[#4C4658]">
                          {hoursNotes}
                        </p>
                      </article>
                    )}

                    {admissionNotes && (
                      <article className="sketch-card bg-white px-4 py-3.5">
                        <h3 className="text-sm font-extrabold text-[#292336]">
                          Admission &amp; pricing notes
                        </h3>
                        <p className="mt-1 text-sm leading-relaxed text-[#4C4658]">
                          {admissionNotes}
                        </p>
                      </article>
                    )}
                  </div>
                )}
              </div>
            </section>
          )}

          {REVIEWS_ENABLED && (
            <OrganizationReviews
              organizationSlug={profile.slug}
              organizationName={profile.name}
            />
          )}
        </div>

        {/* Sticky Sidebar: Location (with 7-day Hours) + Contact */}
        <aside className="space-y-4 lg:sticky lg:top-24">
          {showLocationCard && (
            <div className="sketch-card-storybook overflow-hidden bg-white">
              <div
                className="flex items-center gap-2 px-4 py-2.5"
                style={{ backgroundColor: "#DCEDEB" }}
              >
                <HandDrawnIcon name="pin" className="h-5 w-5" />
                <h2 className="text-lg font-extrabold text-[#292336]">
                  Location
                </h2>
              </div>

              {mapsEmbedUrl && (
                <div className="h-44 w-full bg-[#EFE9DF]">
                  <iframe
                    title={`${profile.name} map`}
                    src={mapsEmbedUrl}
                    className="h-full w-full border-0"
                    loading="lazy"
                    referrerPolicy="no-referrer-when-downgrade"
                  />
                </div>
              )}

              <div className="space-y-3.5 p-4">
                {hasAddressLine && (
                  <div>
                    {addressParts.street && (
                      <div className="text-sm font-bold text-[#292336]">
                        {addressParts.street}
                        {profile.zipCode?.trim()
                          ? `, ${profile.zipCode.trim()}`
                          : ""}
                      </div>
                    )}
                    {(addressParts.cross || addressParts.neighborhood) && (
                      <div className="text-sm text-[#6B6578]">
                        {[
                          addressParts.cross ? `@ ${addressParts.cross}` : null,
                          addressParts.neighborhood,
                        ]
                          .filter(Boolean)
                          .join(" · ")}
                      </div>
                    )}
                  </div>
                )}

                {hasWeeklyHours && (
                  <div className={hasAddressLine ? "sketch-border-t pt-3.5" : ""}>
                    <div className="mb-2 flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wide text-[#6B6578]">
                      <HandDrawnIcon name="clock" className="h-3.5 w-3.5" />
                      <span>Hours</span>
                    </div>
                    <dl className="space-y-1.5 text-[13px]">
                      {weeklyHoursRows.map((row) => (
                        <div
                          key={row.day}
                          className="flex items-baseline justify-between gap-3"
                        >
                          <dt
                            className={`shrink-0 font-semibold ${
                              row.isClosed ? "text-[#8A8494]" : "text-[#292336]"
                            }`}
                          >
                            {row.day}
                          </dt>
                          <dd
                            className={`text-right ${
                              row.isClosed
                                ? "font-medium text-[#8A8494]"
                                : "text-[#4C4658]"
                            }`}
                          >
                            {row.label}
                          </dd>
                        </div>
                      ))}
                    </dl>
                  </div>
                )}

                {primaryActionUrl && (
                  <a
                    href={primaryActionUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex w-full items-center justify-center gap-1.5 rounded-full bg-[#292336] px-4 py-2.5 text-sm font-bold text-white transition-colors hover:bg-[#3A324B]"
                  >
                    <span>{primaryActionLabel}</span>
                    <HandDrawnIcon
                      name="external-link"
                      className="h-4 w-4"
                      inverted
                    />
                  </a>
                )}
              </div>
            </div>
          )}

          {hasContactDetails && (
            <div className="sketch-card-storybook overflow-hidden bg-white">
              <div
                className="flex items-center gap-2 px-4 py-2.5"
                style={{ backgroundColor: "#F6DEDC" }}
              >
                <HandDrawnIcon name="phone" className="h-5 w-5" />
                <h2 className="text-lg font-extrabold text-[#292336]">
                  Contact
                </h2>
              </div>

              <div className="p-4">
                <ul className="space-y-2.5">
                  {profile.phone && (
                    <li>
                      <a
                        href={`tel:${profile.phone.replace(/[^\d+]/g, "")}`}
                        className="inline-flex items-center gap-2.5 text-sm font-semibold text-[#292336] transition-colors hover:underline"
                      >
                        <HandDrawnIcon name="phone" className="h-[18px] w-[18px]" />
                        <span>{profile.phone}</span>
                      </a>
                    </li>
                  )}
                  {profile.contactEmail && (
                    <li>
                      <a
                        href={`mailto:${profile.contactEmail}`}
                        className="inline-flex items-center gap-2.5 text-sm font-semibold text-[#292336] transition-colors hover:underline"
                      >
                        <HandDrawnIcon name="mail" className="h-[18px] w-[18px]" />
                        <span className="break-all">{profile.contactEmail}</span>
                      </a>
                    </li>
                  )}
                  {profile.website && (
                    <li>
                      <a
                        href={profile.website}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-2.5 text-sm font-semibold text-[#292336] transition-colors hover:underline"
                      >
                        <HandDrawnIcon name="link" className="h-[18px] w-[18px]" />
                        <span>{formatWebsiteHost(profile.website)}</span>
                      </a>
                    </li>
                  )}
                </ul>

                {(profile.instagramUrl || profile.facebookUrl) && (
                  <div className="mt-4 flex items-center gap-2 sketch-border-t pt-3">
                    {profile.instagramUrl && (
                      <a
                        href={profile.instagramUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label="Instagram"
                        className="sketch-pill inline-flex h-9 w-9 items-center justify-center text-[#292336] transition hover:bg-[#FAF7F2]"
                      >
                        <InstagramIcon className="h-4 w-4" />
                      </a>
                    )}
                    {profile.facebookUrl && (
                      <a
                        href={profile.facebookUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label="Facebook"
                        className="sketch-pill inline-flex h-9 w-9 items-center justify-center text-[#292336] transition hover:bg-[#FAF7F2]"
                      >
                        <FacebookIcon className="h-4 w-4" />
                      </a>
                    )}
                  </div>
                )}
              </div>
            </div>
          )}

          <div className="px-1 text-xs text-[#6B6578]">
            {lastCheckedLabel && <p>{lastCheckedLabel}.</p>}
            <a
              href={FEEDBACK_FORM_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="font-semibold text-[#292336] hover:underline"
            >
              Report a change
            </a>
          </div>
        </aside>
      </div>

      {/* Explore other organizations */}
      {otherOrganizations.length > 0 && (
        <section className="mt-12">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-[#E6EDD4] px-4 py-2.5">
            <div className="flex items-center gap-2">
              <HandDrawnIcon name="arch" className="h-5 w-5" />
              <h2 className="text-lg font-extrabold text-[#292336]">
                More{" "}
                {profile.neighborhood
                  ? `${profile.neighborhood} places`
                  : "places"}
              </h2>
            </div>
            <Link
              href="/organizations"
              className="inline-flex items-center gap-1 text-xs font-bold text-[#292336] hover:underline"
            >
              <span>View all</span>
              <HandDrawnIcon name="arrow-right" className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
            {(profile.neighborhood
              ? [
                  ...otherOrganizations.filter(
                    (org) => org.neighborhood === profile.neighborhood
                  ),
                  ...otherOrganizations.filter(
                    (org) => org.neighborhood !== profile.neighborhood
                  ),
                ]
              : otherOrganizations
            )
              .slice(0, 4)
              .map((org) => (
                <Link
                  key={org.slug}
                  href={`/organizations/${org.slug}`}
                  className="sketch-card sketch-card-hover group flex flex-col justify-between bg-white p-4 transition"
                >
                  <div>
                    <div className="sketch-logo-box flex h-12 w-full items-center justify-start bg-[#FAF7F2] px-3 py-2">
                      {org.logoUrl ? (
                        <OrgLogoMark
                          src={org.logoUrl}
                          alt={org.logoAlt ?? `${org.name} logo`}
                          isLogo
                          className="max-h-full w-auto max-w-[140px] object-contain"
                        />
                      ) : (
                        <HandDrawnIcon
                          name={venueTypeIconName(org.setting, org.venueType)}
                          className="h-5 w-5 opacity-70"
                        />
                      )}
                    </div>
                    <h3 className="mt-3 font-heading text-sm font-extrabold leading-snug text-[#292336] group-hover:underline">
                      {org.name}
                    </h3>
                    <p className="mt-1 text-xs font-medium text-[#6B6578]">
                      {[org.venueType, org.crossStreets]
                        .filter(Boolean)
                        .join(" · ")}
                    </p>
                  </div>

                  <span className="mt-3 inline-flex items-center gap-1 text-xs font-bold text-[#292336] group-hover:underline">
                    <span>View place</span>
                    <HandDrawnIcon name="arrow-right" className="h-3.5 w-3.5" />
                  </span>
                </Link>
              ))}
          </div>
        </section>
      )}
    </div>
  );
}
