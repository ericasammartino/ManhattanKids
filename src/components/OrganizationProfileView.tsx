import type { ReactNode } from "react";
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
  Calendar,
  CheckCircle2,
  ChevronRight,
  Clock,
  Coins,
  Dumbbell,
  Flower2,
  Footprints,
  Globe,
  Layers,
  Mail,
  MapPin,
  Music2,
  Navigation,
  Palette,
  Phone,
  Sparkles,
  Ticket,
  Utensils,
  Wifi,
  type LucideIcon,
} from "lucide-react";
import {
  buildGoogleMapsUrl,
  formatDaysOpenSummary,
  formatOrganizationAgeRange,
  type OrganizationLinkedActivities,
  type OrganizationProfile,
} from "@/lib/organization-profiles";
import { getCategoryPillStyle } from "@/lib/taxonomy";
import { safeImageUrl } from "@/lib/url";
import OrganizationActivitiesSection from "@/components/OrganizationActivitiesSection";
import OrganizationHeroCarousel, {
  type HeroCarouselImage,
} from "@/components/OrganizationHeroCarousel";

interface Props {
  profile: OrganizationProfile;
  linkedActivities: OrganizationLinkedActivities;
  otherOrganizations: OrganizationProfile[];
}

const DAY_LABELS: { full: string; short: string }[] = [
  { full: "Monday", short: "Mon" },
  { full: "Tuesday", short: "Tue" },
  { full: "Wednesday", short: "Wed" },
  { full: "Thursday", short: "Thu" },
  { full: "Friday", short: "Fri" },
  { full: "Saturday", short: "Sat" },
  { full: "Sunday", short: "Sun" },
];

const ACTIVITY_TILE_PALETTE = [
  { bg: "#FDE8EF", fg: "#9B3B5A" },
  { bg: "#FFF3D6", fg: "#9A6A12" },
  { bg: "#EDE7F8", fg: "#5B4A8A" },
  { bg: "#FFE4D6", fg: "#A14E2A" },
  { bg: "#E4F5EE", fg: "#2F6B55" },
  { bg: "#E7F0FB", fg: "#3B5F8A" },
];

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
    <svg
      viewBox="0 0 24 24"
      fill="currentColor"
      className={className}
      aria-hidden
    >
      <path d="M14 9h3V6h-3c-1.7 0-3 1.3-3 3v2H9v3h2v7h3v-7h2.2l.8-3H14V9z" />
    </svg>
  );
}

function AmenityIcon({ label }: { label: string }) {
  const lower = label.toLowerCase();
  if (lower.includes("wheelchair") || lower.includes("accessible")) {
    return <Accessibility className="h-4 w-4 shrink-0" aria-hidden />;
  }
  if (lower.includes("stroller") || lower.includes("changing") || lower.includes("toddler")) {
    return <Baby className="h-4 w-4 shrink-0" aria-hidden />;
  }
  if (lower.includes("elevator")) {
    return <ArrowUpDown className="h-4 w-4 shrink-0" aria-hidden />;
  }
  if (lower.includes("food")) {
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

function activityTypeIcon(label: string): LucideIcon {
  const lower = label.toLowerCase();
  if (lower.includes("dance") || lower.includes("ballet") || lower.includes("tap") || lower.includes("hip")) {
    return Footprints;
  }
  if (lower.includes("gym") || lower.includes("fitness") || lower.includes("sport") || lower.includes("ninja")) {
    return Dumbbell;
  }
  if (lower.includes("music") || lower.includes("piano") || lower.includes("choir")) {
    return Music2;
  }
  if (lower.includes("martial") || lower.includes("karate")) {
    return Sparkles;
  }
  if (lower.includes("art") || lower.includes("paint") || lower.includes("draw") || lower.includes("visual")) {
    return Palette;
  }
  if (lower.includes("outdoor") || lower.includes("park") || lower.includes("garden")) {
    return Flower2;
  }
  if (lower.includes("class") || lower.includes("camp") || lower.includes("program")) {
    return Layers;
  }
  return Sparkles;
}

function conciseHoursHeadline(hours: string | null): string {
  if (!hours) return "Check website";
  const firstSegment = hours.split(";")[0]?.trim() || hours;
  if (firstSegment.length <= 42) return firstSegment;
  return "See schedule below";
}

function buildGoodToKnowTips(profile: OrganizationProfile): string[] {
  const tips: string[] = [];
  for (const raw of [profile.notes, profile.locationNotes, profile.hoursNotes, profile.admissionNotes]) {
    if (!raw?.trim()) continue;
    const parts = raw
      .split(/(?<=[.!;])\s+|\s*[•·]\s*/)
      .map((part) => part.trim())
      .filter((part) => part.length > 0);
    tips.push(...parts);
  }
  // De-dupe while preserving order
  return [...new Set(tips)].slice(0, 6);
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

function SectionCard({
  children,
  className = "",
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <section
      className={`rounded-[1.5rem] border border-[#E8E1D5] bg-white p-5 shadow-[0_4px_18px_rgba(29,43,75,0.04)] sm:p-6 ${className}`}
    >
      {children}
    </section>
  );
}

export default function OrganizationProfileView({
  profile,
  linkedActivities,
  otherOrganizations,
}: Props) {
  const ageRange = formatOrganizationAgeRange(
    profile.minimumAge,
    profile.maximumAge
  );
  const daysOpenSummary = formatDaysOpenSummary(profile.daysOpen);
  const mapsUrl = buildGoogleMapsUrl(profile);
  const mapsEmbedUrl = buildMapsEmbedUrl(profile);
  const openDaySet = new Set(profile.daysOpen);
  const heroImages = collectHeroImages(profile, linkedActivities);
  const goodToKnowTips = buildGoodToKnowTips(profile);
  const activityTiles =
    profile.subcategories.length > 0
      ? profile.subcategories
      : profile.activityTypes;
  const programTypesLabel =
    profile.activityTypes.length > 0
      ? profile.activityTypes.join(", ")
      : null;
  const pricingLabel =
    profile.admission ??
    (profile.costStructure
      ? profile.costStructure === "Free"
        ? "Free"
        : `Priced per ${profile.costStructure.toLowerCase()}`
      : null);
  const entryLabel = [profile.reservationRequired, profile.setting]
    .filter(Boolean)
    .join(" · ");
  const reservationCtaUrl = profile.hoursUrl ?? profile.website;
  const showReservationCta =
    Boolean(reservationCtaUrl) &&
    Boolean(
      profile.reservationRequired &&
        /required|recommend|reserv/i.test(profile.reservationRequired)
    );
  const locationLine = [profile.address, profile.neighborhood]
    .filter(Boolean)
    .join(", ");
  const breadcrumbCategory =
    profile.venueType ||
    profile.categories[0] ||
    profile.organizationType;
  const whatYoullFindCopy =
    profile.description ||
    (activityTiles.length > 0
      ? `Programs and experiences spanning ${activityTiles.slice(0, 4).join(", ")}${
          activityTiles.length > 4 ? ", and more" : ""
        }.`
      : null);

  const quickInfoItems = [
    {
      key: "ages",
      label: "Ages",
      value: ageRange,
      icon: Calendar,
      show: true,
    },
    {
      key: "program-types",
      label: "Program Types",
      value: programTypesLabel,
      icon: Layers,
      show: Boolean(programTypesLabel),
    },
    {
      key: "hours",
      label: "Hours",
      value: profile.hoursOfOperation
        ? conciseHoursHeadline(profile.hoursOfOperation)
        : daysOpenSummary,
      icon: Clock,
      show: Boolean(profile.hoursOfOperation || daysOpenSummary),
    },
    {
      key: "entry",
      label: "Entry & Setting",
      value: entryLabel || profile.venueType,
      icon: Ticket,
      show: Boolean(entryLabel || profile.venueType),
    },
    {
      key: "pricing",
      label: "Pricing",
      value: pricingLabel,
      icon: Coins,
      show: Boolean(pricingLabel),
    },
  ].filter((item) => item.show && item.value);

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

  return (
    <div className="mx-auto max-w-6xl px-4 pb-8 pt-5 sm:px-6 sm:pt-7">
      {/* Top bar: back link + breadcrumbs */}
      <div className="mb-5 flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
        <Link
          href="/organizations"
          className="inline-flex items-center gap-1.5 text-sm font-bold text-[#1D2B4B] transition-colors hover:text-[#B86E08]"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden />
          <span>All Organizations</span>
        </Link>

        <nav
          aria-label="Breadcrumb"
          className="flex flex-wrap items-center gap-1.5 text-xs font-semibold text-[#5A5466] sm:text-sm"
        >
          {profile.neighborhood && (
            <span className="inline-flex items-center gap-1">
              <MapPin className="h-3.5 w-3.5 text-[#B86E08]" aria-hidden />
              {profile.neighborhood}
            </span>
          )}
          {profile.neighborhood && breadcrumbCategory && (
            <ChevronRight className="h-3.5 w-3.5 text-[#C9C0B2]" aria-hidden />
          )}
          {breadcrumbCategory && <span>{breadcrumbCategory}</span>}
        </nav>
      </div>

      {/* Hero card */}
      <header className="overflow-hidden rounded-[1.75rem] border border-[#E8E1D5] bg-white p-4 shadow-[0_12px_36px_rgba(29,43,75,0.07)] sm:p-5 lg:p-6">
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,0.95fr)] lg:items-stretch lg:gap-7">
          <div className="flex flex-col justify-between lg:order-1">
            <div>
              {profile.logoUrl && (
                <div className="mb-4">
                  <div className="inline-flex h-14 max-w-[220px] items-center justify-center sm:h-16 sm:max-w-[240px]">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={profile.logoUrl}
                      alt={profile.logoAlt ?? `${profile.name} logo`}
                      className="max-h-full w-auto max-w-full object-contain"
                    />
                  </div>
                  {profile.logoCaption && (
                    <p className="mt-1 text-xs font-semibold text-[#6B6578]">
                      {profile.logoCaption}
                    </p>
                  )}
                </div>
              )}

              {profile.categories.length > 0 && (
                <div className="flex flex-wrap items-center gap-1.5">
                  {profile.categories.map((cat) => {
                    const style = getCategoryPillStyle(cat);
                    return (
                      <span
                        key={cat}
                        className="inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-bold tracking-wide"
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

              <h1 className="mt-3 font-heading text-2xl font-extrabold leading-[1.12] tracking-tight text-[#1D2B4B] sm:text-3xl lg:text-[2.15rem]">
                {profile.name}
              </h1>

              <p className="mt-3 max-w-xl text-[15px] leading-relaxed text-[#5A5466] sm:text-base">
                {profile.description}
              </p>

              {locationLine && (
                <p className="mt-3.5 inline-flex items-start gap-1.5 text-sm font-semibold text-[#1D2B4B]">
                  <MapPin
                    className="mt-0.5 h-4 w-4 shrink-0 text-[#B86E08]"
                    aria-hidden
                  />
                  <span>
                    {profile.address}
                    {profile.neighborhood && (
                      <span className="font-normal text-[#5A5466]">
                        {profile.address ? ", " : ""}
                        {profile.neighborhood}
                      </span>
                    )}
                    {profile.crossStreets && (
                      <span className="font-normal text-[#5A5466]">
                        {" "}
                        ({profile.crossStreets})
                      </span>
                    )}
                  </span>
                </p>
              )}
            </div>

            <div className="mt-6 flex flex-wrap items-center gap-2.5">
              {profile.website && (
                <a
                  href={profile.website}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-1.5 rounded-full bg-[#1D2B4B] px-5 py-2.5 text-sm font-bold text-white shadow-[0_6px_18px_rgba(29,43,75,0.18)] transition-all hover:bg-[#273A63]"
                >
                  <span>Visit Website</span>
                  <ArrowUpRight className="h-4 w-4 text-[#F6B346]" aria-hidden />
                </a>
              )}

              {mapsUrl && (
                <a
                  href={mapsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-1.5 rounded-full border border-[#1D2B4B]/25 bg-white px-4 py-2.5 text-sm font-bold text-[#1D2B4B] transition-colors hover:border-[#1D2B4B]/45 hover:bg-[#FAF7F2]"
                >
                  <Navigation className="h-4 w-4" aria-hidden />
                  <span>Get Directions</span>
                </a>
              )}
            </div>
          </div>

          <div className="lg:order-2">
            {heroImages.length > 0 ? (
              <OrganizationHeroCarousel
                images={heroImages}
                setting={profile.setting}
                venueType={profile.venueType}
              />
            ) : (
              <div className="flex min-h-[260px] flex-col items-center justify-center rounded-[1.35rem] border border-[#EAE2D6] bg-[#FAF7F2] px-6 py-8 text-center">
                {profile.logoUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={profile.logoUrl}
                    alt={profile.logoAlt ?? `${profile.name} logo`}
                    className="max-h-24 w-auto max-w-full object-contain"
                  />
                ) : (
                  <Building2 className="h-10 w-10 text-[#C9C0B2]" aria-hidden />
                )}
                {(profile.setting || profile.venueType) && (
                  <p className="mt-4 text-xs font-bold text-[#5A5466]">
                    {[profile.setting, profile.venueType]
                      .filter(Boolean)
                      .join(" · ")}
                  </p>
                )}
              </div>
            )}
          </div>
        </div>
      </header>

      {/* Quick info bar */}
      {quickInfoItems.length > 0 && (
        <section
          aria-label="Quick info"
          className="mt-5 overflow-hidden rounded-[1.35rem] border border-[#E8E1D5] bg-white shadow-[0_2px_12px_rgba(29,43,75,0.03)]"
        >
          <div
            className={`grid grid-cols-1 sm:grid-cols-2 ${
              quickInfoItems.length >= 5
                ? "lg:grid-cols-5"
                : quickInfoItems.length === 4
                  ? "lg:grid-cols-4"
                  : quickInfoItems.length === 3
                    ? "lg:grid-cols-3"
                    : "lg:grid-cols-2"
            }`}
          >
            {quickInfoItems.map((item, index) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.key}
                  className={`flex gap-3 px-4 py-4 sm:px-5 ${
                    index > 0 ? "border-t border-[#EFE9DF] lg:border-t-0 lg:border-l" : ""
                  }`}
                >
                  <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#FAF7F2] text-[#1D2B4B]">
                    <Icon className="h-4 w-4" aria-hidden />
                  </div>
                  <div className="min-w-0">
                    <div className="text-[11px] font-bold uppercase tracking-[0.12em] text-[#8A8494]">
                      {item.label}
                    </div>
                    <p className="mt-1 text-sm font-bold leading-snug text-[#1D2B4B]">
                      {item.value}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Main + sidebar */}
      <div className="mt-7 grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1.65fr)_minmax(280px,0.9fr)] lg:items-start lg:gap-7">
        <div className="space-y-6">
          {/* What You'll Find Here */}
          {(whatYoullFindCopy || activityTiles.length > 0) && (
            <SectionCard>
              <h2 className="font-heading text-lg font-extrabold tracking-tight text-[#1D2B4B] sm:text-xl">
                What You&apos;ll Find Here
              </h2>
              {whatYoullFindCopy && (
                <p className="mt-2 text-[15px] leading-relaxed text-[#5A5466]">
                  {whatYoullFindCopy}
                </p>
              )}

              {activityTiles.length > 0 && (
                <div className="mt-5">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-[#6B6578]">
                    Activity Types
                  </h3>
                  <ul className="mt-3 grid grid-cols-2 gap-2.5 sm:grid-cols-3 md:grid-cols-5">
                    {activityTiles.map((tile, index) => {
                      const Icon = activityTypeIcon(tile);
                      const palette =
                        ACTIVITY_TILE_PALETTE[index % ACTIVITY_TILE_PALETTE.length];
                      return (
                        <li
                          key={tile}
                          className="flex flex-col items-center gap-2 rounded-2xl border border-[#EFE9DF] bg-[#FDFBF7] px-2.5 py-3 text-center"
                        >
                          <span
                            className="flex h-11 w-11 items-center justify-center rounded-2xl"
                            style={{
                              backgroundColor: palette.bg,
                              color: palette.fg,
                            }}
                          >
                            <Icon className="h-5 w-5" aria-hidden />
                          </span>
                          <span className="text-[12px] font-bold leading-snug text-[#1D2B4B]">
                            {tile}
                          </span>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              )}
            </SectionCard>
          )}

          <OrganizationActivitiesSection
            organizationName={profile.name}
            afterschool={linkedActivities.afterschool}
            programs={linkedActivities.programs}
          />

          {/* Kid-Friendly Features & Amenities */}
          {amenityItems.length > 0 && (
            <SectionCard>
              <h2 className="font-heading text-lg font-extrabold tracking-tight text-[#1D2B4B] sm:text-xl">
                Kid-Friendly Features &amp; Amenities
              </h2>
              <ul className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                {amenityItems.map((item) => (
                  <li
                    key={`${item.kind}-${item.label}`}
                    className="flex items-center gap-3 rounded-2xl border border-[#EFE9DF] bg-[#FDFBF7] px-3.5 py-3 text-sm font-semibold text-[#1D2B4B]"
                  >
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#FFF2D6] text-[#B86E08]">
                      <AmenityIcon label={item.label} />
                    </span>
                    <span>{item.label}</span>
                  </li>
                ))}
              </ul>
            </SectionCard>
          )}

          {/* About & Good to Know */}
          {(profile.description || goodToKnowTips.length > 0) && (
            <SectionCard>
              <h2 className="font-heading text-lg font-extrabold tracking-tight text-[#1D2B4B] sm:text-xl">
                About &amp; Good to Know
              </h2>
              <div
                className={`mt-4 grid grid-cols-1 gap-4 ${
                  goodToKnowTips.length > 0 ? "lg:grid-cols-[minmax(0,1.2fr)_minmax(0,0.8fr)]" : ""
                }`}
              >
                {profile.description && (
                  <div>
                    <h3 className="text-xs font-bold uppercase tracking-wider text-[#6B6578]">
                      About
                    </h3>
                    <p className="mt-2 text-[15px] leading-relaxed text-[#5A5466]">
                      {profile.description}
                    </p>
                    {profile.seasonalTags.length > 0 && (
                      <div className="mt-3 flex flex-wrap gap-1.5">
                        {profile.seasonalTags.map((tag) => (
                          <span
                            key={tag}
                            className="inline-flex items-center gap-1 rounded-full border border-[#F3DFB8] bg-[#FFF6E5] px-2.5 py-1 text-[11px] font-bold text-[#7A4B2A]"
                          >
                            <Sparkles
                              className="h-3 w-3 text-[#D9820B]"
                              aria-hidden
                            />
                            {tag}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                )}

                {goodToKnowTips.length > 0 && (
                  <aside className="rounded-2xl border border-[#F0E2C8] bg-[#FFF9EE] p-4">
                    <div className="flex items-center gap-2">
                      <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#FFE8C2] text-[#7A4B2A]">
                        <Calendar className="h-4 w-4" aria-hidden />
                      </span>
                      <h3 className="font-heading text-sm font-extrabold text-[#7A4B2A]">
                        Good to Know
                      </h3>
                    </div>
                    <ul className="mt-3 space-y-2">
                      {goodToKnowTips.map((tip) => (
                        <li
                          key={tip}
                          className="flex gap-2 text-sm leading-relaxed text-[#3F374C]"
                        >
                          <span
                            aria-hidden
                            className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[#D9820B]"
                          />
                          <span>{tip}</span>
                        </li>
                      ))}
                    </ul>
                  </aside>
                )}
              </div>
            </SectionCard>
          )}
        </div>

        {/* Sidebar */}
        <aside className="space-y-4 lg:sticky lg:top-24">
          <SectionCard>
            <h2 className="font-heading text-base font-extrabold tracking-tight text-[#1D2B4B]">
              Plan Your Visit
            </h2>

            {profile.daysOpen.length > 0 && (
              <div className="mt-4">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold uppercase tracking-wider text-[#6B6578]">
                    Days Open
                  </span>
                  {daysOpenSummary && (
                    <span className="text-xs font-bold text-[#1D2B4B]">
                      {daysOpenSummary}
                    </span>
                  )}
                </div>
                <div
                  className="mt-2.5 grid grid-cols-7 gap-1.5"
                  aria-label={`Open ${profile.daysOpen.join(", ")}`}
                >
                  {DAY_LABELS.map(({ full, short }) => {
                    const isOpen = openDaySet.has(full);
                    return (
                      <div
                        key={full}
                        title={isOpen ? `${full}: Open` : `${full}: Closed`}
                        className={`flex aspect-square items-center justify-center rounded-full text-[10px] font-bold sm:text-[11px] ${
                          isOpen
                            ? "bg-[#1D2B4B] text-white"
                            : "border border-[#E4DDD2] bg-white text-[#A49DAC]"
                        }`}
                      >
                        {short}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {(profile.hoursOfOperation || profile.hoursNotes) && (
              <div className="mt-4 border-t border-[#EFE9DF] pt-4">
                <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#6B6578]">
                  <Clock className="h-3.5 w-3.5 text-[#B86E08]" aria-hidden />
                  <span>Hours of Operation</span>
                </div>
                {profile.hoursOfOperation && (
                  <p className="mt-1.5 text-sm font-bold leading-snug text-[#1D2B4B]">
                    {profile.hoursOfOperation}
                  </p>
                )}
                {profile.hoursNotes && (
                  <p className="mt-1 text-xs leading-relaxed text-[#5A5466]">
                    {profile.hoursNotes}
                  </p>
                )}
              </div>
            )}

            {(profile.admission || profile.costStructure) && (
              <div className="mt-4 border-t border-[#EFE9DF] pt-4">
                <div className="flex items-center justify-between gap-2">
                  <span className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#6B6578]">
                    <Ticket className="h-3.5 w-3.5 text-[#B86E08]" aria-hidden />
                    <span>Admission</span>
                  </span>
                  {profile.costStructure && (
                    <span className="rounded-full border border-[#E8E1D5] bg-[#FAF7F2] px-2.5 py-0.5 text-[11px] font-bold text-[#5A5466]">
                      {profile.costStructure}
                    </span>
                  )}
                </div>
                {profile.admission && (
                  <p className="mt-1.5 text-sm font-bold leading-snug text-[#1D2B4B]">
                    {profile.admission}
                  </p>
                )}
              </div>
            )}

            {showReservationCta && reservationCtaUrl && (
              <a
                href={reservationCtaUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#1D2B4B] px-4 py-3 text-sm font-bold text-white shadow-[0_6px_18px_rgba(29,43,75,0.16)] transition hover:bg-[#273A63]"
              >
                <Calendar className="h-4 w-4 text-[#F6B346]" aria-hidden />
                <span>Make a Reservation</span>
                <ArrowRight className="h-4 w-4" aria-hidden />
              </a>
            )}
          </SectionCard>

          {(profile.address || mapsEmbedUrl) && (
            <SectionCard>
              <h2 className="font-heading text-base font-extrabold tracking-tight text-[#1D2B4B]">
                Location
              </h2>
              {profile.address && (
                <p className="mt-2 text-sm font-semibold leading-snug text-[#1D2B4B]">
                  {profile.address}
                  {profile.neighborhood ? `, ${profile.neighborhood}` : ""}
                  {profile.zipCode ? ` ${profile.zipCode}` : ""}
                </p>
              )}
              {profile.crossStreets && (
                <p className="mt-1 text-xs text-[#5A5466]">
                  Near {profile.crossStreets}
                </p>
              )}
              {mapsEmbedUrl && (
                <div className="mt-3 overflow-hidden rounded-2xl border border-[#EFE9DF]">
                  <iframe
                    title={`${profile.name} map`}
                    src={mapsEmbedUrl}
                    className="h-44 w-full border-0"
                    loading="lazy"
                    referrerPolicy="no-referrer-when-downgrade"
                  />
                </div>
              )}
              {mapsUrl && (
                <a
                  href={mapsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-3 inline-flex items-center gap-1 text-xs font-bold text-[#3B6EA5] transition-colors hover:text-[#1D2B4B] hover:underline"
                >
                  <span>Open in Google Maps</span>
                  <ArrowUpRight className="h-3.5 w-3.5" aria-hidden />
                </a>
              )}
            </SectionCard>
          )}

          {(profile.phone ||
            profile.contactEmail ||
            profile.website ||
            profile.instagramUrl ||
            profile.facebookUrl) && (
            <SectionCard>
              <h2 className="font-heading text-base font-extrabold tracking-tight text-[#1D2B4B]">
                Contact
              </h2>
              <ul className="mt-3 space-y-2.5">
                {profile.phone && (
                  <li>
                    <a
                      href={`tel:${profile.phone.replace(/[^\d+]/g, "")}`}
                      className="inline-flex items-center gap-2.5 text-sm font-semibold text-[#1D2B4B] transition-colors hover:text-[#B86E08]"
                    >
                      <Phone className="h-4 w-4 text-[#1D2B4B]" aria-hidden />
                      <span>{profile.phone}</span>
                    </a>
                  </li>
                )}
                {profile.contactEmail && (
                  <li>
                    <a
                      href={`mailto:${profile.contactEmail}`}
                      className="inline-flex items-center gap-2.5 text-sm font-semibold text-[#1D2B4B] transition-colors hover:text-[#B86E08]"
                    >
                      <Mail className="h-4 w-4 text-[#1D2B4B]" aria-hidden />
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
                      className="inline-flex items-center gap-2.5 text-sm font-semibold text-[#1D2B4B] transition-colors hover:text-[#B86E08]"
                    >
                      <Globe className="h-4 w-4 text-[#1D2B4B]" aria-hidden />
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
            </SectionCard>
          )}
        </aside>
      </div>

      {/* Explore other organizations */}
      {otherOrganizations.length > 0 && (
        <section className="mt-12 border-t border-[#E8E1D5] pt-8">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#B86E08]">
                Keep Exploring
              </p>
              <h2 className="mt-0.5 font-heading text-xl font-extrabold tracking-tight text-[#1D2B4B]">
                More{" "}
                {profile.neighborhood
                  ? `${profile.neighborhood} Places`
                  : "Organizations"}
              </h2>
            </div>
            <Link
              href="/organizations"
              className="inline-flex items-center gap-1 text-xs font-bold text-[#1D2B4B] transition-colors hover:text-[#B86E08]"
            >
              <span>View all organizations</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden />
            </Link>
          </div>

          <div className="mt-4 grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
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
                className="group flex flex-col justify-between rounded-2xl border border-[#E8E1D5] bg-white p-4 transition-all hover:border-[#D5C8B3] hover:shadow-[0_8px_24px_rgba(29,43,75,0.07)]"
              >
                <div>
                  <div className="flex h-12 w-full items-center justify-start rounded-xl border border-[#EFE9DF] bg-[#FDFBF7] px-3 py-2">
                    {org.logoUrl && (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={org.logoUrl}
                        alt={org.logoAlt ?? `${org.name} logo`}
                        className="max-h-full w-auto max-w-[140px] object-contain"
                      />
                    )}
                  </div>
                  <h3 className="mt-3 font-heading text-sm font-extrabold leading-snug text-[#1D2B4B] transition-colors group-hover:text-[#B86E08]">
                    {org.name}
                  </h3>
                  <p className="mt-1 text-xs font-medium text-[#5A5466]">
                    {[org.venueType, org.crossStreets]
                      .filter(Boolean)
                      .join(" · ")}
                  </p>
                </div>

                <span className="mt-3 inline-flex items-center gap-1 text-xs font-bold text-[#3B6EA5] group-hover:text-[#1D2B4B]">
                  <span>View profile</span>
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
