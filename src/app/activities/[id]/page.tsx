import { notFound } from "next/navigation";
import Link from "next/link";
import {
  getActivityById,
  getEnrichedActivities,
  resolveActivityImage,
  safeExternalUrl,
} from "@/lib/data";
import {
  buildActivityDetailModel,
  mapsDirectionsUrl,
} from "@/lib/activity-detail";
import {
  getCategoryPillStyle,
  normalizePrimaryCategory,
} from "@/lib/taxonomy";
import { ORGANIZATION_PAGES_ENABLED } from "@/lib/feature-flags";
import { getOrganizationProfileForActivity } from "@/lib/organization-profiles";
import { FEEDBACK_FORM_URL } from "@/lib/constants";
import { ArrowLeft, ArrowRight, MapPin } from "lucide-react";
import BackNavLink from "@/components/BackNavLink";
import OrgLogoMark from "@/components/OrgLogoMark";
import SharePageButton from "@/components/SharePageButton";
import ActivityDateList from "@/components/ActivityDateList";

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
  const { src: imgSrc, isLogo, textFallback } = resolveActivityImage(activity);
  const registrationUrl = safeExternalUrl(activity["Registration URL"]);
  const sourceUrl = safeExternalUrl(activity["Source URL"]);
  const organizationWebsite = safeExternalUrl(
    activity.organization?.["Website"]
  );
  const locationWebsite = safeExternalUrl(activity.location?.["Website"]);
  const organizationProfile = ORGANIZATION_PAGES_ENABLED
    ? getOrganizationProfileForActivity(activity)
    : undefined;
  const model = buildActivityDetailModel(activity, {
    registrationUrl,
    sourceUrl,
    organizationWebsite,
  });
  const orgName =
    activity.organization?.["Organization Name"] ??
    organizationProfile?.name ??
    null;
  const neighborhood =
    activity.location?.["Neighborhood"] ??
    organizationProfile?.crossStreets ??
    null;
  const address = activity.location?.["Street Address"] ?? null;
  const locationName = activity.location?.["Location Name"] ?? orgName;
  const crossStreets =
    activity.location?.["Cross Streets"] ??
    organizationProfile?.crossStreets ??
    null;
  const directionsUrl = mapsDirectionsUrl(activity);
  const visitUrl = model.visitUrl ?? locationWebsite;
  const isDropIn = model.layout === "drop-in";

  return (
    <div className="mx-auto max-w-6xl px-4 py-7 sm:px-5 md:px-6 md:py-9">
      <BackNavLink
        href="/activities"
        className="mb-6 inline-flex items-center gap-1.5 text-sm font-medium text-[#6B6578] hover:text-[#1D2B4B]"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to results
      </BackNavLink>

      <div className="grid items-start gap-6 md:grid-cols-[minmax(0,1fr)_220px] lg:grid-cols-[minmax(0,1fr)_240px]">
        <div>
          {category && (
            <span
              className="inline-flex rounded-full px-3 py-1 text-xs font-bold"
              style={{
                backgroundColor: pillStyle.background,
                color: pillStyle.color,
              }}
            >
              {category}
            </span>
          )}
          <h1 className="mt-3 text-[2rem] font-extrabold leading-tight tracking-tight text-[#1D2B4B] sm:text-[2.35rem]">
            {activity["Activity Name"]}
          </h1>
          {(orgName || neighborhood) && (
            <p className="mt-2 text-sm text-[#6B6578]">
              {organizationProfile ? (
                <Link
                  href={`/organizations/${organizationProfile.slug}`}
                  className="font-medium text-[#1D2B4B] hover:underline"
                >
                  {orgName}
                </Link>
              ) : (
                orgName
              )}
              {orgName && neighborhood ? " · " : null}
              {neighborhood}
            </p>
          )}
          {activity["Description"] && (
            <p className="mt-4 max-w-xl text-[15px] leading-relaxed text-[#4C4658]">
              {activity["Description"]}
            </p>
          )}
        </div>

        <div
          className="relative mx-auto flex h-48 w-full max-w-[240px] items-center justify-center overflow-hidden rounded-[28px] md:h-52"
          style={{ backgroundColor: pillStyle.background }}
        >
          <OrgLogoMark
            src={imgSrc}
            alt={orgName ?? activity["Activity Name"]}
            textFallback={textFallback}
            isLogo={isLogo}
            className={
              isLogo
                ? "h-full w-full object-contain p-8"
                : "h-full w-full object-cover"
            }
            textClassName="text-xl px-6"
          />
        </div>
      </div>

      {model.facts.length > 0 && (
        <div className="mt-8 grid overflow-hidden rounded-2xl border border-[#E8E1D5] bg-white sm:grid-cols-2 lg:grid-cols-4">
          {model.facts.map((fact, index) => (
            <div
              key={`${fact.label}-${fact.value}`}
              className={`px-5 py-4 ${
                index > 0 ? "border-t border-[#E8E1D5]" : ""
              } ${index % 2 === 1 ? "sm:border-l sm:border-t-0 sm:border-[#E8E1D5]" : ""} ${
                index >= 2 ? "sm:border-t lg:border-t-0" : ""
              } ${index > 0 ? "lg:border-l lg:border-[#E8E1D5]" : ""}`}
            >
              <div className="text-[15px] font-bold text-[#1D2B4B]">
                {fact.value}
              </div>
              {fact.hint && (
                <div className="mt-1 text-xs leading-snug text-[#6B6578]">
                  {fact.hint}
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      <div className="mt-10 grid items-start gap-10 lg:grid-cols-[minmax(0,1fr)_280px]">
        <div>
          {isDropIn && model.whenToGo.length > 0 && (
            <section>
              <h2 className="text-xl font-extrabold text-[#1D2B4B]">When to go</h2>
              <div className="mt-4 divide-y divide-[#E8E1D5] border-y border-[#E8E1D5]">
                {model.whenToGo.map((row) => (
                  <div
                    key={row.id}
                    className="grid gap-2 py-3.5 sm:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)] sm:items-start"
                  >
                    <div
                      className={`text-[15px] font-semibold ${
                        row.closed ? "text-[#6B6578]" : "text-[#1D2B4B]"
                      }`}
                    >
                      {row.daysLabel}
                    </div>
                    <div className="space-y-1">
                      {row.times.map((slot) => (
                        <div
                          key={`${slot.timeLabel}-${slot.ageLabel ?? ""}`}
                          className="flex flex-wrap items-baseline gap-2 text-[15px] text-[#1D2B4B]"
                        >
                          <span>{slot.timeLabel}</span>
                          {slot.ageLabel && (
                            <span className="rounded-full bg-[#F3E2C4] px-2 py-0.5 text-[11px] font-semibold text-[#7A5C10]">
                              {slot.ageLabel}
                            </span>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
              {model.scheduleNote && (
                <p className="mt-3 text-xs leading-relaxed text-[#6B6578]">
                  {model.scheduleNote}
                </p>
              )}
            </section>
          )}

          {!isDropIn && model.classDates.length > 0 && (
            <section>
              <h2 className="text-xl font-extrabold text-[#1D2B4B]">
                Pick a date
              </h2>
              <div className="mt-3">
                <ActivityDateList rows={model.classDates} />
              </div>
            </section>
          )}

          {model.goodToKnow.length > 0 && (
            <section className="mt-10">
              <h2 className="text-xl font-extrabold text-[#1D2B4B]">
                Good to know
              </h2>
              <ul className="mt-3 list-disc space-y-1.5 pl-5 text-[15px] leading-relaxed text-[#4C4658]">
                {model.goodToKnow.map((note) => (
                  <li key={note}>{note}</li>
                ))}
              </ul>
            </section>
          )}
        </div>

        <aside className="space-y-4 lg:sticky lg:top-24">
          {isDropIn ? (
            <div className="overflow-hidden rounded-2xl border border-[#E8E1D5] bg-white">
              <div className="relative h-36 bg-[#E7F0D8]">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src="/uws-map.jpg"
                  alt=""
                  className="h-full w-full object-cover"
                />
                <span className="absolute left-1/2 top-1/2 flex h-8 w-8 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-[#5B4B8A] text-white shadow-md">
                  <MapPin className="h-4 w-4" aria-hidden />
                </span>
              </div>
              <div className="space-y-3 p-4">
                {address && (
                  <div>
                    <div className="text-sm font-bold text-[#1D2B4B]">
                      {address}
                    </div>
                    <div className="text-sm text-[#6B6578]">
                      {[locationName, crossStreets].filter(Boolean).join(" · ")}
                    </div>
                  </div>
                )}
                {visitUrl && (
                  <a
                    href={visitUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex w-full items-center justify-center gap-1.5 rounded-full bg-[#1D2B4B] px-4 py-2.5 text-sm font-bold text-white hover:bg-[#273A63]"
                  >
                    Plan your visit
                    <ArrowRight className="h-4 w-4" aria-hidden />
                  </a>
                )}
                {visitUrl && (
                  <a
                    href={visitUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="block text-center text-xs font-medium text-[#6B6578] hover:text-[#1D2B4B]"
                  >
                    Opens the venue website
                  </a>
                )}
                <div className="flex items-center justify-center gap-5 text-sm font-semibold text-[#1D2B4B]">
                  {directionsUrl && (
                    <a
                      href={directionsUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="hover:underline"
                    >
                      Directions
                    </a>
                  )}
                  <SharePageButton
                    title={activity["Activity Name"]}
                    className="hover:underline"
                  />
                </div>
              </div>
            </div>
          ) : (
            <div className="rounded-2xl border border-[#E8E1D5] bg-white p-5">
              {model.priceHeadline && (
                <div className="text-2xl font-extrabold text-[#1D2B4B]">
                  {model.priceHeadline}
                </div>
              )}
              {model.nextClassLabel && (
                <p className="mt-1 text-sm leading-snug text-[#6B6578]">
                  Next class
                  <span className="mt-0.5 block font-medium text-[#1D2B4B]">
                    {model.nextClassLabel}
                  </span>
                </p>
              )}
              {model.signUpUrl && (
                <a
                  href={model.signUpUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-4 flex w-full items-center justify-center rounded-full bg-[#1D2B4B] px-4 py-2.5 text-sm font-bold text-white hover:bg-[#273A63]"
                >
                  Sign up
                </a>
              )}
              {model.signUpUrl && (
                <p className="mt-2 text-center text-xs text-[#6B6578]">
                  Opens the studio’s website
                </p>
              )}
              <div className="mt-4 flex items-center justify-center gap-5 text-sm font-semibold text-[#1D2B4B]">
                {directionsUrl && (
                  <a
                    href={directionsUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="hover:underline"
                  >
                    Directions
                  </a>
                )}
                <SharePageButton
                  title={activity["Activity Name"]}
                  className="hover:underline"
                />
              </div>
              {address && (
                <p className="mt-4 text-xs leading-relaxed text-[#6B6578]">
                  {address}
                  {crossStreets ? ` · ${crossStreets}` : ""}
                </p>
              )}
            </div>
          )}

          <div className="px-1 text-xs text-[#6B6578]">
            {model.lastChecked && <p>{model.lastChecked}.</p>}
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
    </div>
  );
}
