"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Building2,
  Clock,
  MapPin,
  Search,
  Sun,
  Ticket,
  Users,
  X,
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

export default function OrganizationsDirectory({
  organizations,
  reviewSummaries,
}: Props) {
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("all");
  const [venueType, setVenueType] = useState("all");
  const [setting, setSetting] = useState("all");
  const [age, setAge] = useState("all");
  const [day, setDay] = useState("all");
  const [freeOnly, setFreeOnly] = useState(false);

  const venueTypes = useMemo(() => {
    const values = new Set<string>();
    for (const org of organizations) {
      if (org.venueType) values.add(org.venueType);
    }
    return [...values].sort((a, b) => a.localeCompare(b, "en"));
  }, [organizations]);

  const filtered = useMemo(() => {
    return filterOrganizations(organizations, {
      search,
      category,
      venueTypes: venueType === "all" ? [] : [venueType],
      settings: setting === "all" ? [] : [setting],
      age: age === "all" ? null : Number(age),
      day,
      freeAdmission: freeOnly,
    });
  }, [organizations, search, category, venueType, setting, age, day, freeOnly]);

  const hasFilters =
    Boolean(search.trim()) ||
    category !== "all" ||
    venueType !== "all" ||
    setting !== "all" ||
    age !== "all" ||
    day !== "all" ||
    freeOnly;

  function clearFilters() {
    setSearch("");
    setCategory("all");
    setVenueType("all");
    setSetting("all");
    setAge("all");
    setDay("all");
    setFreeOnly(false);
  }

  const selectClass =
    "rounded-full border border-[#DDD6CA] bg-white px-3 py-2 text-[13px] font-semibold text-[#1D2B4B] focus:border-[#1D2B4B]/50 focus:outline-none focus:ring-2 focus:ring-[#F6B346]/35";

  return (
    <div>
      <form
        className="mt-6 rounded-2xl border border-[#E8E1D5] bg-white p-4 shadow-[0_6px_18px_rgba(29,43,75,0.04)]"
        role="search"
        onSubmit={(event) => event.preventDefault()}
      >
        <label className="sr-only" htmlFor="places-search">
          Search places
        </label>
        <div className="relative">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6B6578]" />
          <input
            id="places-search"
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search places by name, neighborhood, or amenity"
            className="hero-search w-full rounded-full py-2.5 pl-10 pr-10 text-sm text-[#1D2B4B] placeholder:text-[#8A8494] focus:outline-none"
            autoComplete="off"
          />
          {search && (
            <button
              type="button"
              onClick={() => setSearch("")}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-[#8A8494] hover:text-[#1D2B4B]"
              aria-label="Clear search"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <select
            aria-label="Category"
            value={category}
            onChange={(event) => setCategory(event.target.value)}
            className={selectClass}
          >
            <option value="all">All categories</option>
            {PRIMARY_CATEGORIES.map((item) => (
              <option key={item} value={item}>
                {item}
              </option>
            ))}
          </select>
          <select
            aria-label="Place type"
            value={venueType}
            onChange={(event) => setVenueType(event.target.value)}
            className={selectClass}
          >
            <option value="all">All place types</option>
            {venueTypes.map((item) => (
              <option key={item} value={item}>
                {item}
              </option>
            ))}
          </select>
          <select
            aria-label="Setting"
            value={setting}
            onChange={(event) => setSetting(event.target.value)}
            className={selectClass}
          >
            <option value="all">Indoor or outdoor</option>
            <option value="Indoor">Indoor</option>
            <option value="Outdoor">Outdoor</option>
          </select>
          <select
            aria-label="Age"
            value={age}
            onChange={(event) => setAge(event.target.value)}
            className={selectClass}
          >
            <option value="all">Any age</option>
            {AGE_OPTIONS.map((item) => (
              <option key={item} value={item}>
                {item === 0 ? "Under 1" : `Age ${item}`}
              </option>
            ))}
          </select>
          <select
            aria-label="Day open"
            value={day}
            onChange={(event) => setDay(event.target.value)}
            className={selectClass}
          >
            <option value="all">Any day</option>
            {DAYS_OF_WEEK.map((item) => (
              <option key={item} value={item}>
                {item}
              </option>
            ))}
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
          {search.trim() ? ` matching “${search.trim()}”` : ""}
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
