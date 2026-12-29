import { notFound } from "next/navigation";
import Link from "next/link";
import {
  getActivityById,
  getEnrichedActivities,
  resolveActivityImage,
  resolveNeighborhood,
  safeExternalUrl,
  safeImageUrl,
} from "@/lib/data";
import {
  buildActivityDetailModel,
  mapsEmbedUrl,
} from "@/lib/activity-detail";
import {
  getCategoryPillStyle,
  normalizePrimaryCategory,
  splitSubcategories,
} from "@/lib/taxonomy";
import { ORGANIZATION_PAGES_ENABLED } from "@/lib/feature-flags";
import { getOrganizationProfileForActivity } from "@/lib/organization-profiles";
import { FEEDBACK_FORM_URL } from "@/lib/constants";
import AtAGlanceGrid from "@/components/AtAGlanceGrid";
import BackNavLink from "@/components/BackNavLink";
import HandDrawnIcon, {
  venueTypeIconName,
  type HandDrawnIconName,
} from "@/components/HandDrawnIcon";
import OrgLogoMark from "@/components/OrgLogoMark";
import ActivityDateList from "@/components/ActivityDateList";
import ActivityCategoryArt from "@/components/ActivityCategoryArt";

interface Props {
  params: Promise<{ id: string }>;
}

export const revalidate = 3600;

export async function generateStaticParams() {
  const activities = getEnrichedActivities();
  return activities.map((a) => ({ id: a["Activity ID"] }));
}

function factIconName(label: string, value?: string): HandDrawnIconName {
  const key = label.toLowerCase();
  if (key.includes("age") || key.includes("best")) return "person";
  if (
    key.includes("cost") ||
    key.includes("admission") ||
    key.includes("price") ||
    key.includes("member")
  ) {
    return /admission|member/i.test(value ?? "") ? "ticket" : "cash";
  }
  if (key.includes("sign")) return "arrow-right";
  if (key.includes("grown") || key.includes("drop")) return "smiley";
  if (key.includes("setting") || key.includes("venue")) {
    return venueTypeIconName(value, value);
  }
  return "calendar";
}

function factIconWash(label: string): string {
  const key = label.toLowerCase();
  if (key.includes("age") || key.includes("best")) return "#EBDFE6";
  if (
    key.includes("cost") ||
    key.includes("admission") ||
    key.includes("price") ||
    key.includes("member")
  ) {
    return "#FFEEAE";
  }
  if (key.includes("sign")) return "#E6EDD4";
  if (key.includes("grown") || key.includes("drop")) return "#F6DEDC";
  return "#DCEDEB";
}

function SectionHeading({ title }: { title: string }) {
  return (
    <div className="mb-4">
      <h2 className="font-heading text-[1.25rem] font-extrabold tracking-tight text-[#292336] sm:text-[1.35rem]">
        <span className="sketch-underline">{title}</span>
      </h2>
    </div>
  );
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
  const { src: imgSrc, isLogo, textFallback } = resolveActivityImage(activity);
  const organizationProfile = getOrganizationProfileForActivity(activity);
  const orgName =
    activity.organization?.["Organization Name"] ??
    organizationProfile?.name ??
    null;
  const orgPhoto = safeImageUrl(organizationProfile?.featuredImage);
  const photoSrc = orgPhoto ?? (Boolean(imgSrc) && !isLogo ? imgSrc : null);
  const photoAlt =
    (orgPhoto && organizationProfile?.featuredImageAlt) ||
    orgName ||
    activity["Activity Name"];
  const showPhoto = Boolean(photoSrc);
  const registrationUrl = safeExternalUrl(activity["Registration URL"]);
  const sourceUrl = safeExternalUrl(activity["Source URL"]);
  const organizationWebsite =
    safeExternalUrl(activity.organization?.["Website"]) ??
    safeExternalUrl(organizationProfile?.website);
  const locationWebsite = safeExternalUrl(activity.location?.["Website"]);
  const model = buildActivityDetailModel(activity, {
    registrationUrl,
    sourceUrl,
    organizationWebsite,
  });
  const address = activity.location?.["Street Address"] ?? null;
  const locationName = activity.location?.["Location Name"] ?? orgName;
  const crossStreets =
    activity.location?.["Cross Streets"] ??
    organizationProfile?.crossStreets ??
    null;
  const neighborhood =
    resolveNeighborhood(activity.location) ??
    organizationProfile?.neighborhood ??
    null;
  const locationMetaParts = [crossStreets, neighborhood].filter(
    (part): part is string => Boolean(part)
  );
  const sessionDescription =
    activity.sessions
      ?.map((session) => session["Description"]?.trim())
      .find((value): value is string => Boolean(value)) ?? null;
  const description =
    sessionDescription ?? activity["Description"]?.trim() ?? null;
  const mapEmbedUrl = mapsEmbedUrl(activity, {
    address: organizationProfile?.address,
    neighborhood: organizationProfile?.neighborhood,
    borough: organizationProfile?.borough,
    zipCode: organizationProfile?.zipCode,
    crossStreets: organizationProfile?.crossStreets,
  });
  const visitUrl = model.visitUrl ?? locationWebsite;
  const isDropIn = model.layout === "drop-in";
  const requiresSignUp = model.facts.some(
    (fact) => fact.label === "Sign-up" && !/just show up/i.test(fact.value)
  );
  const whenToGoSignUpUrl = model.signUpUrl ?? visitUrl;
  const orgLogoUrl =
    safeImageUrl(organizationProfile?.logoUrl) ??
    safeImageUrl(activity.organization?.["Logo URL"]) ??
    null;
  const orgLogoAlt =
    organizationProfile?.logoAlt ?? (orgName ? `${orgName} logo` : `${activity["Activity Name"]} logo`);
  const orgHref =
    ORGANIZATION_PAGES_ENABLED && organizationProfile
      ? `/organizations/${organizationProfile.slug}`
      : null;
  const hasMainSchedule =
    (isDropIn && (model.weekDays.length > 0 || model.whenToGo.length > 0)) ||
    (!isDropIn && model.ongoingClass && model.classSchedule.length > 0) ||
    (!isDropIn && !model.ongoingClass && model.classDates.length > 0) ||
    model.campOptions.length > 0;
  const categoryLeadWord = category.toLowerCase().split(/[\s&]+/)[0] ?? "";
  const firstSubcategory =
    splitSubcategories(activity["Subcategory"]).find((sub) => {
      const lower = sub.toLowerCase();
      if (lower === category.toLowerCase()) return false;
      if (categoryLeadWord.length >= 4 && lower.startsWith(categoryLeadWord)) {
        return false;
      }
      return true;
    }) ?? null;
  const eyebrowSecond =
    firstSubcategory ??
    (activity["Activity Type"]?.trim() &&
    activity["Activity Type"].trim().toLowerCase() !== category.toLowerCase()
      ? activity["Activity Type"].trim()
      : null);
  const eyebrowParts = [category || null, eyebrowSecond].filter(
    (part): part is string => Boolean(part)
  );

  return (
    <div className="mx-auto max-w-6xl px-4 py-7 sm:px-5 md:px-6 md:py-9">
      <BackNavLink
        href="/activities"
        className="mb-6 inline-flex items-center gap-1.5 text-sm font-medium text-[#6B6578] hover:text-[#292336]"
      >
        <HandDrawnIcon name="arrow-left" className="h-4 w-4" />
        Back to results
      </BackNavLink>

      <header className="rounded-3xl border border-[#EAE1D4]/70 bg-white p-5 sm:p-7 lg:p-8">
        <div className="grid items-center gap-6 md:grid-cols-2 lg:gap-10">
          <div>
            {orgLogoUrl && (
              <div className="mb-4">
                {orgHref ? (
                  <Link
                    href={orgHref}
                    aria-label={orgName ?? undefined}
                    className="sketch-logo-box inline-flex h-11 max-w-[132px] items-center justify-center bg-white px-2.5 py-1.5 transition hover:bg-[#FAF7F2] sm:h-12 sm:max-w-[148px]"
                  >
                    <OrgLogoMark
                      src={orgLogoUrl}
                      alt={orgLogoAlt}
                      isLogo
                      className="max-h-full w-auto max-w-full object-contain"
                    />
                  </Link>
                ) : (
                  <span className="sketch-logo-box inline-flex h-11 max-w-[132px] items-center justify-center bg-white px-2.5 py-1.5 sm:h-12 sm:max-w-[148px]">
                    <OrgLogoMark
                      src={orgLogoUrl}
                      alt={orgLogoAlt}
                      isLogo
                      className="max-h-full w-auto max-w-full object-contain"
                    />
                  </span>
                )}
              </div>
            )}
            {eyebrowParts.length > 0 && (
              <p className="text-[11px] font-bold uppercase tracking-[0.11em] text-[#6B6578]">
                {eyebrowParts.join(" · ")}
              </p>
            )}
            <h1 className="mt-2 text-[1.75rem] font-extrabold leading-tight tracking-tight text-[#292336] sm:text-[2.25rem]">
              {activity["Activity Name"]}
            </h1>
            {(orgName || locationMetaParts.length > 0) && (
              <p className="mt-2 text-sm text-[#6B6578]">
                {orgHref ? (
                  <Link
                    href={orgHref}
                    className="font-medium text-[#292336] hover:underline"
                  >
                    {orgName}
                  </Link>
                ) : (
                  orgName
                )}
                {orgName && locationMetaParts.length > 0 ? " · " : null}
                {locationMetaParts.map((part, idx) => (
                  <span key={part} className="whitespace-nowrap">
                    {idx > 0 ? " · " : null}
                    {part}
                  </span>
                ))}
              </p>
            )}
            {description && (
              <p className="mt-4 text-[15px] leading-relaxed text-[#4C4658]">
                {description}
              </p>
            )}
          </div>

          <div
            className="relative h-56 w-full overflow-hidden rounded-2xl sm:h-64 md:h-72"
            style={{ backgroundColor: pillStyle.background }}
          >
            {showPhoto ? (
              <OrgLogoMark
                src={photoSrc}
                alt={photoAlt}
                isLogo={false}
                className="h-full w-full object-cover"
              />
            ) : (
              <>
                <ActivityCategoryArt
                  category={category}
                  className="h-full w-full"
                />
                {!orgLogoUrl && (imgSrc || textFallback) && (
                  <div className="absolute bottom-3 left-3 rounded-2xl bg-white/90 px-2.5 py-2">
                    <OrgLogoMark
                      src={imgSrc}
                      alt={orgName ?? activity["Activity Name"]}
                      textFallback={textFallback}
                      isLogo={isLogo}
                      className="h-9 w-auto max-w-[140px] object-contain"
                      textClassName="text-xs"
                    />
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      </header>

      {model.facts.length > 0 && (
        <section className="mt-10">
          <SectionHeading title="At a glance" />
          <AtAGlanceGrid
            facts={model.facts.map((fact) => ({
              id: `${fact.label}-${fact.value}`,
              label: fact.label,
              value: fact.value,
              hint: fact.hint,
              icon: factIconName(fact.label, fact.value),
              wash: factIconWash(fact.label),
            }))}
          />
        </section>
      )}

      <div
        className={
          hasMainSchedule
            ? "mt-12 grid items-start gap-10 lg:grid-cols-[minmax(0,1fr)_280px] lg:gap-12"
            : "mt-12 max-w-sm"
        }
      >
        {hasMainSchedule && (
          <div>
            {isDropIn && (model.weekDays.length > 0 || model.whenToGo.length > 0) && (
            <section>
              <SectionHeading title="When to go" />
              {model.weekDays.length > 0 && (
                <div className="mt-4 grid grid-cols-7 gap-1.5 sm:gap-2">
                  {model.weekDays.map((day) => (
                    <div
                      key={day.day}
                      className={`sketch-logo-box flex min-h-[3.25rem] flex-col items-center justify-center px-1 py-2.5 text-center ${
                        day.status === "open"
                          ? "bg-[#EBDFE6]"
                          : "bg-[#F6F3EE]"
                      }`}
                    >
                      <div className="text-[11px] font-bold text-[#6B6578]">
                        {day.short}
                      </div>
                      {day.status === "closed" && (
                        <div className="mt-1 text-[11px] font-extrabold text-[#292336] sm:text-xs">
                          Closed
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
              {model.whenToGo.length > 0 && (
                <div className="mt-4 sketch-divide-y sketch-border-y">
                  {model.whenToGo.map((row) => (
                    <div
                      key={row.id}
                      className="flex flex-col gap-3 py-3.5 sm:flex-row sm:items-center sm:justify-between"
                    >
                      <div className="grid min-w-0 flex-1 gap-2 sm:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)] sm:items-start">
                        <div
                          className={`text-[15px] font-semibold ${
                            row.closed ? "text-[#6B6578]" : "text-[#292336]"
                          }`}
                        >
                          {row.daysLabel}
                        </div>
                        <div className="space-y-1">
                          {row.times.map((slot) => (
                            <div
                              key={`${slot.timeLabel}-${slot.ageLabel ?? ""}`}
                              className="flex flex-wrap items-baseline gap-2 text-[15px] text-[#292336]"
                            >
                              <span>{slot.timeLabel}</span>
                              {slot.ageLabel && (
                                <span className="rounded-full bg-[#FFEEAE] px-2 py-0.5 text-[11px] font-semibold text-[#292336]">
                                  {slot.ageLabel}
                                </span>
                              )}
                            </div>
                          ))}
                        </div>
                      </div>
                      {requiresSignUp &&
                        !row.closed &&
                        (row.signUpUrl ?? whenToGoSignUpUrl) && (
                          <a
                            href={row.signUpUrl ?? whenToGoSignUpUrl ?? undefined}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex h-9 w-fit shrink-0 items-center justify-center self-start rounded-full bg-[#F6D56A] px-4 text-sm font-bold text-[#292336] transition-colors hover:bg-[#F0C84A] sm:self-center"
                          >
                            Sign up
                          </a>
                        )}
                    </div>
                  ))}
                </div>
              )}
              {model.scheduleNote && (
                <p className="mt-3 text-xs leading-relaxed text-[#6B6578]">
                  {model.scheduleNote}
                </p>
              )}
            </section>
          )}

          {!isDropIn && model.ongoingClass && model.classSchedule.length > 0 && (
            <section>
              <SectionHeading title="Class schedule" />
              <div className="sketch-divide-y sketch-border-y">
                {model.classSchedule.map((row) => (
                  <div
                    key={row.id}
                    className="flex flex-col gap-3 py-3.5 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="grid min-w-0 flex-1 gap-1 sm:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)] sm:items-start">
                      <div className="text-[15px] font-semibold text-[#292336]">
                        {row.dayLabel}
                      </div>
                      <div>
                        {row.timeLabel && (
                          <div className="text-[15px] text-[#292336]">
                            {row.timeLabel}
                          </div>
                        )}
                        {row.durationLabel && (
                          <div className="mt-0.5 text-sm text-[#6B6578]">
                            {row.durationLabel}
                          </div>
                        )}
                        {row.ageLabel && (
                          <span className="mt-1 inline-flex rounded-full bg-[#FFEEAE] px-2 py-0.5 text-[11px] font-semibold text-[#292336]">
                            {row.ageLabel}
                          </span>
                        )}
                      </div>
                    </div>
                    {row.statusLabel ? (
                      <span className="shrink-0 text-sm font-semibold text-[#292336]">
                        {row.statusLabel}
                      </span>
                    ) : row.signUpUrl ? (
                      <a
                        href={row.signUpUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex h-9 w-fit shrink-0 items-center justify-center self-start rounded-full bg-[#F6D56A] px-4 text-sm font-bold text-[#292336] transition-colors hover:bg-[#F0C84A] sm:self-center"
                      >
                        Sign up
                      </a>
                    ) : null}
                  </div>
                ))}
              </div>
            </section>
          )}

          {model.campOptions.length > 0 && (
            <section>
              <SectionHeading title="Camp options" />
              <div className="mt-3 sketch-divide-y sketch-border-y">
                {model.campOptions.map((option) => (
                  <div
                    key={option.id}
                    className="flex flex-col gap-3 py-3.5 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="min-w-0">
                      <div className="text-[15px] font-semibold text-[#292336]">
                        {option.label}
                      </div>
                      <div className="mt-0.5 text-sm text-[#6B6578]">
                        {[option.dateLabel, option.timeLabel, option.priceLabel]
                          .filter(Boolean)
                          .join(" · ")}
                      </div>
                    </div>
                    {option.signUpUrl ? (
                      <a
                        href={option.signUpUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex h-9 w-fit shrink-0 items-center justify-center self-start rounded-full bg-[#F6D56A] px-4 text-sm font-bold text-[#292336] transition-colors hover:bg-[#F0C84A] sm:self-center"
                      >
                        Sign up
                      </a>
                    ) : null}
                  </div>
                ))}
              </div>
            </section>
          )}

          {!isDropIn && !model.ongoingClass && model.classDates.length > 0 && (
            <section>
              <SectionHeading title="Pick a date" />
              <div className="mt-3">
                <ActivityDateList rows={model.classDates} />
              </div>
            </section>
          )}
          </div>
        )}

        <aside className={hasMainSchedule ? "space-y-8 lg:sticky lg:top-24" : "space-y-8"}>
          <section>
            <SectionHeading title="Location" />
            <div className="overflow-hidden rounded-2xl border border-[#EAE1D4]/65 bg-white">
              {mapEmbedUrl && (
              <div className="h-44 w-full bg-[#EFE9DF]">
                <iframe
                  title={`${locationName || activity["Activity Name"]} map`}
                  src={mapEmbedUrl}
                  className="h-full w-full border-0"
                  loading="lazy"
                  referrerPolicy="no-referrer-when-downgrade"
                />
              </div>
            )}
            <div className="space-y-3 p-4">
              {address && (
                <div>
                  <div className="text-sm font-bold text-[#292336]">
                    {address}
                  </div>
                  <div className="text-sm text-[#6B6578]">
                    {[locationName, crossStreets].filter(Boolean).join(" · ")}
                  </div>
                </div>
              )}
              {isDropIn && visitUrl && (
                <a
                  href={visitUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex w-full items-center justify-center gap-1.5 rounded-full bg-[#292336] px-4 py-2.5 text-sm font-bold text-white hover:bg-[#3A324B]"
                >
                  Plan your visit
                  <HandDrawnIcon
                    name="external-link"
                    className="h-4 w-4"
                    inverted
                  />
                </a>
              )}
              {!isDropIn && model.signUpUrl && (
                <a
                  href={model.signUpUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex w-full items-center justify-center gap-1.5 rounded-full bg-[#292336] px-4 py-2.5 text-sm font-bold text-white hover:bg-[#3A324B]"
                >
                  Sign up
                  <HandDrawnIcon
                    name="external-link"
                    className="h-4 w-4"
                    inverted
                  />
                </a>
              )}
            </div>
            </div>
          </section>

          <div className="px-1 text-xs text-[#6B6578]">
            {model.lastChecked && <p>{model.lastChecked}.</p>}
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
    </div>
  );
}
