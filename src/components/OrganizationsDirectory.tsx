"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Building2,
  Clock,
  MapPin,
  Sun,
  Ticket,
  Users,
} from "lucide-react";
import OrgLogoMark from "@/components/OrgLogoMark";
import RatingStars from "@/components/RatingStars";
import SafeFillImage from "@/components/SafeFillImage";
import { filterOrganizations } from "@/lib/org-filters";
import {
  formatDaysOpenSummary,
  formatOrganizationAgeRange,
  type OrganizationProfile,
} from "@/lib/organization-profiles";
import type { OrganizationReviewSummary } from "@/lib/reviews-shared";
import { LOCATION_BANDS } from "@/lib/location-bands";
import {
  DAYS_OF_WEEK,
  getCategoryPillStyle,
  PRIMARY_CATEGORIES,
} from "@/lib/taxonomy";

type Props = {
  organizations: OrganizationProfile[];
  reviewSummaries: Record<string, OrganizationReviewSummary>;
};

const AGE_OPTIONS = Array.from({ length: 19 }, (_, age) => age);

const GOOD_TO_KNOW_OPTIONS = [
  { id: "stroller", label: "Stroller accessible", match: ["stroller accessible"] },
  { id: "wheelchair", label: "Wheelchair accessible", match: ["wheelchair accessible"] },
  { id: "changing", label: "Changing table", match: ["changing table"] },
  { id: "restrooms", label: "Restrooms", match: ["restrooms", "family restroom"] },
  { id: "food", label: "Food available", match: ["food available"] },
  {
    id: "sensory",
    label: "Sensory-friendly",
    match: ["sensory-friendly", "sensory-friendly options", "sensory kits"],
  },
] as const;

function placeHasGoodToKnow(
  org: OrganizationProfile,
  option: (typeof GOOD_TO_KNOW_OPTIONS)[number]
): boolean {
  const hay = [...org.amenities, ...org.kidFriendlyFeatures].map((item) =>
    item.toLowerCase()
  );
  return option.match.some((needle) =>
    hay.some((item) => item.includes(needle))
  );
}

export default function OrganizationsDirectory({
  organizations,
  reviewSummaries,
}: Props) {
  const [search, setSearch] = useState("");
  const [submittedSearch, setSubmittedSearch] = useState("");
  const [category, setCategory] = useState("all");
  const [venueType, setVenueType] = useState("all");
  const [setting, setSetting] = useState("all");
  const [age, setAge] = useState("all");
  const [locationBand, setLocationBand] = useState("all");
  const [day, setDay] = useState("all");
  const [freeOnly, setFreeOnly] = useState(false);
  const [goodToKnow, setGoodToKnow] = useState<string[]>([]);
  const [moreOpen, setMoreOpen] = useState(false);

  const venueTypes = useMemo(() => {
    const values = new Set<string>();
    for (const org of organizations) {
      for (const part of (org.venueType ?? "").split(",")) {
        const trimmed = part.trim();
        if (trimmed) values.add(trimmed);
      }
    }
    return [...values].sort((a, b) => a.localeCompare(b, "en"));
  }, [organizations]);

  const interestOptions = useMemo(() => {
    const present = new Set(
      organizations.flatMap((org) => org.categories)
    );
    return PRIMARY_CATEGORIES.filter((item) => present.has(item));
  }, [organizations]);

  const filtered = useMemo(() => {
    const next = filterOrganizations(organizations, {
      search: submittedSearch,
      category,
      venueTypes: venueType === "all" ? [] : [venueType],
      settings: setting === "all" ? [] : [setting],
      age: age === "all" ? null : Number(age),
      locationBands: locationBand === "all" ? [] : [locationBand],
      day,
      freeAdmission: freeOnly,
    });
    if (goodToKnow.length === 0) return next;
    return next.filter((org) =>
      goodToKnow.every((id) => {
        const option = GOOD_TO_KNOW_OPTIONS.find((item) => item.id === id);
        return option ? placeHasGoodToKnow(org, option) : true;
      })
    );
  }, [
    organizations,
    submittedSearch,
    category,
    venueType,
    setting,
    age,
    locationBand,
    day,
    freeOnly,
    goodToKnow,
  ]);

  const hasFilters =
    Boolean(search.trim()) ||
    Boolean(submittedSearch.trim()) ||
    category !== "all" ||
    venueType !== "all" ||
    setting !== "all" ||
    age !== "all" ||
    locationBand !== "all" ||
    day !== "all" ||
    freeOnly ||
    goodToKnow.length > 0;

  function clearFilters() {
    setSearch("");
    setSubmittedSearch("");
    setCategory("all");
    setVenueType("all");
    setSetting("all");
    setAge("all");
    setLocationBand("all");
    setDay("all");
    setFreeOnly(false);
    setGoodToKnow([]);
    setMoreOpen(false);
  }

  const selectClass =
    "rounded-full border border-[#DDD6CA] bg-white px-3 py-2 text-[13px] font-semibold text-[#1D2B4B] focus:border-[#1D2B4B]/50 focus:outline-none focus:ring-2 focus:ring-[#F6B346]/35";

  return (
    <div>
      <form
        className="mt-6 rounded-[1.75rem] border border-[#E7E1D6] bg-[#FBF8F3] p-3 shadow-[0_10px_30px_rgba(41,35,54,0.04)] sm:p-4"
        role="search"
        onSubmit={(event) => {
          event.preventDefault();
          setSubmittedSearch(search.trim());
        }}
      >
        <label className="sr-only" htmlFor="places-search">
          Search places
        </label>
        <div className="flex flex-col gap-2 rounded-[1.5rem] border border-[#EAE1D4] bg-[#FEFDFB] p-1.5 shadow-[0_4px_14px_rgba(41,35,54,0.04)] sm:flex-row sm:items-center sm:rounded-full sm:py-1.5 sm:pl-4 sm:pr-1.5">
          <div className="flex min-w-0 flex-1 items-center gap-2 px-2 sm:px-0">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/icons/hero-search.png"
              alt=""
              className="h-5 w-5 shrink-0 object-contain"
            />
            <input
              id="places-search"
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search places to visit..."
              className="min-w-0 flex-1 bg-transparent py-2 text-[13px] text-[#292336] placeholder:text-[#292336]/65 focus:outline-none sm:text-[14px] [&::-webkit-search-cancel-button]:hidden [&::-webkit-search-decoration]:hidden"
              autoComplete="off"
            />
          </div>
          {submittedSearch && search.trim() === submittedSearch ? (
            <button
              type="button"
              aria-label="Clear search"
              onClick={() => {
                setSearch("");
                setSubmittedSearch("");
              }}
              className="inline-flex h-11 w-full shrink-0 items-center justify-center rounded-full bg-[#FEF5D5] transition hover:bg-[#FBEBB8] sm:h-10 sm:w-10"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/icons/hero-search-clear-gold.png"
                alt=""
                className="h-5 w-5 object-contain brightness-[0.58] contrast-125"
              />
            </button>
          ) : (
            <button
              type="submit"
              className="inline-flex w-full shrink-0 items-center justify-center gap-2 rounded-full border border-[#FFCE14] bg-[#FFEEAE] px-4 py-2.5 text-[13px] font-bold text-[#292336] transition hover:bg-[#F6E39A] sm:w-auto sm:py-2"
            >
              Search
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/icons/hero-search-arrow.png"
                alt=""
                className="h-[18px] w-[18px] object-contain"
              />
            </button>
          )}
        </div>
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <select
            aria-label="Type of place"
            value={venueType}
            onChange={(event) => setVenueType(event.target.value)}
            className={selectClass}
          >
            <option value="all">Type of place</option>
            {venueTypes.map((item) => (
              <option key={item} value={item}>
                {item}
              </option>
            ))}
          </select>
          <select
            aria-label="Interest"
            value={category}
            onChange={(event) => setCategory(event.target.value)}
            className={selectClass}
          >
            <option value="all">Interest</option>
            {interestOptions.map((item) => (
              <option key={item} value={item}>
                {item}
              </option>
            ))}
          </select>
          <select
            aria-label="Age"
            value={age}
            onChange={(event) => setAge(event.target.value)}
            className={selectClass}
          >
            <option value="all">Age</option>
            {AGE_OPTIONS.map((item) => (
              <option key={item} value={item}>
                {item === 0 ? "Under 1" : `Age ${item}`}
              </option>
            ))}
          </select>
          <select
            aria-label="Where"
            value={locationBand}
            onChange={(event) => setLocationBand(event.target.value)}
            className={selectClass}
          >
            <option value="all">Where</option>
            {LOCATION_BANDS.map((band) => (
              <option key={band.id} value={band.id}>
                {band.label}
              </option>
            ))}
          </select>
          <select
            aria-label="Indoor or outdoor"
            value={setting}
            onChange={(event) => setSetting(event.target.value)}
            className={selectClass}
          >
            <option value="all">Indoor/Outdoor</option>
            <option value="Indoor">Indoor</option>
            <option value="Outdoor">Outdoor</option>
          </select>
          <button
            type="button"
            aria-pressed={freeOnly}
            onClick={() => setFreeOnly((value) => !value)}
            className={`rounded-full border px-3.5 py-2 text-[13px] font-bold transition-colors ${
              freeOnly
                ? "border-[#1D2B4B] bg-[#1D2B4B] text-white"
                : "border-[#DDD6CA] bg-white text-[#1D2B4B] hover:border-[#C7BEB0]"
            }`}
          >
            Free
          </button>
          <div className="relative">
            <button
              type="button"
              aria-expanded={moreOpen}
              onClick={() => setMoreOpen((value) => !value)}
              className={`rounded-full border px-3.5 py-2 text-[13px] font-semibold ${
                moreOpen || day !== "all" || goodToKnow.length > 0
                  ? "border-[#292336]/35 bg-white text-[#292336]"
                  : "border-[#EAE1D4] bg-white text-[#292336]"
              }`}
            >
              More Filters
            </button>
            {moreOpen ? (
              <div className="absolute left-0 z-[60] mt-2 w-72 max-w-[calc(100vw-2rem)] rounded-2xl border border-[#E7E1D6] bg-white p-3 shadow-[0_12px_28px_rgba(41,35,54,0.08)]">
                <p className="px-1 text-[11px] font-extrabold uppercase tracking-[0.12em] text-[#8A8494]">
                  Open on
                </p>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {DAYS_OF_WEEK.map((item) => (
                    <button
                      key={item}
                      type="button"
                      onClick={() => setDay((current) => (current === item ? "all" : item))}
                      className={`rounded-full border px-2.5 py-1 text-xs font-bold ${
                        day === item
                          ? "border-[#292336] bg-[#292336] text-white"
                          : "border-[#EAE1D4] bg-[#FBF8F3] text-[#292336]"
                      }`}
                    >
                      {item.slice(0, 3)}
                    </button>
                  ))}
                </div>
                <p className="mt-3 px-1 text-[11px] font-extrabold uppercase tracking-[0.12em] text-[#8A8494]">
                  Good to know
                </p>
                <div className="mt-2 space-y-1">
                  {GOOD_TO_KNOW_OPTIONS.map((option) => {
                    const checked = goodToKnow.includes(option.id);
                    return (
                      <label
                        key={option.id}
                        className="flex cursor-pointer items-center gap-2 rounded-xl px-2 py-1.5 hover:bg-[#F7F3EC]"
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() =>
                            setGoodToKnow((current) =>
                              checked
                                ? current.filter((id) => id !== option.id)
                                : [...current, option.id]
                            )
                          }
                          className="accent-[#292336]"
                        />
                        <span className="text-sm font-semibold text-[#292336]">
                          {option.label}
                        </span>
                      </label>
                    );
                  })}
                </div>
              </div>
            ) : null}
          </div>
          {hasFilters && (
            <button
              type="button"
              onClick={clearFilters}
              className="px-2 py-2 text-[13px] font-semibold text-[#6B6578] underline underline-offset-2 hover:text-[#1D2B4B]"
            >
              Clear filters
            </button>
          )}
        </div>
        <p className="mt-3 text-[13px] font-semibold text-[#6B6578]">
          {filtered.length}{" "}
          {filtered.length === 1 ? "place" : "places"}
          {submittedSearch.trim() ? ` matching “${submittedSearch.trim()}”` : ""}
        </p>
      </form>

      {filtered.length === 0 ? (
        <p className="mt-7 rounded-2xl border border-dashed border-[#E8E1D5] bg-[#FAF7F2] px-4 py-6 text-sm text-[#5A5466]">
          No places match those filters. Try a different search.
        </p>
      ) : (
        <div className="mt-7 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {filtered.map((org) => {
            const ageRange = formatOrganizationAgeRange(
              org.minimumAge,
              org.maximumAge
            );
            const daysSummary = formatDaysOpenSummary(org.daysOpen);
            const isOutdoor = org.setting?.toLowerCase() === "outdoor";
            const hasPhoto = Boolean(org.featuredImage);
            const reviewSummary = reviewSummaries[org.slug];
            const showRating =
              reviewSummary != null && reviewSummary.reviewCount > 0;

            return (
              <Link
                key={org.slug}
                href={`/organizations/${org.slug}`}
                className="group flex flex-col overflow-hidden rounded-3xl border border-[#E8E1D5] bg-white shadow-[0_6px_24px_rgba(29,43,75,0.05)] transition-all hover:-translate-y-0.5 hover:border-[#D5C8B3] hover:shadow-[0_14px_34px_rgba(29,43,75,0.09)]"
              >
                {hasPhoto ? (
                  <div className="relative h-48 w-full overflow-hidden bg-[#EFE9DF]">
                    <SafeFillImage
                      src={org.featuredImage!}
                      alt={org.featuredImageAlt ?? org.name}
                      className="object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                      sizes="(max-width: 768px) 100vw, (max-width: 1024px) 50vw, 33vw"
                    />
                    <div
                      aria-hidden
                      className="pointer-events-none absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-[#1D2B4B]/45 to-transparent"
                    />
                    <div className="absolute left-3.5 top-3.5 flex flex-wrap gap-1.5">
                      {org.venueType && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-white/95 px-2.5 py-1 text-[11px] font-bold text-[#1D2B4B] shadow-sm backdrop-blur-sm">
                          {isOutdoor ? (
                            <Sun
                              className="h-3 w-3 text-[#D9820B]"
                              aria-hidden
                            />
                          ) : (
                            <Building2
                              className="h-3 w-3 text-[#1D2B4B]"
                              aria-hidden
                            />
                          )}
                          {org.venueType}
                        </span>
                      )}
                    </div>
                    {org.logoUrl && (
                      <div className="absolute bottom-3 left-3.5 flex h-11 max-w-[160px] items-center justify-center rounded-xl border border-[#E8E1D5] bg-white/95 px-2.5 py-1.5 shadow-sm backdrop-blur-sm">
                        <OrgLogoMark
                          src={org.logoUrl}
                          alt={org.logoAlt ?? `${org.name} logo`}
                          isLogo
                          className="max-h-full w-auto max-w-full object-contain"
                        />
                      </div>
                    )}
                  </div>
                ) : (
                  <div
                    className="relative flex h-48 w-full flex-col items-center justify-center border-b border-[#EFE9DF] bg-[#FAF7F2] px-6 py-5"
                    style={{
                      backgroundImage:
                        "radial-gradient(ellipse 70% 80% at 92% 8%, rgba(246, 179, 70, 0.2), transparent 60%)",
                    }}
                  >
                    <div
                      aria-hidden
                      className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-[#F6B346] via-[#F6B346]/70 to-[#1D2B4B]/20"
                    />
                    <div className="absolute left-3.5 top-3.5">
                      {org.venueType && (
                        <span className="inline-flex items-center gap-1 rounded-full border border-[#E8E1D5] bg-white px-2.5 py-1 text-[11px] font-bold text-[#1D2B4B]">
                          <Building2
                            className="h-3 w-3 text-[#B86E08]"
                            aria-hidden
                          />
                          {org.venueType}
                        </span>
                      )}
                    </div>
                    {org.logoUrl && (
                      <div className="mt-4 flex h-24 w-full max-w-[240px] items-center justify-center rounded-2xl border border-[#E8E1D5] bg-white px-5 py-3.5 shadow-[0_6px_18px_rgba(29,43,75,0.06)] transition-transform duration-300 group-hover:scale-[1.02]">
                        <OrgLogoMark
                          src={org.logoUrl}
                          alt={org.logoAlt ?? `${org.name} logo`}
                          isLogo
                          className="max-h-full w-auto max-w-full object-contain"
                        />
                      </div>
                    )}
                  </div>
                )}

                <div className="flex flex-1 flex-col p-5">
                  <div className="flex flex-wrap gap-1.5">
                    {org.categories.slice(0, 2).map((cat) => {
                      const style = getCategoryPillStyle(cat);
                      return (
                        <span
                          key={cat}
                          className="inline-flex rounded-full px-2.5 py-0.5 text-[10.5px] font-bold"
                          style={{
                            backgroundColor: style.background,
                            color: style.color,
                          }}
                        >
                          {cat}
                        </span>
                      );
                    })}
                    {org.categories.length > 2 && (
                      <span className="inline-flex rounded-full border border-[#E8E1D5] bg-[#FAF7F2] px-2 py-0.5 text-[10.5px] font-semibold text-[#5A5466]">
                        +{org.categories.length - 2} more
                      </span>
                    )}
                  </div>

                  <h2 className="mt-2.5 font-heading text-lg font-extrabold leading-snug tracking-tight text-[#1D2B4B] transition-colors group-hover:text-[#B86E08]">
                    {org.name}
                  </h2>

                  {showRating && (
                    <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                      <RatingStars
                        value={reviewSummary.averageRating}
                        size="xs"
                      />
                      <span className="text-[11px] font-bold text-[#1D2B4B]">
                        {reviewSummary.averageRating.toFixed(1)}
                      </span>
                      <span className="text-[11px] font-semibold text-[#8A8494]">
                        ({reviewSummary.reviewCount} review
                        {reviewSummary.reviewCount === 1 ? "" : "s"})
                      </span>
                    </div>
                  )}

                  {org.description && (
                    <p className="mt-1.5 text-[13.5px] leading-relaxed text-[#5A5466]">
                      {org.description}
                    </p>
                  )}

                  <div className="mt-4 space-y-1.5 text-xs text-[#5A5466]">
                    {org.crossStreets && (
                      <div className="flex items-center gap-1.5">
                        <MapPin
                          className="h-3.5 w-3.5 shrink-0 text-[#B86E08]"
                          aria-hidden
                        />
                        <span className="truncate font-medium text-[#1D2B4B]">
                          {org.crossStreets}
                        </span>
                      </div>
                    )}
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                      <span className="inline-flex items-center gap-1">
                        <Users
                          className="h-3.5 w-3.5 shrink-0 text-[#8A8494]"
                          aria-hidden
                        />
                        <span>{ageRange}</span>
                      </span>
                      {daysSummary && (
                        <span className="inline-flex items-center gap-1">
                          <Clock
                            className="h-3.5 w-3.5 shrink-0 text-[#8A8494]"
                            aria-hidden
                          />
                          <span>{daysSummary}</span>
                        </span>
                      )}
                    </div>
                    {(org.admission || org.costStructure) && (
                      <div className="flex items-center gap-1.5">
                        <Ticket
                          className="h-3.5 w-3.5 shrink-0 text-[#8A8494]"
                          aria-hidden
                        />
                        <span className="truncate">
                          {[org.admission, org.costStructure]
                            .filter(Boolean)
                            .join(" · ")}
                        </span>
                      </div>
                    )}
                  </div>

                  <div className="mt-auto pt-4">
                    <div className="flex items-center justify-between border-t border-[#EFE9DF] pt-3 text-xs font-bold text-[#1D2B4B]">
                      <span>View full profile</span>
                      <ArrowRight
                        className="h-4 w-4 text-[#B86E08] transition-transform group-hover:translate-x-0.5"
                        aria-hidden
                      />
                    </div>
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
