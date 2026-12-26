import { notFound } from "next/navigation";
import Link from "next/link";
import {
  getActivityById,
  getEnrichedActivities,
  resolveActivityImage,
  safeExternalUrl,
  safeImageUrl,
} from "@/lib/data";
import {
  buildActivityDetailModel,
  mapsDirectionsUrl,
  mapsEmbedUrl,
} from "@/lib/activity-detail";
import {
  getCategoryPillStyle,
  normalizePrimaryCategory,
} from "@/lib/taxonomy";
import { ORGANIZATION_PAGES_ENABLED } from "@/lib/feature-flags";
import { getOrganizationProfileForActivity } from "@/lib/organization-profiles";
import { FEEDBACK_FORM_URL } from "@/lib/constants";
import {
  ArrowLeft,
  ArrowRight,
  CalendarDays,
  ClipboardList,
  MapPin,
  Ticket,
  UserRound,
  Users,
  Wallet,
} from "lucide-react";
import BackNavLink from "@/components/BackNavLink";
import OrgLogoMark from "@/components/OrgLogoMark";
import SharePageButton from "@/components/SharePageButton";
import ActivityDateList from "@/components/ActivityDateList";
import ActivityCategoryArt from "@/components/ActivityCategoryArt";

interface Props {
  params: Promise<{ id: string }>;
}

export async function generateStaticParams() {
  const activities = getEnrichedActivities();
  return activities.map((a) => ({ id: a["Activity ID"] }));
}

function factIcon(label: string) {
  const key = label.toLowerCase();
  if (key.includes("age") || key.includes("best")) return UserRound;
  if (key.includes("admission") || key.includes("price") || key.includes("member")) {
    return key.includes("price") ? Wallet : Ticket;
  }
  if (key.includes("sign")) return ArrowRight;
  if (key.includes("grown") || key.includes("drop")) return Users;
  return CalendarDays;
}

function factIconWash(label: string): string {
  const key = label.toLowerCase();
  if (key.includes("age") || key.includes("best")) return "#EFE6F8";
  if (key.includes("admission") || key.includes("price") || key.includes("member")) {
    return "#FFF4C2";
  }
  if (key.includes("sign")) return "#E7F0D8";
  if (key.includes("grown") || key.includes("drop")) return "#FDE4EE";
  return "#F3EDE4";
}

function SectionHeading({
  title,
  icon: Icon,
  wash,
}: {
  title: string;
  icon: typeof CalendarDays;
  wash: string;
}) {
  return (
    <div
      className="mb-4 flex items-center gap-2 rounded-2xl px-4 py-2.5"
      style={{ backgroundColor: wash }}
    >
      <Icon className="h-4 w-4 text-[#1D2B4B]" aria-hidden />
      <h2 className="text-lg font-extrabold text-[#1D2B4B]">{title}</h2>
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
  const organizationWebsite = safeExternalUrl(
    activity.organization?.["Website"]
  );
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
  const directionsUrl = mapsDirectionsUrl(activity);
  const mapEmbedUrl = mapsEmbedUrl(activity, {
    address: organizationProfile?.address,
    neighborhood: organizationProfile?.neighborhood,
    borough: organizationProfile?.borough,
    zipCode: organizationProfile?.zipCode,
    crossStreets: organizationProfile?.crossStreets,
  });
  const visitUrl = model.visitUrl ?? locationWebsite;
  const isDropIn = model.layout === "drop-in";
  const showSectionHeadings = isDropIn || model.ongoingClass;
  const orgHref =
    ORGANIZATION_PAGES_ENABLED && organizationProfile
      ? `/organizations/${organizationProfile.slug}`
      : null;

  return (
    <div className="mx-auto max-w-6xl px-4 py-7 sm:px-5 md:px-6 md:py-9">
      <BackNavLink
        href="/activities"
        className="mb-6 inline-flex items-center gap-1.5 text-sm font-medium text-[#6B6578] hover:text-[#1D2B4B]"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to results
      </BackNavLink>

      <div className="grid items-start gap-6 md:grid-cols-[minmax(0,1fr)_280px] lg:grid-cols-[minmax(0,1fr)_320px]">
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
          <h1 className="mt-3 text-[1.7rem] font-extrabold leading-tight tracking-tight text-[#1D2B4B] sm:text-[2.35rem]">
            {activity["Activity Name"]}
          </h1>
          {(orgName || crossStreets) && (
            <p className="mt-2 text-sm text-[#6B6578]">
              {orgHref ? (
                <Link
                  href={orgHref}
                  className="font-medium text-[#1D2B4B] hover:underline"
                >
                  {orgName}
                </Link>
              ) : (
                orgName
              )}
              {orgName && crossStreets ? " · " : null}
              {crossStreets}
            </p>
          )}
          {activity["Description"] && (
            <p className="mt-4 max-w-xl text-[15px] leading-relaxed text-[#4C4658]">
              {activity["Description"]}
            </p>
          )}
          {model.inviteLine && (
            <p className="mt-4 inline-flex rounded-full bg-[#FFF6E4] px-3.5 py-1.5 text-sm font-bold text-[#7A4E12]">
              {model.inviteLine}
            </p>
          )}
        </div>

        <div
          className="relative mx-auto h-52 w-full max-w-[320px] overflow-hidden rounded-[32px] md:h-56"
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
              {(imgSrc || textFallback) && (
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

      {model.facts.length > 0 && (
        <div className="mt-8">
          {showSectionHeadings && (
            <SectionHeading
              title="At a glance"
              icon={ClipboardList}
              wash="#E7F0D8"
            />
          )}
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {model.facts.map((fact) => {
              const Icon = factIcon(fact.label);
              return (
                <div
                  key={`${fact.label}-${fact.value}`}
                  className="rounded-[22px] border border-[#E8E1D5] bg-white px-4 py-4"
                >
                  <span
                    className="mb-3 flex h-8 w-8 items-center justify-center rounded-xl"
                    style={{ backgroundColor: factIconWash(fact.label) }}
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
        </div>
      )}

      <div className="mt-10 grid items-start gap-10 lg:grid-cols-[minmax(0,1fr)_280px]">
        <div>
          {isDropIn && (model.weekDays.length > 0 || model.whenToGo.length > 0) && (
            <section>
              {showSectionHeadings ? (
                <SectionHeading
                  title="When to go"
                  icon={CalendarDays}
                  wash="#EFE6F8"
                />
              ) : (
                <h2 className="text-xl font-extrabold text-[#1D2B4B]">When to go</h2>
              )}
              {model.weekDays.length > 0 && (
                <div className="mt-4 grid grid-cols-7 gap-1.5 sm:gap-2">
                  {model.weekDays.map((day) => (
                    <div
                      key={day.day}
                      className={`flex min-h-[3.25rem] flex-col items-center justify-center rounded-2xl border px-1 py-2.5 text-center ${
                        day.status === "open"
                          ? "border-[#E0D2F0] bg-[#EFE6F8]"
                          : "border-[#E8E1D5] bg-[#F6F3EE]"
                      }`}
                    >
                      <div className="text-[11px] font-bold text-[#6B6578]">
                        {day.short}
                      </div>
                      {day.status === "closed" && (
                        <div className="mt-1 text-[11px] font-extrabold text-[#1D2B4B] sm:text-xs">
                          Closed
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
              {model.whenToGo.length > 0 && (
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
              <SectionHeading
                title="Class schedule"
                icon={CalendarDays}
                wash="#EFE6F8"
              />
              <div className="divide-y divide-[#E8E1D5] border-y border-[#E8E1D5]">
                {model.classSchedule.map((row) => (
                  <div
                    key={row.id}
                    className="grid gap-1 py-3.5 sm:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)] sm:items-start"
                  >
                    <div className="text-[15px] font-semibold text-[#1D2B4B]">
                      {row.dayLabel}
                    </div>
                    <div>
                      {row.timeLabel && (
                        <div className="text-[15px] text-[#1D2B4B]">
                          {row.timeLabel}
                        </div>
                      )}
                      {row.durationLabel && (
                        <div className="mt-0.5 text-sm text-[#6B6578]">
                          {row.durationLabel}
                        </div>
                      )}
                      {row.ageLabel && (
                        <span className="mt-1 inline-flex rounded-full bg-[#F3E2C4] px-2 py-0.5 text-[11px] font-semibold text-[#7A5C10]">
                          {row.ageLabel}
                        </span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}

          {!isDropIn && !model.ongoingClass && model.classDates.length > 0 && (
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
              {showSectionHeadings ? (
                <SectionHeading
                  title="Good to know"
                  icon={ClipboardList}
                  wash="#FFF4C2"
                />
              ) : (
                <h2 className="text-xl font-extrabold text-[#1D2B4B]">
                  Good to know
                </h2>
              )}
              <div className="mt-3 grid items-start gap-3 sm:grid-cols-2">
                {model.goodToKnow.map((card) => (
                  <article
                    key={`${card.title}-${card.body}`}
                    className="rounded-[18px] border border-[#E8E1D5] bg-white px-4 py-3.5"
                  >
                    {card.body ? (
                      <>
                        <h3 className="text-sm font-extrabold text-[#1D2B4B]">
                          {card.title}
                        </h3>
                        <p className="mt-1 text-sm leading-relaxed text-[#4C4658]">
                          {card.body}
                        </p>
                      </>
                    ) : (
                      <p className="text-sm leading-relaxed text-[#4C4658]">
                        {card.title}
                      </p>
                    )}
                  </article>
                ))}
              </div>
            </section>
          )}
        </div>

        <aside className="space-y-4 lg:sticky lg:top-24">
          <div className="overflow-hidden rounded-[24px] border border-[#E8E1D5] bg-white">
            {showSectionHeadings && (
              <div
                className="flex items-center gap-2 px-4 py-2.5"
                style={{ backgroundColor: "#E4F1FA" }}
              >
                <MapPin className="h-4 w-4 text-[#1D2B4B]" aria-hidden />
                <h2 className="text-lg font-extrabold text-[#1D2B4B]">
                  Location
                </h2>
              </div>
            )}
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
                  <div className="text-sm font-bold text-[#1D2B4B]">
                    {address}
                  </div>
                  <div className="text-sm text-[#6B6578]">
                    {[locationName, crossStreets].filter(Boolean).join(" · ")}
                  </div>
                </div>
              )}
              {!isDropIn && model.priceHeadline && (
                <div className="text-2xl font-extrabold text-[#1D2B4B]">
                  {model.priceHeadline}
                </div>
              )}
              {!isDropIn && model.nextClassLabel && (
                <p className="text-sm leading-snug text-[#6B6578]">
                  Next class
                  <span className="mt-0.5 block font-medium text-[#1D2B4B]">
                    {model.nextClassLabel}
                  </span>
                </p>
              )}
              {model.visitSticker && (
                <span className="inline-flex rounded-full bg-[#FFF4C2] px-2.5 py-1 text-xs font-bold text-[#7A5C10]">
                  {model.visitSticker}
                </span>
              )}
              {isDropIn && visitUrl && (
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
              {!isDropIn && model.signUpUrl && (
                <a
                  href={model.signUpUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex w-full items-center justify-center rounded-full bg-[#1D2B4B] px-4 py-2.5 text-sm font-bold text-white hover:bg-[#273A63]"
                >
                  Sign up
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
