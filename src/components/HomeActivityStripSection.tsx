import Link from "next/link";
import {
  ArrowRight,
  Calendar,
  ChevronDown,
  MapPin,
  Users,
} from "lucide-react";
import OrgLogoMark from "@/components/OrgLogoMark";
import SafeFillImage from "@/components/SafeFillImage";
import { formatAgeRange, resolveActivityImage } from "@/lib/data";
import { getOrganizationProfileForActivity } from "@/lib/organization-profiles";
import {
  closedCardStartTimeSummary,
  collectSessionDays,
  formatPriceWithFrequency,
  scopeSessionsForClosedCard,
  sortSessionsByDay,
} from "@/lib/session-display";
import {
  formatDayRange,
  getCategoryPillStyle,
  normalizePrimaryCategory,
  splitSubcategories,
} from "@/lib/taxonomy";
import { safeImageUrl } from "@/lib/url";
import { logoForOrganization } from "@/data/org-logos";
import type { EnrichedActivity } from "@/types";

type Props = {
  title: string;
  seeAllHref: string;
  seeAllLabel?: string;
  activities: EnrichedActivity[];
  emptyLabel: string;
  headingId: string;
  /** Max cards shown on the home strip before See all. */
  previewCount?: number;
  /** Photo cards (mockup) vs compact logo cards. */
  variant?: "default" | "photo";
};

const DAY_SHORT: Record<string, string> = {
  Monday: "Mon",
  Tuesday: "Tue",
  Wednesday: "Wed",
  Thursday: "Thu",
  Friday: "Fri",
  Saturday: "Sat",
  Sunday: "Sun",
};

function orgLabel(activity: EnrichedActivity): string | null {
  return (
    activity.organization?.["Organization Name"]?.trim() ||
    activity["Default Location Name"]?.trim() ||
    null
  );
}

function priceLabel(activity: EnrichedActivity): string | null {
  const sessions = activity.sessions ?? [];
  if (sessions.length === 0) return null;
  const label = formatPriceWithFrequency(sessions);
  return label === "Pricing varies" ? null : label;
}

function displayPrimaryCategory(raw: string | null | undefined): string | null {
  const tokens = splitSubcategories(raw)
    .map((t) => normalizePrimaryCategory(t))
    .filter((t): t is string => Boolean(t));
  if (tokens.length > 0) return tokens[0];
  return normalizePrimaryCategory(raw);
}

function shortDaySummary(days: string[]): string | null {
  const range = formatDayRange(days);
  if (!range) return null;
  return range.replace(
    /\b(Monday|Tuesday|Wednesday|Thursday|Friday|Saturday|Sunday)\b/g,
    (day) => DAY_SHORT[day] ?? day
  );
}

function scheduleLabel(activity: EnrichedActivity): string | null {
  const sessions = sortSessionsByDay(activity.sessions ?? []);
  if (sessions.length === 0) return null;
  const scoped = scopeSessionsForClosedCard(sessions);
  const days = shortDaySummary(scoped.days);
  const { singleStartTime, hasMultipleStartTimes } =
    closedCardStartTimeSummary(scoped.sessions);
  if (days && singleStartTime) return `${days} · ${singleStartTime}`;
  if (days && hasMultipleStartTimes) return days;
  if (days) return days;
  if (singleStartTime) return singleStartTime;
  const allDays = shortDaySummary(collectSessionDays(sessions));
  return allDays;
}

function locationLabel(activity: EnrichedActivity): string | null {
  const crossStreets = activity.location?.["Cross Streets"]?.trim() || "";
  const streetAddress = activity.location?.["Street Address"]?.trim() || "";
  return (
    crossStreets ||
    streetAddress ||
    activity.location?.["Location Name"]?.trim() ||
    activity.location?.["Neighborhood"]?.trim() ||
    activity["Default Location Name"]?.trim() ||
    null
  );
}

/** Organization photo or logo for the top of a home activity card. */
function homeCardTopImage(activity: EnrichedActivity): {
  src: string | null;
  fit: "cover" | "contain";
  alt: string;
  textFallback: string | null;
} {
  const org = orgLabel(activity);
  const profile = getOrganizationProfileForActivity(activity);
  const featured = safeImageUrl(profile?.featuredImage);
  if (featured) {
    return {
      src: featured,
      fit: "cover",
      alt: profile?.featuredImageAlt || org || "Organization image",
      textFallback: org,
    };
  }

  const resolved = resolveActivityImage(activity);
  if (resolved.src && !resolved.isLogo) {
    return {
      src: resolved.src,
      fit: "cover",
      alt: activity["Activity Name"] || org || "Activity image",
      textFallback: org,
    };
  }

  const logo =
    resolved.src ||
    safeImageUrl(profile?.logoUrl) ||
    safeImageUrl(activity.organization?.["Logo URL"]) ||
    safeImageUrl(logoForOrganization(org));
  return {
    src: logo,
    fit: "contain",
    alt: org ? `${org} logo` : "Organization logo",
    textFallback: resolved.textFallback || org,
  };
}

export default function HomeActivityStripSection({
  title,
  seeAllHref,
  seeAllLabel = "See all",
  activities,
  emptyLabel,
  headingId,
  previewCount = 4,
  variant = "default",
}: Props) {
  if (activities.length === 0) return null;

  const visible = activities.slice(0, previewCount);
  const isPhoto = variant === "photo";

  return (
    <section
      className="mx-auto max-w-6xl px-5 md:px-6"
      aria-labelledby={headingId}
    >
      <div className="flex flex-wrap items-end justify-between gap-3">
        <h2
          id={headingId}
          className="font-heading text-[1.65rem] font-extrabold tracking-tight text-[#1D2B4B] sm:text-[1.85rem]"
        >
          {title}
        </h2>
        <Link
          href={seeAllHref}
          className="inline-flex items-center gap-1.5 text-[13px] font-bold text-[#1D2B4B] transition-colors hover:text-[#B85B2D]"
        >
          <span>{seeAllLabel}</span>
          <ArrowRight className="h-3.5 w-3.5" aria-hidden />
        </Link>
      </div>

      {visible.length === 0 ? (
        <p className="mt-5 rounded-2xl border border-dashed border-[#E8E1D5] bg-[#FAF7F2] px-4 py-6 text-sm text-[#5A5466]">
          {emptyLabel}
        </p>
      ) : (
        <ul
          className={`mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2 ${
            isPhoto ? "lg:grid-cols-3" : "lg:grid-cols-4"
          }`}
          aria-label={title}
        >
          {visible.map((activity, index) => {
            const href = `/activities/${activity["Activity ID"]}`;
            const org = orgLabel(activity);
            const topImage = homeCardTopImage(activity);
            const { src: resolvedSrc, isLogo, textFallback } =
              resolveActivityImage(activity);
            const logoSrc =
              resolvedSrc ||
              safeImageUrl(activity.organization?.["Logo URL"]) ||
              safeImageUrl(logoForOrganization(org));
            const category = displayPrimaryCategory(
              activity["Primary Category"]
            );
            const categoryPillStyle = getCategoryPillStyle(category);
            const ageLabel = formatAgeRange(
              activity["Age Minimum"],
              activity["Age Maximum"]
            );
            const schedule = scheduleLabel(activity);
            const location = locationLabel(activity);
            const price = priceLabel(activity) ?? "Pricing varies";

            if (isPhoto) {
              return (
                <li
                  key={activity["Activity ID"]}
                  className="animate-fade-up"
                  style={{
                    animationDelay: `${40 + Math.min(index, 8) * 30}ms`,
                  }}
                >
                  <Link
                    href={href}
                    className="flex h-full flex-col overflow-hidden rounded-[1.25rem] border border-[#E8E4DC] bg-white shadow-[0_4px_16px_rgba(29,43,75,0.05)] transition hover:shadow-[0_10px_24px_rgba(29,43,75,0.08)]"
                  >
                    <div className="relative aspect-[16/10] overflow-hidden bg-[#F3ECE0]">
                      {topImage.src && topImage.fit === "cover" ? (
                        <SafeFillImage
                          src={topImage.src}
                          alt={topImage.alt}
                          className="object-cover"
                          sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                        />
                      ) : (
                        <div className="flex h-full items-center justify-center px-6 py-5">
                          <OrgLogoMark
                            src={topImage.src}
                            alt={topImage.alt}
                            textFallback={topImage.textFallback}
                            isLogo={topImage.fit === "contain"}
                            className="max-h-full max-w-full object-contain"
                            textClassName="text-[15px]"
                          />
                        </div>
                      )}
                    </div>
                    <div className="flex flex-1 flex-col px-4 pb-4 pt-3.5">
                      {category && (
                        <span
                          className="mb-2 inline-flex w-fit max-w-full truncate rounded-full px-2.5 py-1 text-[11px] font-semibold leading-none"
                          style={{
                            backgroundColor: categoryPillStyle.background,
                            color: categoryPillStyle.color,
                          }}
                        >
                          {category}
                        </span>
                      )}
                      <h3 className="line-clamp-2 text-[15px] font-extrabold leading-snug text-[#1D2B4B]">
                        {activity["Activity Name"]}
                      </h3>
                      <p className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-[12px] font-semibold text-[#6B6578]">
                        {ageLabel && <span>{ageLabel}</span>}
                        {ageLabel && schedule && <span aria-hidden>|</span>}
                        {schedule && <span>{schedule}</span>}
                      </p>
                      {location && (
                        <p className="mt-1.5 flex items-center gap-1.5 text-[12px] font-semibold text-[#6B6578]">
                          <MapPin
                            className="h-3.5 w-3.5 shrink-0"
                            aria-hidden
                          />
                          <span className="truncate">{location}</span>
                        </p>
                      )}
                    </div>
                  </Link>
                </li>
              );
            }

            return (
              <li
                key={activity["Activity ID"]}
                className="animate-fade-up"
                style={{
                  animationDelay: `${40 + Math.min(index, 8) * 30}ms`,
                }}
              >
                <article className="flex h-full flex-col overflow-hidden rounded-[14px] border border-[#E8E4DC] bg-white shadow-[0_4px_16px_rgba(29,43,75,0.06)] transition hover:border-[#D6CBB8] hover:shadow-[0_8px_22px_rgba(29,43,75,0.08)]">
                  <div className="flex flex-1 flex-col px-4 pb-3.5 pt-4 sm:px-5">
                    <div className="flex items-center gap-2.5">
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-[10px] border border-[#E5DFD5] bg-white">
                        <OrgLogoMark
                          src={logoSrc}
                          alt={org ? `${org} logo` : "Organization logo"}
                          textFallback={textFallback || org}
                          isLogo={Boolean(logoSrc) || isLogo}
                          className="max-h-8 max-w-[2.25rem] object-contain"
                          textClassName="text-[8px]"
                        />
                      </div>
                      {category && (
                        <span
                          className="inline-flex max-w-[calc(100%-3rem)] truncate rounded-full px-2.5 py-1 text-[11px] font-semibold leading-none tracking-wide"
                          style={{
                            backgroundColor: categoryPillStyle.background,
                            color: categoryPillStyle.color,
                          }}
                        >
                          {category}
                        </span>
                      )}
                    </div>

                    <h3 className="mt-3 line-clamp-2 text-[15px] font-bold leading-snug tracking-tight text-[#1D2B4B]">
                      <Link
                        href={href}
                        className="transition-colors hover:text-[#B85B2D]"
                        title={activity["Activity Name"] ?? undefined}
                      >
                        {activity["Activity Name"]}
                      </Link>
                    </h3>
                    {org && (
                      <p
                        className="mt-0.5 line-clamp-2 text-[13px] leading-snug text-[#8A8494]"
                        title={org}
                      >
                        {org}
                      </p>
                    )}

                    <div className="mb-3.5 mt-3 flex flex-col gap-1.5 text-[12px] text-[#4B5563]">
                      {ageLabel && (
                        <p className="inline-flex items-center gap-1.5">
                          <Users
                            className="h-3.5 w-3.5 shrink-0 text-[#6B6578]"
                            aria-hidden
                          />
                          <span className="truncate">{ageLabel}</span>
                        </p>
                      )}
                      {schedule && (
                        <p className="inline-flex items-center gap-1.5">
                          <Calendar
                            className="h-3.5 w-3.5 shrink-0 text-[#6B6578]"
                            aria-hidden
                          />
                          <span className="truncate">{schedule}</span>
                        </p>
                      )}
                      {location && (
                        <p className="inline-flex items-center gap-1.5">
                          <MapPin
                            className="h-3.5 w-3.5 shrink-0 text-[#6B6578]"
                            aria-hidden
                          />
                          <span className="truncate">{location}</span>
                        </p>
                      )}
                    </div>

                    <div className="mt-auto flex flex-nowrap items-center justify-between gap-2 border-t border-[#EEE9E1] pt-3">
                      <p
                        title={price}
                        className="min-w-0 flex-1 truncate text-[11.5px] font-bold leading-snug text-[#1D2B4B]"
                      >
                        {price}
                      </p>
                      <Link
                        href={href}
                        className="inline-flex shrink-0 items-center gap-0.5 whitespace-nowrap text-[12px] font-semibold leading-none text-[#3B6EA5] transition-colors hover:text-[#1D2B4B]"
                      >
                        View class times
                        <ChevronDown
                          className="h-3.5 w-3.5 shrink-0"
                          aria-hidden
                        />
                      </Link>
                    </div>
                  </div>
                </article>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
