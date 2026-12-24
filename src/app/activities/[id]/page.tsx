import { notFound } from "next/navigation";
import Link from "next/link";
import {
  getActivityById,
  getEnrichedActivities,
  formatAgeRange,
  formatTime,
  CATEGORY_ICONS,
  resolveActivityImage,
  safeExternalUrl,
} from "@/lib/data";
import {
  resolveSessionOccurrenceDay,
  sessionCalendarDay,
  sessionDateLabel,
  sessionStartTimeMinutes,
} from "@/lib/session-display";
import { parseDaysOfWeek } from "@/lib/taxonomy";
import {
  getCategoryPillStyle,
  normalizePrimaryCategory,
} from "@/lib/taxonomy";
import { ORGANIZATION_PAGES_ENABLED } from "@/lib/feature-flags";
import { getOrganizationProfileForActivity } from "@/lib/organization-profiles";
import {
  MapPin,
  Clock,
  Calendar,
  ExternalLink,
  ArrowUpRight,
  ArrowLeft,
  ArrowRight,
  Building2,
  Info,
  Tag,
} from "lucide-react";
import BackNavLink from "@/components/BackNavLink";
import OrgLogoMark from "@/components/OrgLogoMark";

interface Props {
  params: Promise<{ id: string }>;
}

export async function generateStaticParams() {
  const activities = getEnrichedActivities();
  return activities.map((a) => ({ id: a["Activity ID"] }));
}

export default async function ActivityDetailPage({ params }: Props) {
  const { id } = await params;
  const activity = getActivityById(id);

  if (!activity) notFound();

  const category =
    normalizePrimaryCategory(activity["Primary Category"]) ??
    activity["Primary Category"] ??
    "";
  const pillStyle = getCategoryPillStyle(category);
  const icon = CATEGORY_ICONS[category] ?? "🎯";
  const ageRange = formatAgeRange(activity["Age Minimum"], activity["Age Maximum"]);

  const { src: imgSrc, isLogo, textFallback } = resolveActivityImage(activity);
  const registrationUrl = safeExternalUrl(activity["Registration URL"]);
  const sourceUrl = safeExternalUrl(activity["Source URL"]);
  const locationWebsite = safeExternalUrl(activity.location?.["Website"]);
  const organizationProfile = ORGANIZATION_PAGES_ENABLED
    ? getOrganizationProfileForActivity(activity)
    : undefined;

  // Deduped notes for page bottom (not repeated on each session block).
  const detailNotes = (() => {
    const seen = new Set<string>();
    const notes: string[] = [];
    const push = (raw: string | null | undefined) => {
      const note = raw?.trim();
      if (!note || seen.has(note)) return;
      seen.add(note);
      notes.push(note);
    };
    push(activity["Notes"]);
    for (const session of activity.sessions ?? []) {
      push(session["Notes"]);
    }
    return notes;
  })();

  return (
    <div className="max-w-4xl mx-auto px-4 py-8">
      {/* Back */}
      <BackNavLink
        href="/activities"
        className="mb-6 inline-flex items-center gap-1.5 text-sm text-gray-500 hover:text-gray-700"
      >
        <ArrowLeft className="h-4 w-4" />
        Back
      </BackNavLink>

      {/* Hero image */}
      <div
        className={`relative h-64 md:h-80 rounded-2xl overflow-hidden mb-6 ${
          isLogo || textFallback
            ? "bg-white border border-[#E5DFD5]"
            : "bg-gray-100"
        }`}
      >
        <OrgLogoMark
          src={imgSrc}
          alt={
            activity.organization?.["Organization Name"] ??
            activity["Activity Name"]
          }
          textFallback={textFallback}
          isLogo={isLogo}
          className={
            isLogo
              ? "w-full h-full object-contain p-10"
              : "w-full h-full object-cover"
          }
          textClassName="text-2xl md:text-3xl px-8"
        />
        {category && (
          <span
            className="absolute top-4 left-4 px-3 py-1.5 rounded-full text-sm font-semibold"
            style={{
              backgroundColor: pillStyle.background,
              color: pillStyle.color,
            }}
          >
            {icon} {category}
          </span>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
        {/* Main content */}
        <div className="md:col-span-2">
          {organizationProfile ? (
            <div className="mb-2">
              <Link
                href={`/organizations/${organizationProfile.slug}`}
                className="inline-flex items-center gap-1.5 rounded-full border border-[#E8E1D5] bg-[#FAF7F2] px-3 py-1 text-xs font-bold text-[#1D2B4B] transition-colors hover:border-[#F6B346] hover:bg-[#FFF6E5]"
              >
                <Building2 className="h-3.5 w-3.5 text-[#B86E08]" aria-hidden />
                <span>
                  {activity.organization?.["Organization Name"] ??
                    organizationProfile.name}
                </span>
                <ArrowRight className="h-3.5 w-3.5 text-[#B86E08]" aria-hidden />
              </Link>
            </div>
          ) : (
            <div className="mb-1 text-sm text-gray-500 font-medium">
              {activity.organization?.["Organization Name"]}
            </div>
          )}
          <h1 className="text-3xl font-bold text-gray-900 mb-4">
            {activity["Activity Name"]}
          </h1>

          {activity["Description"] && (
            <p className="text-gray-600 leading-relaxed mb-6">
              {activity["Description"]}
            </p>
          )}

          {/* Tags */}
          <div className="flex flex-wrap gap-2 mb-8">
            {activity["Activity Type"] && (
              <span className="flex items-center gap-1 px-3 py-1 bg-gray-100 text-gray-700 rounded-full text-sm">
                <Tag className="w-3.5 h-3.5" />
                {activity["Activity Type"]}
              </span>
            )}
            {activity["Schedule Pattern"] && (
              <span className="px-3 py-1 bg-gray-100 text-gray-700 rounded-full text-sm">
                {activity["Schedule Pattern"]}
              </span>
            )}
            {activity["Setting"] && (
              <span className="px-3 py-1 bg-gray-100 text-gray-700 rounded-full text-sm">
                {activity["Setting"]}
              </span>
            )}
            {activity["Seasonal Tags"] && (
              <span className="px-3 py-1 bg-amber-100 text-amber-700 rounded-full text-sm">
                🍂 {activity["Seasonal Tags"]}
              </span>
            )}
          </div>

          {/* Upcoming sessions */}
          {(() => {
            const upcomingSessions = (activity.sessions ?? []).filter(
              (session) => {
                if (resolveSessionOccurrenceDay(session)) return true;
                const hasSchedule =
                  sessionCalendarDay(session) != null ||
                  parseDaysOfWeek(session["Days of the Week"]).length > 0;
                return !hasSchedule;
              }
            );
            if (upcomingSessions.length === 0) return null;
            return (
            <div className="mb-8">
              <h2 className="text-lg font-bold text-gray-900 mb-3">
                Upcoming Sessions
              </h2>
              <div className="space-y-3">
                {[...upcomingSessions]
                  .sort((a, b) => {
                    const dayA = resolveSessionOccurrenceDay(a);
                    const dayB = resolveSessionOccurrenceDay(b);
                    const keyA = dayA
                      ? dayA.year * 10000 + (dayA.month + 1) * 100 + dayA.day
                      : Number.MAX_SAFE_INTEGER;
                    const keyB = dayB
                      ? dayB.year * 10000 + (dayB.month + 1) * 100 + dayB.day
                      : Number.MAX_SAFE_INTEGER;
                    if (keyA !== keyB) return keyA - keyB;
                    return (
                      (sessionStartTimeMinutes(a["Start Time"]) ?? 0) -
                      (sessionStartTimeMinutes(b["Start Time"]) ?? 0)
                    );
                  })
                  .map((session) => {
                  const dateLabel = sessionDateLabel(session);
                  return (
                    <div
                      key={session["Session ID"]}
                      className="flex items-center justify-between gap-3 p-4 rounded-xl border border-gray-200 bg-white"
                    >
                      <div className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1 text-sm">
                        {dateLabel && (
                          <span className="flex items-center gap-1.5 text-gray-700">
                            <Calendar className="w-4 h-4 shrink-0 text-gray-400" />
                            {dateLabel}
                          </span>
                        )}
                        {session["Start Time"] && (
                          <span className="flex items-center gap-1.5 text-gray-700">
                            <Clock className="w-4 h-4 shrink-0 text-gray-400" />
                            {formatTime(session["Start Time"])}
                            {session["End Time"] &&
                              ` – ${formatTime(session["End Time"])}`}
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
            );
          })()}

          {/* Notes — page bottom only (not repeated per session) */}
          {detailNotes.length > 0 && (
            <div className="flex flex-wrap gap-2" aria-label="Notes">
              {detailNotes.map((note) => (
                <span
                  key={note}
                  className="inline-flex max-w-full items-start gap-1.5 rounded-2xl border border-[#E8E1D5] bg-[#F8F5F0] px-3 py-1.5 text-[12.5px] font-medium leading-snug text-[#5A5466]"
                >
                  <Info
                    className="mt-0.5 h-3.5 w-3.5 flex-shrink-0 text-[#8A8094]"
                    aria-hidden
                  />
                  <span className="break-words">{note}</span>
                </span>
              ))}
            </div>
          )}
        </div>

        {/* Sidebar */}
        <div className="space-y-4">
          {/* Quick info card */}
          <div className="p-5 rounded-2xl border border-gray-200 bg-white space-y-4">
            <h3 className="font-bold text-gray-900 text-sm uppercase tracking-wide">
              Details
            </h3>

            {ageRange && (
              <div>
                <div className="text-xs text-gray-400 mb-0.5">Age Range</div>
                <div className="text-sm font-medium text-gray-900">👦 {ageRange}</div>
              </div>
            )}

            {(activity["Price Minimum"] !== null ||
              activity["Price Maximum"] !== null) && (
              <div>
                <div className="text-xs text-gray-400 mb-0.5">Price</div>
                <div className="text-sm font-medium text-gray-900">
                  {activity["Price Minimum"] === 0 && activity["Price Maximum"] === 0
                    ? "Free"
                    : activity["Price Minimum"] !== null &&
                        activity["Price Maximum"] !== null &&
                        activity["Price Minimum"] === activity["Price Maximum"]
                    ? `$${activity["Price Minimum"]}`
                    : activity["Price Minimum"] !== null && activity["Price Maximum"] !== null
                    ? `$${activity["Price Minimum"]}–$${activity["Price Maximum"]}`
                    : activity["Price Minimum"] !== null
                    ? `From $${activity["Price Minimum"]}`
                    : `Up to $${activity["Price Maximum"]}`}
                </div>
              </div>
            )}

            {activity["Registration Requirement"] && (
              <div>
                <div className="text-xs text-gray-400 mb-0.5">Registration</div>
                <div className="text-sm font-medium text-gray-900">
                  {activity["Registration Requirement"]}
                </div>
              </div>
            )}

            {activity["Drop-Off Allowed"] && (
              <div>
                <div className="text-xs text-gray-400 mb-0.5">Drop-off</div>
                <div className="text-sm font-medium text-gray-900">
                  {activity["Drop-Off Allowed"]}
                </div>
              </div>
            )}

            {registrationUrl && (
              <a
                href={registrationUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center justify-center gap-2 w-full py-2.5 rounded-full text-white text-sm font-semibold hover:opacity-90 transition-opacity"
                style={{ background: "#2d5a3d" }}
              >
                Register / Learn More
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            )}

            {sourceUrl && !registrationUrl && (
              <a
                href={sourceUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center justify-center gap-2 w-full py-2.5 rounded-full text-white text-sm font-semibold hover:opacity-90 transition-opacity"
                style={{ background: "#2d5a3d" }}
              >
                View Details
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            )}
          </div>

          {/* Organization profile card */}
          {organizationProfile && (
            <div className="rounded-2xl border border-[#E8E1D5] bg-[#FAF7F2] p-5 space-y-2.5">
              <h3 className="text-xs font-bold uppercase tracking-wider text-[#5A5466]">
                Organization
              </h3>
              <div className="text-sm font-bold text-[#1D2B4B]">
                {organizationProfile.name}
              </div>
              {organizationProfile.venueType && (
                <p className="text-xs text-[#5A5466]">
                  {organizationProfile.venueType}
                  {organizationProfile.crossStreets
                    ? ` · ${organizationProfile.crossStreets}`
                    : ""}
                </p>
              )}
              <Link
                href={`/organizations/${organizationProfile.slug}`}
                className="inline-flex items-center gap-1.5 text-xs font-bold text-[#1D2B4B] transition-colors hover:text-[#B86E08]"
              >
                <span>View organization page</span>
                <ArrowRight className="h-3.5 w-3.5 text-[#B86E08]" aria-hidden />
              </Link>
            </div>
          )}

          {/* Location card */}
          {activity.location && (
            <div className="p-5 rounded-2xl border border-gray-200 bg-white space-y-3">
              <h3 className="font-bold text-gray-900 text-sm uppercase tracking-wide">
                Location
              </h3>
              <div>
                <div className="text-sm font-semibold text-gray-900 mb-1">
                  {activity.location["Location Name"]}
                </div>
                {activity.location["Street Address"] && (
                  <div className="flex items-start gap-1.5 text-sm text-gray-600">
                    <MapPin className="w-4 h-4 text-gray-400 mt-0.5 flex-shrink-0" />
                    <span>
                      {activity.location["Street Address"]}
                      {activity.location["Neighborhood"] &&
                        `, ${activity.location["Neighborhood"]}`}
                    </span>
                  </div>
                )}
                {activity.location["Zip Code"] && (
                  <div className="text-sm text-gray-500 ml-5.5">
                    NYC {activity.location["Zip Code"]}
                  </div>
                )}
              </div>
              {locationWebsite && (
                <a
                  href={locationWebsite}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-xs text-green-700 hover:text-green-900 font-medium"
                >
                  <span>Website</span>
                  <ArrowUpRight className="w-3.5 h-3.5" aria-hidden />
                </a>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
