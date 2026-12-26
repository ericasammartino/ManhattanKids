import Link from "next/link";
import {
  Accessibility,
  Armchair,
  ArrowLeft,
  ArrowRight,
  ArrowUpDown,
  ArrowUpRight,
  Baby,
  Building2,
  CalendarDays,
  CheckCircle2,
  ChevronRight,
  ClipboardList,
  Clock,
  Globe,
  Mail,
  MapPin,
  Phone,
  Sparkles,
  Ticket,
  UserRound,
  Utensils,
  Wifi,
} from "lucide-react";
import {
  buildGoogleMapsUrl,
  buildWeeklyHoursRows,
  formatDaysOpenSummary,
  formatOrganizationAgeRange,
  getOrganizationAddressParts,
  type OrganizationAddressParts,
  type OrganizationLinkedActivities,
  type OrganizationProfile,
  type WeeklyHoursRow,
} from "@/lib/organization-profiles";
import { FEEDBACK_FORM_URL } from "@/lib/constants";
import { REVIEWS_ENABLED } from "@/lib/feature-flags";
import { VENUE_TYPE_OPTIONS } from "@/lib/filter-options";
import { getCategoryPillStyle } from "@/lib/taxonomy";
import { safeImageUrl } from "@/lib/url";
import ActivityCategoryArt from "@/components/ActivityCategoryArt";
import BackNavLink from "@/components/BackNavLink";
import OrganizationActivitiesSection from "@/components/OrganizationActivitiesSection";
import OrganizationHeroCarousel, {
  type HeroCarouselImage,
} from "@/components/OrganizationHeroCarousel";
import OrganizationReviews from "@/components/OrganizationReviews";
import OrgLogoMark from "@/components/OrgLogoMark";
import ParkPlacesSection from "@/components/ParkPlacesSection";
import SharePageButton from "@/components/SharePageButton";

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
      {street && <span className="font-semibold text-[#1D2B4B]">{street}</span>}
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
        <span className="font-semibold text-[#1D2B4B]"> {zipCode.trim()}</span>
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

function AmenityIcon({ label }: { label: string }) {
  const lower = label.toLowerCase();
  if (lower.includes("wheelchair") || lower.includes("accessible")) {
    return <Accessibility className="h-4 w-4 shrink-0" aria-hidden />;
  }
  if (
    lower.includes("stroller") ||
    lower.includes("changing") ||
    lower.includes("toddler")
  ) {
    return <Baby className="h-4 w-4 shrink-0" aria-hidden />;
  }
  if (lower.includes("elevator")) {
    return <ArrowUpDown className="h-4 w-4 shrink-0" aria-hidden />;
  }
  if (lower.includes("food") || lower.includes("caf")) {
    return <Utensils className="h-4 w-4 shrink-0" aria-hidden />;
  }
  if (lower.includes("seating")) {
    return <Armchair className="h-4 w-4 shrink-0" aria-hidden />;
  }
  if (lower.includes("wi-fi") || lower.includes("wifi")) {
    return <Wifi className="h-4 w-4 shrink-0" aria-hidden />;
  }
  if (lower.includes("restroom")) {
    return <Building2 className="h-4 w-4 shrink-0" aria-hidden />;
  }
  return <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden />;
}

function amenityIconWash(label: string, kind: "feature" | "amenity"): string {
  const lower = label.toLowerCase();
  if (lower.includes("toddler") || lower.includes("play")) return "#FDE4EE";
  if (lower.includes("stroller") || lower.includes("wheelchair") || lower.includes("accessible")) {
    return "#E4F1FA";
  }
  if (lower.includes("family") || lower.includes("kids") || lower.includes("hands-on")) {
    return "#EFE6F8";
  }
  if (kind === "feature") return "#FFF4C2";
  return "#E7F0D8";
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

function SectionHeading({
  title,
  icon: Icon,
  wash,
  trailing,
}: {
  title: string;
  icon: typeof CalendarDays;
  wash: string;
  trailing?: string | null;
}) {
  return (
    <div
      className="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-2xl px-4 py-2.5"
      style={{ backgroundColor: wash }}
    >
      <div className="flex items-center gap-2">
        <Icon className="h-4 w-4 text-[#1D2B4B]" aria-hidden />
        <h2 className="text-lg font-extrabold text-[#1D2B4B]">{title}</h2>
      </div>
      {trailing && (
        <span className="text-xs font-bold text-[#5A5466]">{trailing}</span>
      )}
    </div>
  );
}

interface GlanceFact {
  id: string;
  value: string;
  hint: string | null;
  wash: string;
  icon: typeof CalendarDays;
}

function formatRegistrationFact(
  raw: string | null
): { value: string; hint: string | null } | null {
  const trimmed = raw?.trim();
  if (!trimmed) return null;
  const lower = trimmed.toLowerCase();
  if (lower === "no" || lower === "none" || lower === "walk-ins welcome" || lower === "drop-in") {
    return { value: "Just show up", hint: "No registration required" };
  }
  if (lower.includes("recommended") && lower.includes("walk-in")) {
    return { value: "Walk-ins welcome", hint: "Reservations recommended" };
  }
  if (lower.includes("advance") || lower === "required" || lower.includes("registration required")) {
    return { value: "Sign up ahead", hint: "Advance registration required" };
  }
  if (lower.includes("recommended")) {
    return { value: "Book ahead", hint: "Reservations recommended" };
  }
  if (lower.includes("varies")) {
    return { value: "Varies by program", hint: "Check individual listings" };
  }
  return { value: trimmed, hint: null };
}

function buildAtAGlanceFacts(
  profile: OrganizationProfile,
  linkedActivities: OrganizationLinkedActivities,
  parkPlaces: OrganizationProfile[],
  daysOpenSummary: string | null
): GlanceFact[] {
  const facts: GlanceFact[] = [];
  const allLinked = [
    ...linkedActivities.programs,
    ...linkedActivities.afterschool,
  ];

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

  if (hasExplicitAge) {
    facts.push({
      id: "ages",
      value: formatOrganizationAgeRange(minAge, maxAge),
      hint: null,
      wash: "#EFE6F8",
      icon: UserRound,
    });
  } else if (isAllAgesVenue) {
    facts.push({
      id: "ages",
      value: "All ages",
      hint: null,
      wash: "#EFE6F8",
      icon: UserRound,
    });
  }

  // 2. Admission / Cost
  const admission = profile.admission?.trim() || null;
  const costStructure = profile.costStructure?.trim() || null;
  if (admission || costStructure) {
    const conciseAdmission =
      admission && admission.length <= 40 ? admission : null;
    const value = conciseAdmission ?? costStructure ?? admission!;
    let hint: string | null = null;
    if (
      conciseAdmission &&
      costStructure &&
      costStructure.toLowerCase() !== conciseAdmission.toLowerCase()
    ) {
      hint =
        costStructure.toLowerCase() === "visit"
          ? "Per visit admission"
          : costStructure;
    } else if (!conciseAdmission && admission && admission !== value) {
      hint =
        admission.length > 72 ? `${admission.slice(0, 69).trimEnd()}…` : admission;
    } else if (value.toLowerCase() === "free") {
      hint = "No admission fee";
    }
    facts.push({
      id: "admission",
      value,
      hint,
      wash: "#FFF4C2",
      icon: Ticket,
    });
  }

  // 3. How to visit / registration (or days open fallback)
  const regFact = formatRegistrationFact(profile.reservationRequired);
  if (regFact) {
    facts.push({
      id: "registration",
      value: regFact.value,
      hint: regFact.hint,
      wash: "#E7F0D8",
      icon: ArrowRight,
    });
  } else if (daysOpenSummary) {
    facts.push({
      id: "days",
      value: daysOpenSummary,
      hint: profile.hoursNotes
        ? profile.hoursNotes.length > 56
          ? `${profile.hoursNotes.slice(0, 53).trimEnd()}…`
          : profile.hoursNotes
        : null,
      wash: "#E7F0D8",
      icon: Clock,
    });
  }

  // 4. Venue / Listings summary
  const listingCount = allLinked.length;
  const venueLabel =
    profile.venueType?.trim() ||
    profile.organizationType?.trim() ||
    profile.categories[0]?.trim() ||
    null;

  if (venueLabel) {
    let hint: string | null = null;
    if (listingCount > 0) {
      hint = `${listingCount} listing${listingCount === 1 ? "" : "s"} on Little City Life`;
    } else if (parkPlaces.length > 0) {
      hint = `${parkPlaces.length} spot${parkPlaces.length === 1 ? "" : "s"} to explore`;
    } else if (daysOpenSummary && regFact) {
      hint = daysOpenSummary;
    } else if (profile.neighborhood) {
      hint = profile.neighborhood;
    }
    facts.push({
      id: "venue",
      value: venueLabel,
      hint,
      wash: "#F3EDE4",
      icon: CalendarDays,
    });
  }

  return facts.slice(0, 4);
}

interface GroupedHoursRow {
  id: string;
  daysLabel: string;
  hoursLabel: string;
  isClosed: boolean;
}

function groupWeeklyHoursRows(rows: WeeklyHoursRow[]): GroupedHoursRow[] {
  const groups: {
    startDay: string;
    endDay: string;
    count: number;
    label: string;
    isClosed: boolean;
  }[] = [];

  for (const row of rows) {
    const prev = groups[groups.length - 1];
    if (prev && prev.label === row.label && prev.isClosed === row.isClosed) {
      prev.endDay = row.day;
      prev.count += 1;
    } else {
      groups.push({
        startDay: row.day,
        endDay: row.day,
        count: 1,
        label: row.label,
        isClosed: row.isClosed,
      });
    }
  }

  return groups.map((group, idx) => {
    let daysLabel: string;
    if (group.count === 7 && !group.isClosed) {
      daysLabel = "Every day";
    } else if (group.startDay === group.endDay) {
      daysLabel = group.startDay;
    } else {
      daysLabel = `${group.startDay.slice(0, 3)}–${group.endDay.slice(0, 3)}`;
    }
    return {
      id: `${idx}-${group.startDay}`,
      daysLabel,
      hoursLabel: group.label,
      isClosed: group.isClosed,
    };
  });
}

export default function OrganizationProfileView({
  profile,
  linkedActivities,
  parkPlaces = [],
  otherOrganizations,
}: Props) {
  const daysOpenSummary = formatDaysOpenSummary(profile.daysOpen);
  const mapsUrl = buildGoogleMapsUrl(profile);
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
  const groupedHoursRows = groupWeeklyHoursRows(weeklyHoursRows);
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

  const primaryCategory = profile.categories[0] ?? "";
  const primaryPillStyle = getCategoryPillStyle(primaryCategory);

  const atAGlanceFacts = buildAtAGlanceFacts(
    profile,
    linkedActivities,
    parkPlaces,
    daysOpenSummary
  );

  const amenityItems = [
    ...profile.kidFriendlyFeatures.map((label) => ({
      label,
      kind: "feature" as const,
    })),
    ...profile.amenities.map((label) => ({
      label,
      kind: "amenity" as const,
    })),
  ];

  const hasGoodToKnow =
    amenityItems.length > 0 || Boolean(profile.admissionNotes?.trim());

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

  return (
    <div className="mx-auto max-w-6xl px-4 py-7 sm:px-5 md:px-6 md:py-9">
      {/* Top bar: back link + subtle breadcrumbs */}
      <div className="mb-6 flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
        <BackNavLink
          href="/organizations"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-[#6B6578] hover:text-[#1D2B4B]"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden />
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
                className="inline-flex items-center gap-1 transition-colors hover:text-[#1D2B4B]"
              >
                <MapPin className="h-3.5 w-3.5" aria-hidden />
                {profile.neighborhood}
              </Link>
            ) : (
              <span className="inline-flex items-center gap-1">
                <MapPin className="h-3.5 w-3.5" aria-hidden />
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
                className="transition-colors hover:text-[#1D2B4B]"
              >
                {breadcrumbCategory}
              </Link>
            ) : (
              <span>{breadcrumbCategory}</span>
            ))}
        </nav>
      </div>

      {/* Open Hero (matches ActivityDetailPage) */}
      <header className="grid items-start gap-6 md:grid-cols-[minmax(0,1fr)_280px] lg:grid-cols-[minmax(0,1fr)_340px]">
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            {profile.categories.map((cat) => {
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
            {profile.logoUrl && (
              <span className="inline-flex h-8 max-w-[140px] items-center rounded-full border border-[#E8E1D5] bg-white px-2.5 py-1">
                <OrgLogoMark
                  src={profile.logoUrl}
                  alt={profile.logoAlt ?? `${profile.name} logo`}
                  isLogo
                  className="max-h-full w-auto max-w-full object-contain"
                />
              </span>
            )}
          </div>

          <h1 className="mt-3 text-[1.7rem] font-extrabold leading-tight tracking-tight text-[#1D2B4B] sm:text-[2.35rem]">
            {profile.name}
          </h1>

          {hasAddressLine && (
            <p className="mt-2 text-sm text-[#6B6578]">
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
                className="inline-flex items-center justify-center gap-1.5 rounded-full bg-[#1D2B4B] px-5 py-2.5 text-sm font-bold text-white transition-colors hover:bg-[#273A63]"
              >
                <span>Visit website</span>
                <ArrowUpRight className="h-4 w-4" aria-hidden />
              </a>
            </div>
          )}
        </div>

        <div className="w-full">
          {heroImages.length > 0 ? (
            <OrganizationHeroCarousel
              images={heroImages}
              setting={null}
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
              {profile.logoUrl && (
                <div className="absolute bottom-3 left-3 rounded-2xl bg-white/90 px-2.5 py-2">
                  <OrgLogoMark
                    src={profile.logoUrl}
                    alt={profile.logoAlt ?? `${profile.name} logo`}
                    isLogo
                    className="h-9 w-auto max-w-[140px] object-contain"
                  />
                </div>
              )}
            </div>
          )}
        </div>
      </header>

      {/* At a glance strip (matches ActivityDetailPage) */}
      {atAGlanceFacts.length > 0 && (
        <section className="mt-8">
          <SectionHeading
            title="At a glance"
            icon={ClipboardList}
            wash="#E7F0D8"
          />
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {atAGlanceFacts.map((fact) => {
              const Icon = fact.icon;
              return (
                <div
                  key={fact.id}
                  className="rounded-[22px] border border-[#E8E1D5] bg-white px-4 py-4"
                >
                  <span
                    className="mb-3 flex h-8 w-8 items-center justify-center rounded-xl"
                    style={{ backgroundColor: fact.wash }}
                  >
                    <Icon className="h-4 w-4 text-[#1D2B4B]" aria-hidden />
                  </span>
                  <div className="text-[15px] font-bold text-[#1D2B4B]">
                    {fact.value}
                  </div>
                  {fact.hint && (
                    <div className="mt-1 text-xs leading-snug text-[#6B6578]">
                      {fact.hint}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Main + sticky sidebar (matches ActivityDetailPage) */}
      <div className="mt-10 grid items-start gap-10 lg:grid-cols-[minmax(0,1fr)_300px]">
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

          {/* When to go / Hours (matches ActivityDetailPage 7-day strip + schedule table) */}
          {(hasWeeklyHours || profile.hoursNotes) && (
            <section>
              <SectionHeading
                title="When to go"
                icon={Clock}
                wash="#EFE6F8"
                trailing={daysOpenSummary}
              />

              {hasWeeklyHours && (
                <>
                  <div className="grid grid-cols-7 gap-1.5 sm:gap-2">
                    {weeklyHoursRows.map((day) => (
                      <div
                        key={day.day}
                        className={`flex min-h-[3.25rem] flex-col items-center justify-center rounded-2xl border px-1 py-2.5 text-center ${
                          !day.isClosed
                            ? "border-[#E0D2F0] bg-[#EFE6F8]"
                            : "border-[#E8E1D5] bg-[#F6F3EE]"
                        }`}
                      >
                        <div className="text-[11px] font-bold text-[#6B6578]">
                          {day.short}
                        </div>
                        {day.isClosed && (
                          <div className="mt-1 text-[11px] font-extrabold text-[#1D2B4B] sm:text-xs">
                            Closed
                          </div>
                        )}
                      </div>
                    ))}
                  </div>

                  <div className="mt-4 divide-y divide-[#E8E1D5] border-y border-[#E8E1D5]">
                    {groupedHoursRows.map((row) => (
                      <div
                        key={row.id}
                        className="grid gap-1 py-3.5 sm:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)] sm:items-start"
                      >
                        <div
                          className={`text-[15px] font-semibold ${
                            row.isClosed ? "text-[#6B6578]" : "text-[#1D2B4B]"
                          }`}
                        >
                          {row.daysLabel}
                        </div>
                        <div
                          className={`text-[15px] ${
                            row.isClosed ? "text-[#6B6578]" : "text-[#1D2B4B]"
                          }`}
                        >
                          {row.hoursLabel}
                        </div>
                      </div>
                    ))}
                  </div>
                </>
              )}

              {profile.hoursNotes && (
                <p className="mt-3 text-xs leading-relaxed text-[#6B6578]">
                  {profile.hoursNotes}
                </p>
              )}
            </section>
          )}

          {/* Good to know & amenities (matches ActivityDetailPage yellow section + 2-col cards) */}
          {hasGoodToKnow && (
            <section>
              <SectionHeading
                title="Good to know"
                icon={Sparkles}
                wash="#FFF4C2"
              />

              {profile.admissionNotes && (
                <article className="mb-3 rounded-[18px] border border-[#E8E1D5] bg-white px-4 py-3.5">
                  <h3 className="text-sm font-extrabold text-[#1D2B4B]">
                    Admission &amp; pricing notes
                  </h3>
                  <p className="mt-1 text-sm leading-relaxed text-[#4C4658]">
                    {profile.admissionNotes}
                  </p>
                </article>
              )}

              {amenityItems.length > 0 && (
                <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {amenityItems.map((item) => (
                    <li
                      key={`${item.kind}-${item.label}`}
                      className="flex items-center gap-3 rounded-[18px] border border-[#E8E1D5] bg-white px-4 py-3 text-sm font-semibold text-[#1D2B4B]"
                    >
                      <span
                        className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl text-[#1D2B4B]"
                        style={{
                          backgroundColor: amenityIconWash(
                            item.label,
                            item.kind
                          ),
                        }}
                      >
                        <AmenityIcon label={item.label} />
                      </span>
                      <span>{item.label}</span>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          )}

          {REVIEWS_ENABLED && (
            <OrganizationReviews
              organizationSlug={profile.slug}
              organizationName={profile.name}
            />
          )}
        </div>

        {/* Sticky Sidebar (matches ActivityDetailPage Location card + clean pastel-headed cards) */}
        <aside className="space-y-4 lg:sticky lg:top-24">
          {(hasAddressLine || mapsEmbedUrl || primaryActionUrl) && (
            <div className="overflow-hidden rounded-[24px] border border-[#E8E1D5] bg-white">
              <div
                className="flex items-center gap-2 px-4 py-2.5"
                style={{ backgroundColor: "#E4F1FA" }}
              >
                <MapPin className="h-4 w-4 text-[#1D2B4B]" aria-hidden />
                <h2 className="text-lg font-extrabold text-[#1D2B4B]">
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

              <div className="space-y-3 p-4">
                {hasAddressLine && (
                  <div>
                    {addressParts.street && (
                      <div className="text-sm font-bold text-[#1D2B4B]">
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

                {profile.admission && (
                  <div className="inline-flex rounded-full bg-[#FFF4C2] px-2.5 py-1 text-xs font-bold text-[#7A5C10]">
                    {profile.admission}
                  </div>
                )}

                {primaryActionUrl && (
                  <a
                    href={primaryActionUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex w-full items-center justify-center gap-1.5 rounded-full bg-[#1D2B4B] px-4 py-2.5 text-sm font-bold text-white transition-colors hover:bg-[#273A63]"
                  >
                    <span>{primaryActionLabel}</span>
                    <ArrowRight className="h-4 w-4" aria-hidden />
                  </a>
                )}

                <div className="flex items-center justify-center gap-5 text-sm font-semibold text-[#1D2B4B]">
                  {mapsUrl && (
                    <a
                      href={mapsUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="hover:underline"
                    >
                      Directions
                    </a>
                  )}
                  <SharePageButton
                    title={profile.name}
                    className="hover:underline"
                  />
                </div>
              </div>
            </div>
          )}

          {hasContactDetails && (
            <div className="overflow-hidden rounded-[24px] border border-[#E8E1D5] bg-white">
              <div
                className="flex items-center gap-2 px-4 py-2.5"
                style={{ backgroundColor: "#FDE4EE" }}
              >
                <Phone className="h-4 w-4 text-[#1D2B4B]" aria-hidden />
                <h2 className="text-lg font-extrabold text-[#1D2B4B]">
                  Contact
                </h2>
              </div>

              <div className="p-4">
                <ul className="space-y-2.5">
                  {profile.phone && (
                    <li>
                      <a
                        href={`tel:${profile.phone.replace(/[^\d+]/g, "")}`}
                        className="inline-flex items-center gap-2.5 text-sm font-semibold text-[#1D2B4B] transition-colors hover:underline"
                      >
                        <Phone className="h-4 w-4 shrink-0 text-[#6B6578]" aria-hidden />
                        <span>{profile.phone}</span>
                      </a>
                    </li>
                  )}
                  {profile.contactEmail && (
                    <li>
                      <a
                        href={`mailto:${profile.contactEmail}`}
                        className="inline-flex items-center gap-2.5 text-sm font-semibold text-[#1D2B4B] transition-colors hover:underline"
                      >
                        <Mail className="h-4 w-4 shrink-0 text-[#6B6578]" aria-hidden />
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
                        className="inline-flex items-center gap-2.5 text-sm font-semibold text-[#1D2B4B] transition-colors hover:underline"
                      >
                        <Globe className="h-4 w-4 shrink-0 text-[#6B6578]" aria-hidden />
                        <span>{formatWebsiteHost(profile.website)}</span>
                      </a>
                    </li>
                  )}
                </ul>

                {(profile.instagramUrl || profile.facebookUrl) && (
                  <div className="mt-4 flex items-center gap-2 border-t border-[#EFE9DF] pt-3">
                    {profile.instagramUrl && (
                      <a
                        href={profile.instagramUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label="Instagram"
                        className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-[#E8E1D5] text-[#1D2B4B] transition hover:bg-[#FAF7F2]"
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
                        className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-[#E8E1D5] text-[#1D2B4B] transition hover:bg-[#FAF7F2]"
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
              className="font-semibold text-[#1D2B4B] hover:underline"
            >
              Report a change
            </a>
          </div>
        </aside>
      </div>

      {/* Explore other organizations */}
      {otherOrganizations.length > 0 && (
        <section className="mt-12">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-[#E7F0D8] px-4 py-2.5">
            <div className="flex items-center gap-2">
              <Building2 className="h-4 w-4 text-[#1D2B4B]" aria-hidden />
              <h2 className="text-lg font-extrabold text-[#1D2B4B]">
                More{" "}
                {profile.neighborhood
                  ? `${profile.neighborhood} places`
                  : "places"}
              </h2>
            </div>
            <Link
              href="/organizations"
              className="inline-flex items-center gap-1 text-xs font-bold text-[#1D2B4B] hover:underline"
            >
              <span>View all</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden />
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
                  className="group flex flex-col justify-between rounded-[22px] border border-[#E8E1D5] bg-white p-4 transition hover:border-[#D5C8B3]"
                >
                  <div>
                    <div className="flex h-12 w-full items-center justify-start rounded-xl border border-[#EFE9DF] bg-[#FAF7F2] px-3 py-2">
                      {org.logoUrl ? (
                        <OrgLogoMark
                          src={org.logoUrl}
                          alt={org.logoAlt ?? `${org.name} logo`}
                          isLogo
                          className="max-h-full w-auto max-w-[140px] object-contain"
                        />
                      ) : (
                        <Building2
                          className="h-4 w-4 text-[#8A8494]"
                          aria-hidden
                        />
                      )}
                    </div>
                    <h3 className="mt-3 font-heading text-sm font-extrabold leading-snug text-[#1D2B4B] group-hover:underline">
                      {org.name}
                    </h3>
                    <p className="mt-1 text-xs font-medium text-[#6B6578]">
                      {[org.venueType, org.crossStreets]
                        .filter(Boolean)
                        .join(" · ")}
                    </p>
                  </div>

                  <span className="mt-3 inline-flex items-center gap-1 text-xs font-bold text-[#1D2B4B] group-hover:underline">
                    <span>View place</span>
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden />
                  </span>
                </Link>
              ))}
          </div>
        </section>
      )}
    </div>
  );
}
