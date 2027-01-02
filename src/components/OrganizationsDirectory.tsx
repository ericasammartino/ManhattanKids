"use client";

import {
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { ChevronDown } from "lucide-react";
import {
  DESKTOP_SQUARE_GRID_CLASS,
  DESKTOP_SQUARE_IMAGE_SIZES,
  MOBILE_RAIL_CARD_CLASS,
  MOBILE_RAIL_IMAGE_SIZES,
  MobileListingSquareCard,
  MobileSquareCardRail,
} from "@/components/MobileListingSquareCard";
import {
  MobileMoreFiltersButton,
  MobileMoreFiltersSheet,
} from "@/components/MobileMoreFiltersSheet";
import {
  groupItemsByCategory,
  resolveOrganizationSquareMedia,
} from "@/lib/activity-card-media";
import type { StartTimeBucket } from "@/lib/activity-filters";
import {
  PRICE_OPTIONS,
  TIME_OF_DAY_OPTIONS,
  type PriceBucket,
} from "@/lib/filter-options";
import { formatFilterAgeNumber } from "@/lib/age-format";
import { filterOrganizations } from "@/lib/org-filters";
import {
  formatOrganizationAgeRange,
  locationHoursSummary,
  type OrganizationProfile,
} from "@/lib/organization-profiles";
import type { OrganizationReviewSummary } from "@/lib/reviews-shared";
import { LOCATION_BANDS } from "@/lib/location-bands";
import {
  DAYS_OF_WEEK,
  normalizePrimaryCategory,
  PRIMARY_CATEGORIES,
} from "@/lib/taxonomy";

type Props = {
  organizations: OrganizationProfile[];
  reviewSummaries: Record<string, OrganizationReviewSummary>;
  searchPlaceholder?: string;
  searchAriaLabel?: string;
  singularLabel?: string;
  pluralLabel?: string;
  hiddenCategories?: string[];
  showSettingFilter?: boolean;
};

type MenuId = "age" | "day" | "time" | "where" | "interest" | "price" | "setting";

const PLACE_SETTING_OPTIONS = [
  { id: "Indoor", label: "Indoors" },
  { id: "Outdoor", label: "Outside" },
] as const;

const AGE_OPTIONS = Array.from({ length: 19 }, (_, age) => ({
  value: age,
  label: formatFilterAgeNumber(age),
}));

const DAY_SHORT: Record<string, string> = {
  Monday: "Mon",
  Tuesday: "Tue",
  Wednesday: "Wed",
  Thursday: "Thu",
  Friday: "Fri",
  Saturday: "Sat",
  Sunday: "Sun",
};

const PLACES_TIME_OPTIONS = TIME_OF_DAY_OPTIONS.map((option) =>
  option.id === "afterschool" ? { ...option, label: "Afternoon" } : option
);

function chipLabel(base: string, values: string[]): string {
  if (values.length === 0) return base;
  if (values.length === 1) return values[0];
  return `${values.length} selected`;
}

export default function OrganizationsDirectory({
  organizations,
  reviewSummaries,
  searchPlaceholder = "Search places to visit...",
  searchAriaLabel = "Search places to visit",
  singularLabel = "place",
  pluralLabel = "places",
  hiddenCategories = [],
  showSettingFilter = false,
}: Props) {
  const baseId = useId();
  const rootRef = useRef<HTMLElement>(null);
  const [openMenu, setOpenMenu] = useState<MenuId | null>(null);
  const [mobileMoreOpen, setMobileMoreOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [submittedSearch, setSubmittedSearch] = useState("");
  const [ages, setAges] = useState<number[]>([]);
  const [days, setDays] = useState<string[]>([]);
  const [startTimes, setStartTimes] = useState<StartTimeBucket[]>([]);
  const [locationBands, setLocationBands] = useState<string[]>([]);
  const [categories, setCategories] = useState<string[]>([]);
  const [prices, setPrices] = useState<PriceBucket[]>([]);
  const [settings, setSettings] = useState<string[]>([]);
  const hiddenCategorySet = useMemo(
    () => new Set(hiddenCategories),
    [hiddenCategories]
  );

  useEffect(() => {
    if (!openMenu) return;
    const onDoc = (event: MouseEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpenMenu(null);
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpenMenu(null);
    };
    document.addEventListener("mousedown", onDoc);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDoc);
      document.removeEventListener("keydown", onKey);
    };
  }, [openMenu]);

  const interestOptions = useMemo(() => {
    const present = new Set(organizations.flatMap((org) => org.categories));
    const options = PRIMARY_CATEGORIES.filter(
      (item) => present.has(item) && !hiddenCategorySet.has(item)
    );
    return [
      ...options.filter((item) => item !== "Learning & Enrichment"),
      ...options.filter((item) => item === "Learning & Enrichment"),
    ];
  }, [organizations, hiddenCategorySet]);

  const filtered = useMemo(() => {
    return filterOrganizations(organizations, {
      search: submittedSearch,
      ages,
      days,
      startTimes,
      locationBands,
      categories,
      prices,
      settings: showSettingFilter ? settings : [],
    });
  }, [
    organizations,
    submittedSearch,
    ages,
    days,
    startTimes,
    locationBands,
    categories,
    prices,
    settings,
    showSettingFilter,
  ]);

  const mobileCategoryGroups = useMemo(
    () =>
      groupItemsByCategory(filtered, (org) => {
        for (const raw of org.categories) {
          const category = normalizePrimaryCategory(raw) ?? raw;
          if (category && !hiddenCategorySet.has(category)) return category;
        }
        return org.venueType ?? null;
      }),
    [filtered, hiddenCategorySet]
  );

  const hasFilters =
    Boolean(search.trim()) ||
    Boolean(submittedSearch.trim()) ||
    ages.length > 0 ||
    days.length > 0 ||
    startTimes.length > 0 ||
    locationBands.length > 0 ||
    categories.length > 0 ||
    prices.length > 0 ||
    (showSettingFilter && settings.length > 0);

  function clearFilters() {
    setOpenMenu(null);
    setMobileMoreOpen(false);
    setSearch("");
    setSubmittedSearch("");
    setAges([]);
    setDays([]);
    setStartTimes([]);
    setLocationBands([]);
    setCategories([]);
    setPrices([]);
    setSettings([]);
  }

  const mobileMoreCount =
    locationBands.length +
    categories.length +
    prices.length +
    (showSettingFilter ? settings.length : 0);

  function clearMobileMoreFilters() {
    setLocationBands([]);
    setCategories([]);
    setPrices([]);
    setSettings([]);
  }

  function toggleMenu(id: MenuId) {
    setOpenMenu((prev) => (prev === id ? null : id));
  }

  const ageLabel =
    ages.length === 0
      ? "age"
      : ages.length === 1
        ? formatFilterAgeNumber(ages[0])
        : `${ages.length} selected`;

  const dayLabel = chipLabel(
    "Day",
    days.map((day) => DAY_SHORT[day] ?? day)
  );
  const timeLabel = chipLabel(
    "Time",
    startTimes.map(
      (id) => PLACES_TIME_OPTIONS.find((opt) => opt.id === id)?.label ?? id
    )
  );
  const whereLabel = chipLabel(
    "Where",
    locationBands.map(
      (id) => LOCATION_BANDS.find((band) => band.id === id)?.label ?? id
    )
  );
  const interestLabel = chipLabel("Interest", categories);
  const priceLabel = chipLabel(
    "Price",
    prices.map(
      (id) => PRICE_OPTIONS.find((option) => option.id === id)?.label ?? id
    )
  );
  const settingLabel = chipLabel(
    "Indoors / Outside",
    settings.map(
      (id) =>
        PLACE_SETTING_OPTIONS.find((option) => option.id === id)?.label ?? id
    )
  );

  return (
    <div>
      <section ref={rootRef} aria-label={searchAriaLabel} className="mt-5">
        <form
          className="sketch-card-storybook home-search-mobile-bare bg-transparent p-0 md:bg-[#FBF8F3] md:p-4"
          role="search"
          onSubmit={(event) => {
            event.preventDefault();
            setOpenMenu(null);
            setSubmittedSearch(search.trim());
          }}
        >
          <label className="sr-only" htmlFor={`${baseId}-search`}>
            {searchAriaLabel}
          </label>
          <div className="sketch-pill flex flex-row items-center gap-1.5 bg-[#FEFDFB] py-1.5 pl-4 pr-1.5 shadow-[0_2px_10px_rgba(41,35,54,0.05)] focus-within:ring-2 focus-within:ring-[#FFEEAE] md:gap-2 md:shadow-none">
            <div className="flex min-w-0 flex-1 items-center gap-2">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/icons/hero-search.png"
                alt=""
                className="h-5 w-5 shrink-0 object-contain"
              />
              <input
                id={`${baseId}-search`}
                type="search"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder={searchPlaceholder}
                className="min-w-0 flex-1 bg-transparent py-1.5 text-[14px] text-[#292336] placeholder:text-[#292336]/60 focus:outline-none sm:py-2 [&::-webkit-search-cancel-button]:hidden [&::-webkit-search-decoration]:hidden"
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
                className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#FEF5D5] transition hover:bg-[#FFD333] md:h-10 md:w-10"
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
                aria-label="Search"
                className="sketch-pill-gold inline-flex h-9 w-9 shrink-0 items-center justify-center bg-[#FFEEAE] text-[13px] font-bold text-[#292336] transition hover:bg-[#FFD333] hover:text-[#292336] md:h-auto md:w-auto md:gap-2 md:px-4 md:py-2"
              >
                <span className="sr-only md:not-sr-only">Search</span>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src="/icons/hero-search-arrow.png"
                  alt=""
                  className="h-[18px] w-[18px] object-contain"
                />
              </button>
            )}
          </div>

          <div className="relative mt-3 flex flex-wrap items-center gap-1.5 md:gap-2">
            <FilterChip
              id={`${baseId}-age`}
              label={ageLabel}
              open={openMenu === "age"}
              active={ages.length > 0}
              fullWidthOnMobile
              onClick={() => toggleMenu("age")}
            >
              <MenuButton onClick={() => setAges([])}>All</MenuButton>
              <div className="flex flex-wrap gap-1.5 p-1">
                {AGE_OPTIONS.map((opt) => {
                  const active = ages.includes(opt.value);
                  return (
                    <ChoicePill
                      key={opt.value}
                      active={active}
                      onClick={() =>
                        setAges((prev) => {
                          const next = active
                            ? prev.filter((item) => item !== opt.value)
                            : [...prev, opt.value];
                          next.sort((a, b) => a - b);
                          return next;
                        })
                      }
                    >
                      {opt.label}
                    </ChoicePill>
                  );
                })}
              </div>
            </FilterChip>

            <FilterChip
              id={`${baseId}-day`}
              label={dayLabel}
              open={openMenu === "day"}
              active={days.length > 0}
              fullWidthOnMobile
              onClick={() => toggleMenu("day")}
            >
              <MenuButton onClick={() => setDays([])}>Any day</MenuButton>
              <div className="flex flex-wrap gap-1.5 p-2">
                {DAYS_OF_WEEK.map((day) => {
                  const active = days.includes(day);
                  return (
                    <ChoicePill
                      key={day}
                      active={active}
                      onClick={() =>
                        setDays((prev) =>
                          active
                            ? prev.filter((item) => item !== day)
                            : [...prev, day]
                        )
                      }
                    >
                      {DAY_SHORT[day] ?? day}
                    </ChoicePill>
                  );
                })}
              </div>
            </FilterChip>

            <FilterChip
              id={`${baseId}-time`}
              label={timeLabel}
              open={openMenu === "time"}
              active={startTimes.length > 0}
              fullWidthOnMobile
              onClick={() => toggleMenu("time")}
              menuAlign="end"
            >
              <MenuButton onClick={() => setStartTimes([])}>Any time</MenuButton>
              {PLACES_TIME_OPTIONS.map((option) => {
                const active = startTimes.includes(option.id as StartTimeBucket);
                return (
                  <MenuButton
                    key={option.id}
                    active={active}
                    onClick={() =>
                      setStartTimes((prev) =>
                        active
                          ? prev.filter((id) => id !== option.id)
                          : [...prev, option.id as StartTimeBucket]
                      )
                    }
                  >
                    <span className="block">{option.label}</span>
                    <span
                      className={`mt-0.5 block text-[11px] font-medium ${
                        active ? "text-white/70" : "text-[#8A8494]"
                      }`}
                    >
                      {option.hint}
                    </span>
                  </MenuButton>
                );
              })}
            </FilterChip>

            <div className="hidden md:contents">
              <FilterChip
                id={`${baseId}-where`}
                label={whereLabel}
                open={openMenu === "where"}
                active={locationBands.length > 0}
                onClick={() => toggleMenu("where")}
              >
                <MenuButton onClick={() => setLocationBands([])}>
                  Entire UWS
                </MenuButton>
                <div className="flex flex-wrap gap-1.5 p-1">
                  {LOCATION_BANDS.map((band) => {
                    const active = locationBands.includes(band.id);
                    return (
                      <ChoicePill
                        key={band.id}
                        active={active}
                        onClick={() =>
                          setLocationBands((prev) =>
                            active
                              ? prev.filter((item) => item !== band.id)
                              : [...prev, band.id]
                          )
                        }
                      >
                        {band.label}
                      </ChoicePill>
                    );
                  })}
                </div>
              </FilterChip>

              <FilterChip
                id={`${baseId}-interest`}
                label={interestLabel}
                open={openMenu === "interest"}
                active={categories.length > 0}
                onClick={() => toggleMenu("interest")}
              >
                <MenuButton onClick={() => setCategories([])}>
                  Any interest
                </MenuButton>
                <div className="flex flex-wrap gap-1.5 p-1">
                  {interestOptions.map((category) => {
                    const active = categories.includes(category);
                    return (
                      <ChoicePill
                        key={category}
                        active={active}
                        onClick={() =>
                          setCategories((prev) =>
                            active
                              ? prev.filter((item) => item !== category)
                              : [...prev, category]
                          )
                        }
                      >
                        {category}
                      </ChoicePill>
                    );
                  })}
                </div>
              </FilterChip>

              {showSettingFilter ? (
                <FilterChip
                  id={`${baseId}-setting`}
                  label={settingLabel}
                  open={openMenu === "setting"}
                  active={settings.length > 0}
                  onClick={() => toggleMenu("setting")}
                >
                  <MenuButton onClick={() => setSettings([])}>
                    Indoors or outside
                  </MenuButton>
                  <div className="flex flex-wrap gap-1.5 p-1">
                    {PLACE_SETTING_OPTIONS.map((option) => {
                      const active = settings.includes(option.id);
                      return (
                        <ChoicePill
                          key={option.id}
                          active={active}
                          onClick={() =>
                            setSettings((prev) =>
                              active
                                ? prev.filter((item) => item !== option.id)
                                : [...prev, option.id]
                            )
                          }
                        >
                          {option.label}
                        </ChoicePill>
                      );
                    })}
                  </div>
                </FilterChip>
              ) : null}

              <FilterChip
                id={`${baseId}-price`}
                label={priceLabel}
                open={openMenu === "price"}
                active={prices.length > 0}
                onClick={() => toggleMenu("price")}
                menuAlign="end"
              >
                <MenuButton onClick={() => setPrices([])}>Any price</MenuButton>
                {PRICE_OPTIONS.map((option) => {
                  const active = prices.includes(option.id);
                  return (
                    <MenuButton
                      key={option.id}
                      active={active}
                      onClick={() =>
                        setPrices((prev) =>
                          active
                            ? prev.filter((id) => id !== option.id)
                            : [...prev, option.id as PriceBucket]
                        )
                      }
                    >
                      {option.label}
                    </MenuButton>
                  );
                })}
              </FilterChip>
            </div>

            <MobileMoreFiltersButton
              count={mobileMoreCount}
              open={mobileMoreOpen}
              onClick={() => {
                setOpenMenu(null);
                setMobileMoreOpen(true);
              }}
            />

            {hasFilters ? (
              <button
                type="button"
                onClick={clearFilters}
                className="inline-flex items-center rounded-full border border-[#292336]/25 bg-white px-3 py-1.5 text-[12.5px] font-bold text-[#292336] hover:border-[#FFD333] hover:text-[#292336] hover:underline hover:decoration-[#FFD333] hover:decoration-2 md:px-3.5 md:py-2 md:text-[13px]"
              >
                Clear filters
              </button>
            ) : null}
          </div>
        </form>

        <MobileMoreFiltersSheet
          open={mobileMoreOpen}
          titleId={`${baseId}-mobile-more-title`}
          activeCount={mobileMoreCount}
          onClose={() => setMobileMoreOpen(false)}
          onClear={clearMobileMoreFilters}
        >
          <section aria-label="Where">
            <h3 className="mb-2 text-[14px] font-extrabold text-[#292336]">
              Where (UWS)
            </h3>
            <div className="flex flex-wrap gap-1.5">
              <ChoicePill
                surface="sheet"
                active={locationBands.length === 0}
                onClick={() => setLocationBands([])}
              >
                Entire UWS
              </ChoicePill>
              {LOCATION_BANDS.map((band) => {
                const active = locationBands.includes(band.id);
                return (
                  <ChoicePill
                    key={band.id}
                    surface="sheet"
                    active={active}
                    onClick={() =>
                      setLocationBands((prev) =>
                        active
                          ? prev.filter((item) => item !== band.id)
                          : [...prev, band.id]
                      )
                    }
                  >
                    {band.label}
                  </ChoicePill>
                );
              })}
            </div>
          </section>

          <section
            className="border-t border-[#EAE1D4]/70 pt-4"
            aria-label="Interest"
          >
            <h3 className="mb-2 text-[14px] font-extrabold text-[#292336]">
              Interest
            </h3>
            <div className="flex flex-wrap gap-1.5">
              <ChoicePill
                surface="sheet"
                active={categories.length === 0}
                onClick={() => setCategories([])}
              >
                Any interest
              </ChoicePill>
              {interestOptions.map((category) => {
                const active = categories.includes(category);
                return (
                  <ChoicePill
                    key={category}
                    surface="sheet"
                    active={active}
                    onClick={() =>
                      setCategories((prev) =>
                        active
                          ? prev.filter((item) => item !== category)
                          : [...prev, category]
                      )
                    }
                  >
                    {category}
                  </ChoicePill>
                );
              })}
            </div>
          </section>

          {showSettingFilter ? (
            <section
              className="border-t border-[#EAE1D4]/70 pt-4"
              aria-label="Indoors / Outside"
            >
              <h3 className="mb-2 text-[14px] font-extrabold text-[#292336]">
                Indoors / Outside
              </h3>
              <div className="flex flex-wrap gap-1.5">
                <ChoicePill
                  surface="sheet"
                  active={settings.length === 0}
                  onClick={() => setSettings([])}
                >
                  Indoors or outside
                </ChoicePill>
                {PLACE_SETTING_OPTIONS.map((option) => {
                  const active = settings.includes(option.id);
                  return (
                    <ChoicePill
                      key={option.id}
                      surface="sheet"
                      active={active}
                      onClick={() =>
                        setSettings((prev) =>
                          active
                            ? prev.filter((item) => item !== option.id)
                            : [...prev, option.id]
                        )
                      }
                    >
                      {option.label}
                    </ChoicePill>
                  );
                })}
              </div>
            </section>
          ) : null}

          <section
            className="border-t border-[#EAE1D4]/70 pt-4"
            aria-label="Price"
          >
            <h3 className="mb-2 text-[14px] font-extrabold text-[#292336]">
              Price
            </h3>
            <div className="flex flex-wrap gap-1.5">
              <ChoicePill
                surface="sheet"
                active={prices.length === 0}
                onClick={() => setPrices([])}
              >
                Any price
              </ChoicePill>
              {PRICE_OPTIONS.map((option) => {
                const active = prices.includes(option.id);
                return (
                  <ChoicePill
                    key={option.id}
                    surface="sheet"
                    active={active}
                    onClick={() =>
                      setPrices((prev) =>
                        active
                          ? prev.filter((id) => id !== option.id)
                          : [...prev, option.id as PriceBucket]
                      )
                    }
                  >
                    {option.label}
                  </ChoicePill>
                );
              })}
            </div>
          </section>
        </MobileMoreFiltersSheet>
      </section>

      <p className="mt-5 text-[13px] font-semibold text-[#6B6578]">
        {filtered.length}{" "}
        {filtered.length === 1 ? singularLabel : pluralLabel}
        {submittedSearch.trim() ? ` matching “${submittedSearch.trim()}”` : ""}
      </p>

      {filtered.length === 0 ? (
        <p className="sketch-card-dashed mt-6 bg-[#FAF7F2] px-4 py-6 text-sm text-[#5A5466]">
          No {pluralLabel} match those filters. Try a different search.
        </p>
      ) : (
        <>
          <div className="mt-5 space-y-6 md:hidden">
            {mobileCategoryGroups.map((group) => (
              <MobileSquareCardRail
                key={group.key}
                title={group.label}
                headingId={`orgs-cat-${group.key}`}
                count={group.items.length}
                ariaLabel={`${group.label} ${pluralLabel}`}
              >
                {group.items.map((org) => {
                  const media = resolveOrganizationSquareMedia(org);
                  const category =
                    org.categories
                      .map((raw) => normalizePrimaryCategory(raw) ?? raw)
                      .find(
                        (item) => item && !hiddenCategorySet.has(item)
                      ) ??
                    org.venueType ??
                    null;
                  const ageRange = formatOrganizationAgeRange(
                    org.minimumAge,
                    org.maximumAge
                  );
                  const daysSummary = locationHoursSummary(org);
                  const meta =
                    [
                      ageRange !== "All ages" ? ageRange : null,
                      org.crossStreets?.trim() ||
                        daysSummary ||
                        org.venueType ||
                        null,
                      org.admission || org.costStructure || null,
                    ]
                      .filter(Boolean)
                      .join(" · ") || ageRange;

                  return (
                    <li key={org.slug} className={MOBILE_RAIL_CARD_CLASS}>
                      <MobileListingSquareCard
                        title={org.name}
                        href={`/organizations/${org.slug}`}
                        category={category}
                        imageSrc={media.src}
                        imageFit={media.fit}
                        imageAlt={media.alt}
                        textFallback={media.textFallback}
                        secondaryMeta={meta}
                        reviewSummary={reviewSummaries[org.slug]}
                        variant="rail"
                        sizes={MOBILE_RAIL_IMAGE_SIZES}
                      />
                    </li>
                  );
                })}
              </MobileSquareCardRail>
            ))}
          </div>

          <ul
            className={`mt-7 ${DESKTOP_SQUARE_GRID_CLASS}`}
            aria-label={pluralLabel}
          >
            {filtered.map((org) => {
              const media = resolveOrganizationSquareMedia(org);
              const category =
                org.categories
                  .map((raw) => normalizePrimaryCategory(raw) ?? raw)
                  .find((item) => item && !hiddenCategorySet.has(item)) ??
                org.venueType ??
                null;
              const ageRange = formatOrganizationAgeRange(
                org.minimumAge,
                org.maximumAge
              );
              const daysSummary = locationHoursSummary(org);
              const meta =
                [
                  ageRange !== "All ages" ? ageRange : null,
                  org.crossStreets?.trim() ||
                    daysSummary ||
                    org.venueType ||
                    null,
                  org.admission || org.costStructure || null,
                ]
                  .filter(Boolean)
                  .join(" · ") || ageRange;

              return (
                <li key={org.slug}>
                  <MobileListingSquareCard
                    title={org.name}
                    href={`/organizations/${org.slug}`}
                    category={category}
                    imageSrc={media.src}
                    imageFit={media.fit}
                    imageAlt={media.alt}
                    textFallback={media.textFallback}
                    secondaryMeta={meta}
                    reviewSummary={reviewSummaries[org.slug]}
                    variant="rail"
                    sizes={DESKTOP_SQUARE_IMAGE_SIZES}
                  />
                </li>
              );
            })}
          </ul>
        </>
      )}
    </div>
  );
}

function FilterChip({
  id,
  label,
  open,
  active,
  onClick,
  menuAlign = "start",
  fullWidthOnMobile = false,
  children,
}: {
  id: string;
  label: string;
  open: boolean;
  active: boolean;
  onClick: () => void;
  menuAlign?: "start" | "end";
  fullWidthOnMobile?: boolean;
  children: ReactNode;
}) {
  return (
    <div className={fullWidthOnMobile ? "static md:relative" : "relative"}>
      <button
        type="button"
        aria-expanded={open}
        aria-controls={id}
        onClick={onClick}
        className={`inline-flex items-center whitespace-nowrap bg-white font-semibold text-[#292336] ${
          fullWidthOnMobile
            ? "gap-1 px-2.5 py-1.5 text-[12px] md:gap-1.5 md:px-3.5 md:py-2 md:text-[13px]"
            : "gap-1.5 px-3 py-1.5 text-[12.5px] sm:px-3.5 sm:py-2 sm:text-[13px]"
        } ${active || open ? "sketch-pill-active" : "sketch-pill"}`}
      >
        <span>{label}</span>
        <ChevronDown className="h-3.5 w-3.5 text-[#292336]/65" aria-hidden />
      </button>
      {open ? (
        <div
          id={id}
          className={`sketch-card absolute z-[60] mt-2 max-h-[min(24rem,70vh)] overflow-auto bg-white p-2 shadow-[0_8px_20px_rgba(120,104,84,0.08)] ${
            fullWidthOnMobile
              ? `left-0 right-0 w-full md:w-64 ${
                  menuAlign === "end"
                    ? "md:left-auto md:right-0"
                    : "md:right-auto md:left-0"
                }`
              : `w-64 max-w-[calc(100vw-2rem)] ${
                  menuAlign === "end" ? "right-0" : "left-0"
                }`
          }`}
        >
          {children}
        </div>
      ) : null}
    </div>
  );
}

function MenuButton({
  children,
  onClick,
  active = false,
}: {
  children: ReactNode;
  onClick: () => void;
  active?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`w-full rounded-xl px-3 py-2 text-left text-sm font-semibold ${
        active ? "bg-[#292336] text-white" : "text-[#292336] hover:bg-[#FFD333] hover:text-[#292336]"
      }`}
    >
      {children}
    </button>
  );
}

function ChoicePill({
  children,
  active,
  onClick,
  surface = "popover",
}: {
  children: ReactNode;
  active: boolean;
  onClick: () => void;
  surface?: "popover" | "sheet";
}) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={`px-2.5 py-1 text-xs font-bold ${
        active
          ? "sketch-pill-active bg-[#292336] text-white"
          : surface === "sheet"
            ? "sketch-pill bg-white text-[#292336]"
            : "sketch-pill bg-[#FBF8F3] text-[#292336]"
      }`}
    >
      {children}
    </button>
  );
}
