import Image from "next/image";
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
  CalendarCheck,
  CheckCircle2,
  Clock,
  ExternalLink,
  Globe,
  Info,
  Mail,
  MapPin,
  Navigation,
  Phone,
  ShieldCheck,
  Sparkles,
  Sun,
  Tag,
  Ticket,
  Users,
  Utensils,
  Wifi,
} from "lucide-react";
import {
  buildGoogleMapsUrl,
  formatDaysOpenSummary,
  formatOrganizationAgeRange,
  formatSourceUrlLabel,
  formatVerificationDate,
  type OrganizationLinkedActivities,
  type OrganizationProfile,
} from "@/lib/organization-profiles";
import { getCategoryPillStyle } from "@/lib/taxonomy";
import OrganizationActivitiesSection from "@/components/OrganizationActivitiesSection";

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

function AmenityIcon({ label }: { label: string }) {
  const lower = label.toLowerCase();
  if (lower.includes("wheelchair") || lower.includes("accessible")) {
    return (
      <Accessibility className="h-3.5 w-3.5 shrink-0 text-[#B86E08]" aria-hidden />
    );
  }
  if (lower.includes("stroller") || lower.includes("changing")) {
    return <Baby className="h-3.5 w-3.5 shrink-0 text-[#B86E08]" aria-hidden />;
  }
  if (lower.includes("elevator")) {
    return (
      <ArrowUpDown className="h-3.5 w-3.5 shrink-0 text-[#B86E08]" aria-hidden />
    );
  }
  if (lower.includes("food")) {
    return (
      <Utensils className="h-3.5 w-3.5 shrink-0 text-[#B86E08]" aria-hidden />
    );
  }
  if (lower.includes("seating")) {
    return (
      <Armchair className="h-3.5 w-3.5 shrink-0 text-[#B86E08]" aria-hidden />
    );
  }
  if (lower.includes("wi-fi") || lower.includes("wifi")) {
    return <Wifi className="h-3.5 w-3.5 shrink-0 text-[#B86E08]" aria-hidden />;
  }
  return (
    <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-[#B86E08]" aria-hidden />
  );
}

function cleanHostname(rawUrl: string): string {
  try {
    return new URL(rawUrl).hostname.replace(/^www\./, "");
  } catch {
    return rawUrl;
  }
}

function conciseHoursHeadline(hours: string | null): string {
  if (!hours) return "Check website";
  const firstSegment = hours.split(";")[0]?.trim() || hours;
  return firstSegment.length <= 28 ? firstSegment : "See schedule below";
}

function conciseAdmissionHeadline(admission: string | null): string {
  if (!admission) return "See website";
  if (admission.length <= 36) return admission;
  return admission.replace(/^Standard\s+/i, "");
}

function conciseHoursSubtext(
  hours: string | null,
  daysSummary: string | null
): string | null {
  if (hours && hours.includes(";")) {
    return daysSummary
      ? `${daysSummary} · weekend hours vary`
      : "Weekend hours vary";
  }
  return daysSummary;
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
  const verifiedDate = formatVerificationDate(profile.lastVerified);
  const mapsUrl = buildGoogleMapsUrl(profile);
  const isOutdoor = profile.setting?.toLowerCase() === "outdoor";
  const openDaySet = new Set(profile.daysOpen);
  const hasPhoto = Boolean(profile.featuredImage);

  const fullAddressLine = [
    profile.address,
    profile.borough || "Manhattan",
    profile.zipCode ? `NY ${profile.zipCode}` : "NY",
  ]
    .filter(Boolean)
    .join(", ");

  const distinctLocationName =
    profile.locationName &&
    profile.locationName.toLowerCase() !== profile.name.toLowerCase() &&
    profile.locationName.toLowerCase() !==
      (profile.neighborhood ?? "").toLowerCase()
      ? profile.locationName
      : null;

  return (
    <div className="mx-auto max-w-6xl px-4 pb-6 pt-5 sm:px-6 sm:pt-7">
      {/* Breadcrumb bar */}
      <div className="mb-5 flex flex-wrap items-center justify-between gap-2">
        <Link
          href="/organizations"
          className="inline-flex items-center gap-1.5 rounded-full border border-[#E8E1D5] bg-white px-3.5 py-1.5 text-xs font-bold text-[#1D2B4B] transition-colors hover:border-[#D0C5B2] hover:bg-[#FAF7F2]"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden />
          <span>All organizations</span>
        </Link>

        <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-[#5A5466]">
          {profile.neighborhood && (
            <span className="inline-flex items-center gap-1">
              <MapPin className="h-3.5 w-3.5 text-[#B86E08]" aria-hidden />
              {profile.neighborhood}
            </span>
          )}
          {profile.venueType && (
            <>
              <span aria-hidden className="text-[#D0C5B2]">
                ·
              </span>
              <span>{profile.venueType}</span>
            </>
          )}
        </div>
      </div>

      {/* HERO SECTION: Photo-backed split hero vs. intentional editorial crest hero */}
      {hasPhoto ? (
        <header className="overflow-hidden rounded-3xl border border-[#E8E1D5] bg-white shadow-[0_12px_36px_rgba(29,43,75,0.07)]">
          <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1.08fr)_minmax(0,0.92fr)]">
            {/* Hero Photo: top on mobile, right column on desktop */}
            <div className="relative h-60 w-full bg-[#EFE9DF] sm:h-72 lg:order-2 lg:h-auto lg:min-h-[360px]">
              <Image
                src={profile.featuredImage!}
                alt={profile.featuredImageAlt ?? profile.name}
                fill
                priority
                className="object-cover"
                sizes="(max-width: 1024px) 100vw, 48vw"
              />
              <div
                aria-hidden
                className="pointer-events-none absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-[#1D2B4B]/45 via-[#1D2B4B]/10 to-transparent"
              />
              <div className="absolute bottom-3.5 left-3.5 right-3.5 flex flex-wrap items-center justify-between gap-2">
                {profile.setting && (
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-white/95 px-3 py-1 text-xs font-bold text-[#1D2B4B] shadow-sm backdrop-blur-sm">
                    {isOutdoor ? (
                      <Sun className="h-3.5 w-3.5 text-[#D9820B]" aria-hidden />
                    ) : (
                      <Building2
                        className="h-3.5 w-3.5 text-[#1D2B4B]"
                        aria-hidden
                      />
                    )}
                    {profile.setting}
                    {profile.venueType ? ` · ${profile.venueType}` : ""}
                  </span>
                )}
              </div>
            </div>

            {/* Hero Details */}
            <div
              className="relative flex flex-col justify-between p-5 sm:p-7 lg:order-1 lg:p-8"
              style={{
                backgroundImage:
                  "radial-gradient(ellipse 75% 75% at 0% 0%, rgba(246, 179, 70, 0.13), transparent 62%)",
              }}
            >
              <div>
                {/* Crisp white logo plaque */}
                {profile.logoUrl && (
                  <div className="mb-4 flex flex-wrap items-center gap-3">
                    <div className="inline-flex h-14 max-w-[220px] items-center justify-center rounded-2xl border border-[#E8E1D5] bg-white px-3.5 py-2 shadow-[0_3px_12px_rgba(29,43,75,0.06)] sm:h-16 sm:max-w-[240px] sm:px-4">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={profile.logoUrl}
                        alt={profile.logoAlt ?? `${profile.name} logo`}
                        className="max-h-full w-auto max-w-full object-contain"
                      />
                    </div>
                    {profile.logoCaption && (
                      <span className="text-xs font-semibold text-[#6B6578]">
                        {profile.logoCaption}
                      </span>
                    )}
                  </div>
                )}

                {/* Category pills */}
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
                  {profile.organizationType && (
                    <span className="inline-flex rounded-full border border-[#E8E1D5] bg-[#FAF7F2] px-2.5 py-0.5 text-[11px] font-semibold text-[#5A5466]">
                      {profile.organizationType}
                    </span>
                  )}
                </div>

                <h1 className="mt-3 font-heading text-2xl font-extrabold leading-[1.12] tracking-tight text-[#1D2B4B] sm:text-3xl lg:text-[2.2rem]">
                  {profile.name}
                </h1>

                <p className="mt-3 text-[15px] leading-relaxed text-[#5A5466] sm:text-base">
                  {profile.description}
                </p>

                {profile.crossStreets && (
                  <p className="mt-3.5 inline-flex items-center gap-1.5 text-sm font-semibold text-[#1D2B4B]">
                    <MapPin
                      className="h-4 w-4 shrink-0 text-[#B86E08]"
                      aria-hidden
                    />
                    <span>
                      {profile.address}
                      <span className="font-normal text-[#5A5466]">
                        {" "}
                        ({profile.crossStreets})
                      </span>
                    </span>
                  </p>
                )}
              </div>

              {/* Primary CTAs */}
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

                {profile.hoursUrl ? (
                  <a
                    href={profile.hoursUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center justify-center gap-1.5 rounded-full border border-[#DDD6CA] bg-[#FAF7F2] px-4 py-2.5 text-sm font-bold text-[#1D2B4B] transition-colors hover:border-[#C5BBA8] hover:bg-[#F3ECE0]"
                  >
                    <Clock className="h-4 w-4 text-[#6B6578]" aria-hidden />
                    <span>Hours &amp; Visitor Info</span>
                    <ArrowUpRight className="h-3.5 w-3.5 text-[#6B6578]" aria-hidden />
                  </a>
                ) : mapsUrl ? (
                  <a
                    href={mapsUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center justify-center gap-1.5 rounded-full border border-[#DDD6CA] bg-[#FAF7F2] px-4 py-2.5 text-sm font-bold text-[#1D2B4B] transition-colors hover:border-[#C5BBA8] hover:bg-[#F3ECE0]"
                  >
                    <Navigation className="h-4 w-4 text-[#6B6578]" aria-hidden />
                    <span>Directions</span>
                    <ArrowUpRight className="h-3.5 w-3.5 text-[#6B6578]" aria-hidden />
                  </a>
                ) : null}
              </div>
            </div>
          </div>
        </header>
      ) : (
        <header
          className="relative overflow-hidden rounded-3xl border border-[#E8E1D5] bg-white shadow-[0_12px_36px_rgba(29,43,75,0.07)]"
          style={{
            backgroundImage:
              "radial-gradient(ellipse 65% 85% at 96% 0%, rgba(246, 179, 70, 0.16), transparent 62%), radial-gradient(ellipse 50% 60% at 0% 100%, rgba(29, 43, 75, 0.04), transparent 55%)",
          }}
        >
          {/* Warm gold-to-navy top editorial accent bar */}
          <div
            aria-hidden
            className="absolute inset-x-0 top-0 h-1.5 bg-gradient-to-r from-[#F6B346] via-[#F6B346]/75 to-[#1D2B4B]/25"
          />

          <div className="grid grid-cols-1 gap-6 p-5 pt-7 sm:p-7 sm:pt-8 md:grid-cols-[minmax(0,1fr)_272px] md:items-center lg:gap-10 lg:p-9">
            {/* Left: Main org overview */}
            <div className="order-2 md:order-1">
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
                {profile.organizationType && (
                  <span className="inline-flex rounded-full border border-[#E8E1D5] bg-[#FAF7F2] px-2.5 py-0.5 text-[11px] font-semibold text-[#5A5466]">
                    {profile.organizationType}
                  </span>
                )}
              </div>

              <h1 className="mt-3 font-heading text-2xl font-extrabold leading-[1.12] tracking-tight text-[#1D2B4B] sm:text-3xl lg:text-[2.25rem]">
                {profile.name}
              </h1>

              <p className="mt-3 max-w-2xl text-[15px] leading-relaxed text-[#5A5466] sm:text-base">
                {profile.description}
              </p>

              {profile.address && (
                <p className="mt-3.5 inline-flex items-center gap-1.5 text-sm font-semibold text-[#1D2B4B]">
                  <MapPin
                    className="h-4 w-4 shrink-0 text-[#B86E08]"
                    aria-hidden
                  />
                  <span>
                    {profile.address}
                    {profile.crossStreets && (
                      <span className="font-normal text-[#5A5466]">
                        {" "}
                        ({profile.crossStreets})
                      </span>
                    )}
                  </span>
                </p>
              )}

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

                {profile.hoursUrl && (
                  <a
                    href={profile.hoursUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center justify-center gap-1.5 rounded-full border border-[#DDD6CA] bg-[#FAF7F2] px-4 py-2.5 text-sm font-bold text-[#1D2B4B] transition-colors hover:border-[#C5BBA8] hover:bg-[#F3ECE0]"
                  >
                    <Clock className="h-4 w-4 text-[#6B6578]" aria-hidden />
                    <span>Hours &amp; Visitor Info</span>
                    <ArrowUpRight className="h-3.5 w-3.5 text-[#6B6578]" aria-hidden />
                  </a>
                )}
              </div>
            </div>

            {/* Right (top on mobile): Intentional architectural logo crest panel */}
            <div className="order-1 md:order-2">
              <div className="flex flex-col items-center justify-center rounded-2xl border border-[#EAE2D6] bg-[#FAF7F2]/90 p-5 text-center sm:p-6">
                {profile.logoUrl && (
                  <div className="flex h-24 w-full items-center justify-center rounded-xl border border-[#E8E1D5] bg-white px-5 py-4 shadow-[0_4px_16px_rgba(29,43,75,0.06)] sm:h-28">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={profile.logoUrl}
                      alt={profile.logoAlt ?? `${profile.name} logo`}
                      className="max-h-full w-auto max-w-full object-contain"
                    />
                  </div>
                )}

                <div className="mt-3.5 flex flex-wrap items-center justify-center gap-1.5">
                  {profile.venueType && (
                    <span className="inline-flex items-center gap-1 rounded-full border border-[#E8E1D5] bg-white px-2.5 py-1 text-[11px] font-bold text-[#1D2B4B]">
                      <Building2
                        className="h-3 w-3 text-[#B86E08]"
                        aria-hidden
                      />
                      {profile.venueType}
                    </span>
                  )}
                  {profile.setting && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-[#FFF2D6] px-2.5 py-1 text-[11px] font-bold text-[#7A4B2A]">
                      {profile.setting}
                    </span>
                  )}
                </div>
              </div>
            </div>
          </div>
        </header>
      )}

      {/* AT-A-GLANCE QUICK FACTS STRIP */}
      <section
        aria-label="At-a-glance details"
        className="mt-5 grid grid-cols-2 gap-3 lg:grid-cols-4"
      >
        <div className="rounded-2xl border border-[#E8E1D5] bg-white p-4 shadow-[0_2px_10px_rgba(29,43,75,0.03)]">
          <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.12em] text-[#B86E08]">
            <Ticket className="h-3.5 w-3.5" aria-hidden />
            <span>Admission</span>
          </div>
          <p className="mt-1.5 font-heading text-sm font-extrabold leading-snug text-[#1D2B4B] sm:text-[15px]">
            {conciseAdmissionHeadline(profile.admission)}
          </p>
          {profile.costStructure && (
            <p className="mt-1 text-xs font-medium text-[#5A5466]">
              {profile.costStructure === "Free"
                ? "Free public access"
                : `Priced per ${profile.costStructure.toLowerCase()}`}
            </p>
          )}
        </div>

        <div className="rounded-2xl border border-[#E8E1D5] bg-white p-4 shadow-[0_2px_10px_rgba(29,43,75,0.03)]">
          <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.12em] text-[#B86E08]">
            <Users className="h-3.5 w-3.5" aria-hidden />
            <span>Ages</span>
          </div>
          <p className="mt-1.5 font-heading text-sm font-extrabold leading-snug text-[#1D2B4B] sm:text-[15px]">
            {ageRange}
          </p>
          <p className="mt-1 text-xs font-medium text-[#5A5466]">
            {profile.minimumAge !== null || profile.maximumAge !== null
              ? "Recommended age group"
              : "Family-friendly space"}
          </p>
        </div>

        <div className="rounded-2xl border border-[#E8E1D5] bg-white p-4 shadow-[0_2px_10px_rgba(29,43,75,0.03)]">
          <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.12em] text-[#B86E08]">
            <Clock className="h-3.5 w-3.5" aria-hidden />
            <span>Hours</span>
          </div>
          <p className="mt-1.5 font-heading text-sm font-extrabold leading-snug text-[#1D2B4B] sm:text-[15px]">
            {conciseHoursHeadline(profile.hoursOfOperation)}
          </p>
          {conciseHoursSubtext(profile.hoursOfOperation, daysOpenSummary) && (
            <p className="mt-1 text-xs font-medium text-[#5A5466]">
              {conciseHoursSubtext(profile.hoursOfOperation, daysOpenSummary)}
            </p>
          )}
        </div>

        <div className="rounded-2xl border border-[#E8E1D5] bg-white p-4 shadow-[0_2px_10px_rgba(29,43,75,0.03)]">
          <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.12em] text-[#B86E08]">
            <CalendarCheck className="h-3.5 w-3.5" aria-hidden />
            <span>Entry &amp; Setting</span>
          </div>
          <p className="mt-1.5 font-heading text-sm font-extrabold leading-snug text-[#1D2B4B] sm:text-[15px]">
            {profile.reservationRequired ?? profile.venueType ?? "Active"}
          </p>
          {profile.setting && (
            <p className="mt-1 text-xs font-medium text-[#5A5466]">
              {profile.setting}
              {profile.venueType ? ` · ${profile.venueType}` : ""}
            </p>
          )}
        </div>
      </section>

      {/* MAIN TWO-COLUMN CONTENT */}
      <div className="mt-7 grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1.55fr)_minmax(0,1fr)] lg:items-start lg:gap-8">
        {/* LEFT COLUMN */}
        <div className="space-y-6">
          {/* Good to Know / Parent Notes Callout */}
          {(profile.notes || profile.locationNotes) && (
            <section
              aria-label="Good to know"
              className="rounded-2xl border border-[#F6B346]/50 bg-[#FFF9EE] p-5 shadow-[0_4px_16px_rgba(246,179,70,0.08)]"
            >
              <div className="flex items-start gap-3">
                <div
                  aria-hidden
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#FFE8C2] text-[#7A4B2A]"
                >
                  <Info className="h-4 w-4" />
                </div>
                <div className="min-w-0">
                  <h2 className="font-heading text-sm font-extrabold uppercase tracking-[0.1em] text-[#7A4B2A]">
                    Good to Know
                  </h2>
                  {profile.notes && (
                    <p className="mt-1 text-sm leading-relaxed text-[#3F374C]">
                      {profile.notes}
                    </p>
                  )}
                  {profile.locationNotes && (
                    <p className="mt-1.5 text-sm leading-relaxed text-[#5A5466]">
                      {profile.locationNotes}
                    </p>
                  )}
                </div>
              </div>
            </section>
          )}

          {/* What's Offered: Activity Types, Categories, Subcategories, Seasonal */}
          <section className="rounded-2xl border border-[#E8E1D5] bg-white p-5 shadow-[0_4px_18px_rgba(29,43,75,0.04)] sm:p-6">
            <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#B86E08]">
              Overview
            </p>
            <h2 className="mt-0.5 font-heading text-lg font-extrabold tracking-tight text-[#1D2B4B] sm:text-xl">
              What You&apos;ll Find Here
            </h2>

            <div className="mt-4 space-y-5">
              {/* Activity Types */}
              {profile.activityTypes.length > 0 && (
                <div>
                  <h3 className="text-xs font-bold uppercase tracking-wider text-[#6B6578]">
                    Activity Types
                  </h3>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {profile.activityTypes.map((type) => (
                      <span
                        key={type}
                        className="inline-flex items-center gap-1.5 rounded-full border border-[#DDD6CA] bg-[#FAF7F2] px-3 py-1 text-xs font-bold text-[#1D2B4B]"
                      >
                        <Tag className="h-3 w-3 text-[#B86E08]" aria-hidden />
                        {type}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {/* Categories & Subcategories */}
              {(profile.categories.length > 0 ||
                profile.subcategories.length > 0) && (
                <div>
                  <h3 className="text-xs font-bold uppercase tracking-wider text-[#6B6578]">
                    Categories &amp; Focus Areas
                  </h3>
                  <div className="mt-2 flex flex-wrap gap-2">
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
                    {profile.subcategories.map((sub) => (
                      <span
                        key={sub}
                        className="inline-flex rounded-full border border-[#E8E1D5] bg-white px-3 py-1 text-xs font-semibold text-[#5A5466]"
                      >
                        {sub}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {/* Seasonal Tags */}
              {profile.seasonalTags.length > 0 && (
                <div>
                  <h3 className="text-xs font-bold uppercase tracking-wider text-[#6B6578]">
                    Seasonal Highlights
                  </h3>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {profile.seasonalTags.map((tag) => (
                      <span
                        key={tag}
                        className="inline-flex items-center gap-1.5 rounded-full border border-[#F3DFB8] bg-[#FFF6E5] px-3 py-1 text-xs font-bold text-[#7A4B2A]"
                      >
                        <Sparkles
                          className="h-3 w-3 text-[#D9820B]"
                          aria-hidden
                        />
                        {tag}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {/* Venue Profile Metadata Strip */}
              <div className="grid grid-cols-2 gap-3 border-t border-[#EFE9DF] pt-4 sm:grid-cols-3">
                {profile.venueType && (
                  <div>
                    <div className="text-[11px] font-bold uppercase tracking-wider text-[#8A8494]">
                      Venue Type
                    </div>
                    <div className="mt-0.5 text-sm font-bold text-[#1D2B4B]">
                      {profile.venueType}
                    </div>
                  </div>
                )}
                {profile.organizationType && (
                  <div>
                    <div className="text-[11px] font-bold uppercase tracking-wider text-[#8A8494]">
                      Organization Type
                    </div>
                    <div className="mt-0.5 text-sm font-bold text-[#1D2B4B]">
                      {profile.organizationType}
                    </div>
                  </div>
                )}
                {profile.setting && (
                  <div>
                    <div className="text-[11px] font-bold uppercase tracking-wider text-[#8A8494]">
                      Setting
                    </div>
                    <div className="mt-0.5 text-sm font-bold text-[#1D2B4B]">
                      {profile.setting}
                    </div>
                  </div>
                )}
              </div>
            </div>
          </section>

          {/* Family Features & Accessibility / Amenities */}
          {(profile.kidFriendlyFeatures.length > 0 ||
            profile.amenities.length > 0) && (
            <section className="rounded-2xl border border-[#E8E1D5] bg-white p-5 shadow-[0_4px_18px_rgba(29,43,75,0.04)] sm:p-6">
              <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#B86E08]">
                Family Comfort
              </p>
              <h2 className="mt-0.5 font-heading text-lg font-extrabold tracking-tight text-[#1D2B4B] sm:text-xl">
                Kid-Friendly Features &amp; Amenities
              </h2>

              <div className="mt-4 space-y-5">
                {profile.kidFriendlyFeatures.length > 0 && (
                  <div>
                    <h3 className="text-xs font-bold uppercase tracking-wider text-[#6B6578]">
                      Kid-Friendly Features
                    </h3>
                    <ul className="mt-2.5 flex flex-wrap gap-2">
                      {profile.kidFriendlyFeatures.map((feature) => (
                        <li
                          key={feature}
                          className="inline-flex items-center gap-1.5 rounded-xl border border-[#F3DFB8] bg-[#FFF8EB] px-3 py-1.5 text-xs font-bold text-[#6E4514]"
                        >
                          <Sparkles
                            className="h-3.5 w-3.5 shrink-0 text-[#D9820B]"
                            aria-hidden
                          />
                          <span>{feature}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {profile.amenities.length > 0 && (
                  <div>
                    <h3 className="text-xs font-bold uppercase tracking-wider text-[#6B6578]">
                      Accessibility &amp; Amenities
                    </h3>
                    <ul className="mt-2.5 grid grid-cols-1 gap-2 sm:grid-cols-2">
                      {profile.amenities.map((amenity) => (
                        <li
                          key={amenity}
                          className="flex items-center gap-2 rounded-xl border border-[#E8E1D5] bg-[#FAF7F2] px-3 py-2 text-xs font-semibold text-[#1D2B4B]"
                        >
                          <AmenityIcon label={amenity} />
                          <span>{amenity}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            </section>
          )}

          {/* Linked Activities / Exhibits from src/data/activities.json */}
          <OrganizationActivitiesSection
            organizationName={profile.name}
            afterschool={linkedActivities.afterschool}
            programs={linkedActivities.programs}
          />
        </div>

        {/* RIGHT COLUMN: Sticky Plan Your Visit + Location & Contact Sidebar */}
        <aside className="space-y-5 lg:sticky lg:top-24">
          {/* Plan Your Visit Card */}
          <section className="rounded-2xl border border-[#E8E1D5] bg-white p-5 shadow-[0_4px_18px_rgba(29,43,75,0.04)] sm:p-6">
            <h2 className="font-heading text-base font-extrabold tracking-tight text-[#1D2B4B]">
              Plan Your Visit
            </h2>

            {/* Days Open 7-day strip */}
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
                  className="mt-2 grid grid-cols-7 gap-1"
                  aria-label={`Open ${profile.daysOpen.join(", ")}`}
                >
                  {DAY_LABELS.map(({ full, short }) => {
                    const isOpen = openDaySet.has(full);
                    return (
                      <div
                        key={full}
                        title={isOpen ? `${full}: Open` : `${full}: Closed`}
                        className={`flex flex-col items-center justify-center rounded-lg py-1.5 text-[11px] font-bold ${
                          isOpen
                            ? "bg-[#1D2B4B] text-white"
                            : "border border-[#ECE6DC] bg-[#FAF7F2] text-[#A49DAC]"
                        }`}
                      >
                        <span>{short}</span>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Hours of Operation */}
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
                    Note: {profile.hoursNotes}
                  </p>
                )}
                {profile.hoursUrl && (
                  <a
                    href={profile.hoursUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-2 inline-flex items-center gap-1 text-xs font-bold text-[#3B6EA5] transition-colors hover:text-[#1D2B4B] hover:underline"
                  >
                    <span>Official hours &amp; schedule</span>
                    <ArrowUpRight className="h-3.5 w-3.5" aria-hidden />
                  </a>
                )}
              </div>
            )}

            {/* Admission & Reservations */}
            <div className="mt-4 border-t border-[#EFE9DF] pt-4 space-y-3">
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#6B6578]">
                    <Ticket
                      className="h-3.5 w-3.5 text-[#B86E08]"
                      aria-hidden
                    />
                    <span>Admission</span>
                  </span>
                  {profile.costStructure && (
                    <span className="rounded-full bg-[#FAF7F2] px-2.5 py-0.5 text-[11px] font-bold text-[#5A5466] border border-[#E8E1D5]">
                      {profile.costStructure}
                    </span>
                  )}
                </div>
                {profile.admission && (
                  <p className="mt-1.5 text-sm font-bold leading-snug text-[#1D2B4B]">
                    {profile.admission}
                  </p>
                )}
                {profile.admissionNotes && (
                  <p className="mt-1.5 rounded-xl border border-[#EFE9DF] bg-[#FAF7F2] px-3 py-2 text-xs leading-relaxed text-[#5A5466]">
                    {profile.admissionNotes}
                  </p>
                )}
              </div>

              {profile.reservationRequired && (
                <div className="flex items-center justify-between gap-3 rounded-xl border border-[#EFE9DF] bg-[#FDFBF7] px-3 py-2.5">
                  <span className="flex items-center gap-1.5 text-xs font-bold text-[#5A5466]">
                    <Calendar
                      className="h-3.5 w-3.5 text-[#B86E08]"
                      aria-hidden
                    />
                    <span>Reservations</span>
                  </span>
                  <span className="text-right text-xs font-extrabold text-[#1D2B4B]">
                    {profile.reservationRequired}
                  </span>
                </div>
              )}
            </div>
          </section>

          {/* Location & Contact Card */}
          <section className="rounded-2xl border border-[#E8E1D5] bg-white p-5 shadow-[0_4px_18px_rgba(29,43,75,0.04)] sm:p-6">
            <h2 className="font-heading text-base font-extrabold tracking-tight text-[#1D2B4B]">
              Location &amp; Contact
            </h2>

            <div className="mt-4 space-y-3.5">
              {/* Address block */}
              {profile.address && (
                <div className="flex items-start gap-2.5">
                  <MapPin
                    className="mt-0.5 h-4 w-4 shrink-0 text-[#B86E08]"
                    aria-hidden
                  />
                  <div className="min-w-0">
                    {distinctLocationName && (
                      <p className="text-xs font-bold uppercase tracking-wider text-[#6B6578]">
                        {distinctLocationName}
                      </p>
                    )}
                    <p className="text-sm font-bold leading-snug text-[#1D2B4B]">
                      {profile.address}
                    </p>
                    <p className="text-xs text-[#5A5466]">
                      {[
                        profile.neighborhood,
                        profile.borough,
                        profile.zipCode ? `NY ${profile.zipCode}` : null,
                      ]
                        .filter(Boolean)
                        .join(" · ")}
                    </p>
                    {profile.crossStreets && (
                      <p className="mt-1 inline-flex rounded-full bg-[#FAF7F2] px-2.5 py-0.5 text-[11px] font-semibold text-[#5A5466] border border-[#E8E1D5]">
                        Near {profile.crossStreets}
                      </p>
                    )}
                  </div>
                </div>
              )}

              {mapsUrl && (
                <a
                  href={mapsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={`Open ${fullAddressLine} in Google Maps`}
                  className="inline-flex w-full items-center justify-center gap-1.5 rounded-full border border-[#DDD6CA] bg-[#FAF7F2] px-4 py-2 text-xs font-bold text-[#1D2B4B] transition-colors hover:border-[#C5BBA8] hover:bg-[#F3ECE0]"
                >
                  <Navigation className="h-3.5 w-3.5 text-[#B86E08]" aria-hidden />
                  <span>Open in Google Maps</span>
                  <ArrowUpRight className="h-3.5 w-3.5 text-[#6B6578]" aria-hidden />
                </a>
              )}

              {/* Contact links */}
              {(profile.phone || profile.contactEmail || profile.website) && (
                <div className="space-y-2.5 border-t border-[#EFE9DF] pt-3.5 text-sm">
                  {profile.phone && (
                    <a
                      href={`tel:${profile.phone.replace(/[^\d+]/g, "")}`}
                      className="flex items-center gap-2.5 font-semibold text-[#1D2B4B] transition-colors hover:text-[#B86E08]"
                    >
                      <Phone
                        className="h-4 w-4 shrink-0 text-[#6B6578]"
                        aria-hidden
                      />
                      <span>{profile.phone}</span>
                    </a>
                  )}

                  {profile.contactEmail && (
                    <a
                      href={`mailto:${profile.contactEmail}`}
                      className="flex items-center gap-2.5 font-semibold text-[#1D2B4B] transition-colors hover:text-[#B86E08]"
                    >
                      <Mail
                        className="h-4 w-4 shrink-0 text-[#6B6578]"
                        aria-hidden
                      />
                      <span className="truncate">{profile.contactEmail}</span>
                    </a>
                  )}

                  {profile.website && (
                    <a
                      href={profile.website}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center gap-2.5 font-semibold text-[#3B6EA5] transition-colors hover:text-[#1D2B4B] hover:underline"
                    >
                      <Globe
                        className="h-4 w-4 shrink-0 text-[#6B6578]"
                        aria-hidden
                      />
                      <span className="truncate">
                        {cleanHostname(profile.website)}
                      </span>
                      <ExternalLink
                        className="h-3.5 w-3.5 shrink-0"
                        aria-hidden
                      />
                    </a>
                  )}
                </div>
              )}
            </div>
          </section>

          {/* Verification & Official Sources */}
          <section className="rounded-2xl border border-[#EAE2D6] bg-[#FAF7F2] px-4 py-3.5 text-xs text-[#5A5466]">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 font-bold text-[#1D2B4B]">
                <ShieldCheck className="h-3.5 w-3.5 text-[#2F6B66]" aria-hidden />
                <span>{profile.status ?? "Active"} listing</span>
              </span>
              {verifiedDate && (
                <span className="text-[11px] font-medium text-[#6B6578]">
                  Verified {verifiedDate}
                </span>
              )}
            </div>

            {profile.sourceUrls.length > 0 && (
              <div className="mt-2.5 border-t border-[#E8E1D5] pt-2.5">
                <p className="text-[10.5px] font-bold uppercase tracking-wider text-[#8A8494]">
                  Official Sources
                </p>
                <ul className="mt-1.5 space-y-1">
                  {profile.sourceUrls.map((src) => (
                    <li key={src}>
                      <a
                        href={src}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex max-w-full items-center gap-1 text-[11.5px] font-semibold text-[#3B6EA5] transition-colors hover:text-[#1D2B4B] hover:underline"
                      >
                        <span className="truncate">
                          {formatSourceUrlLabel(src)}
                        </span>
                        <ArrowUpRight
                          className="h-3 w-3 shrink-0"
                          aria-hidden
                        />
                      </a>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </section>
        </aside>
      </div>

      {/* EXPLORE OTHER ORGANIZATIONS */}
      {otherOrganizations.length > 0 && (
        <section className="mt-12 border-t border-[#E8E1D5] pt-8">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#B86E08]">
                Keep Exploring
              </p>
              <h2 className="mt-0.5 font-heading text-xl font-extrabold tracking-tight text-[#1D2B4B]">
                More Upper West Side Places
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
            {otherOrganizations.map((org) => (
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
