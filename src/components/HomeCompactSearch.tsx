"use client";

import {
  FormEvent,
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
  useTransition,
  type ReactNode,
} from "react";
import { createPortal } from "react-dom";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { ChevronDown, X } from "lucide-react";
import { CATEGORIES, DAY_OPTIONS } from "@/lib/data";
import {
  encodeFilterList,
  resolveActivityFilters,
  type ActivityFilters,
  type StartTimeBucket,
} from "@/lib/activity-filters";
import {
  FORMAT_OPTIONS,
  PRICE_OPTIONS,
  SETTING_OPTIONS,
  TIME_OF_DAY_OPTIONS,
  WHEN_PRESET_OPTIONS,
  type PriceBucket,
  type WhenPreset,
} from "@/lib/filter-options";
import { LOCATION_BANDS } from "@/lib/location-bands";
import { subcategoriesPresentOnActivities } from "@/lib/taxonomy";

const AGE_OPTIONS = Array.from({ length: 19 }, (_, age) => ({
  value: String(age),
  label: age === 0 ? "Under 1" : String(age),
}));

const AFTERSCHOOL_AGE_OPTIONS = [
  { value: "under-5", label: "Under 5" },
  ...Array.from({ length: 14 }, (_, index) => {
    const age = index + 5;
    return { value: String(age), label: String(age) };
  }),
];

const WEEKDAY_OPTIONS = [
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
] as const;

const AFTERSCHOOL_TIME_IDS = ["midday", "afterschool", "evening"] as const;

const UNDER_FIVE_AGES = [0, 1, 2, 3, 4];

const DAY_SHORT: Record<string, string> = {
  Monday: "Mon",
  Tuesday: "Tue",
  Wednesday: "Wed",
  Thursday: "Thu",
  Friday: "Fri",
  Saturday: "Sat",
  Sunday: "Sun",
};

type MenuId =
  | "age"
  | "day"
  | "time"
  | "street"
  | "interest"
  | "format"
  | "price"
  | "more"
  | "subcategory";

export type CompactSearchMode = "home" | "afterschool" | "camps";

type SubcategorySource = {
  "Primary Category"?: string | null;
  Subcategory?: string | null;
};

type Props = {
  resultsPath?: string;
  defaultType?: string;
  mode?: CompactSearchMode;
  subcategoryActivities?: SubcategorySource[];
};

function chipLabel(base: string, values: string[]): string {
  if (values.length === 0) return base;
  if (values.length === 1) return values[0];
  return `${values.length} selected`;
}

function filtersAreActive(filters: ActivityFilters): boolean {
  return (
    Boolean(filters.search.trim()) ||
    filters.ages.length > 0 ||
    filters.days.length > 0 ||
    filters.startTimes.length > 0 ||
    Boolean(filters.whenPreset) ||
    filters.locationBands.length > 0 ||
    filters.categories.length > 0 ||
    filters.activityTypes.length > 0 ||
    filters.subcategories.length > 0 ||
    filters.prices.length > 0 ||
    filters.settings.length > 0 ||
    filters.freeAdmission ||
    filters.openNow
  );
}

function clearedFilters(defaultType: string): ActivityFilters {
  return {
    ...resolveActivityFilters(
      {},
      { defaultType, defaultNeighborhood: "all" }
    ),
    search: "",
    ages: [],
    age: null,
    days: [],
    startTimes: [],
    whenPreset: "",
    locationBands: [],
    categories: [],
    subcategories: [],
    subcategory: "all",
    activityTypes: defaultType !== "all" ? [defaultType] : [],
    activityType: defaultType,
    prices: [],
    settings: [],
    freeAdmission: false,
    openNow: false,
  };
}

export default function HomeCompactSearch({
  resultsPath = "/",
  defaultType = "all",
  mode = "home",
  subcategoryActivities = [],
}: Props) {
  const isHomeMode = mode === "home";
  const isBrowsePage = mode === "afterschool" || mode === "camps";
  const dayOptions = isBrowsePage ? WEEKDAY_OPTIONS : DAY_OPTIONS;
  const timeOptions =
    mode === "afterschool"
      ? TIME_OF_DAY_OPTIONS.filter((option) =>
          (AFTERSCHOOL_TIME_IDS as readonly string[]).includes(option.id)
        ).map((option) =>
          option.id === "afterschool"
            ? { ...option, label: "Afternoon" }
            : option
        )
      : TIME_OF_DAY_OPTIONS;
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [, startTransition] = useTransition();
  const baseId = useId();
  const rootRef = useRef<HTMLElement>(null);

  const fromUrl = resolveActivityFilters(
    Object.fromEntries(searchParams.entries()),
    { defaultType, defaultNeighborhood: "all" }
  );
  const urlKey = searchParams.toString();
  const [draft, setDraft] = useState<ActivityFilters>(fromUrl);
  const [prevUrlKey, setPrevUrlKey] = useState(urlKey);
  const [openMenu, setOpenMenu] = useState<MenuId | null>(null);
  const [mobileMoreOpen, setMobileMoreOpen] = useState(false);
  const [submittedSearch, setSubmittedSearch] = useState<string | null>(
    fromUrl.search.trim() ? fromUrl.search.trim() : null
  );

  if (urlKey !== prevUrlKey) {
    setPrevUrlKey(urlKey);
    setDraft(fromUrl);
    if (fromUrl.search.trim()) setSubmittedSearch(fromUrl.search.trim());
    else if (searchParams.get("searched") !== "1") setSubmittedSearch(null);
  }

  useEffect(() => {
    if (!openMenu) return;
    const onDoc = (e: MouseEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) setOpenMenu(null);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpenMenu(null);
    };
    document.addEventListener("mousedown", onDoc);
    window.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDoc);
      window.removeEventListener("keydown", onKey);
    };
  }, [openMenu]);

  useEffect(() => {
    if (!mobileMoreOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMobileMoreOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKey);
    };
  }, [mobileMoreOpen]);

  const writeUrl = useCallback(
    (next: ActivityFilters) => {
      const params = new URLSearchParams();
      const setList = (key: string, values: string[]) => {
        const encoded = encodeFilterList(values);
        if (encoded) params.set(key, encoded);
      };

      if (next.search.trim()) params.set("search", next.search.trim());
      if (next.lookingFor !== "everything")
        params.set("looking", next.lookingFor);
      setList("category", next.categories);
      setList("subcategory", next.subcategories);
      setList("age", next.ages.map(String));
      setList("day", next.days);
      setList("time", next.startTimes);
      setList("price", next.prices);
      setList("location", next.locationBands);
      setList("setting", next.settings);
      if (next.whenPreset) params.set("when", next.whenPreset);
      if (next.freeAdmission) params.set("free", "1");
      if (next.openNow) params.set("openNow", "1");

      const types =
        next.activityTypes.length > 0
          ? next.activityTypes
          : next.activityType !== "all"
            ? [next.activityType]
            : [];
      if (!(types.length === 1 && types[0] === defaultType) && types.length) {
        setList("type", types);
      }
      params.set("neighborhood", "all");
      params.set("searched", "1");

      const qs = params.toString();
      const target = resultsPath === pathname ? pathname : resultsPath;
      const href = filtersAreActive(next) && qs ? `${target}?${qs}` : target;
      const current = searchParams.toString()
        ? `${pathname}?${searchParams.toString()}`
        : pathname;
      if (href === current) return;
      startTransition(() => {
        router.push(href, { scroll: false });
      });
    },
    [defaultType, pathname, resultsPath, router, searchParams]
  );

  const applyDraft = useCallback(
    (updater: (prev: ActivityFilters) => ActivityFilters) => {
      const next = updater(draft);
      setDraft(next);
      writeUrl(next);
    },
    [draft, writeUrl]
  );

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    setOpenMenu(null);
    setSubmittedSearch(draft.search.trim());
    writeUrl(draft);
  };

  const showSearchClear =
    submittedSearch !== null && draft.search.trim() === submittedSearch;

  const underFiveSelected =
    mode === "afterschool" &&
    UNDER_FIVE_AGES.every((age) => draft.ages.includes(age));
  const visibleAges =
    mode === "afterschool"
      ? draft.ages.filter((age) => age >= 5)
      : draft.ages;
  const ageLabel = (() => {
    if (draft.ages.length === 0) return "Age";
    if (underFiveSelected && visibleAges.length === 0) return "Under 5";
    if (
      !underFiveSelected &&
      visibleAges.length === 1 &&
      mode !== "afterschool"
    ) {
      return visibleAges[0] === 0 ? "Under 1" : `Age ${visibleAges[0]}`;
    }
    if (!underFiveSelected && draft.ages.length === 1) {
      return draft.ages[0] === 0 ? "Under 1" : `Age ${draft.ages[0]}`;
    }
    const count = visibleAges.length + (underFiveSelected ? 1 : 0);
    return `${count} ages`;
  })();

  const whenLabel = draft.whenPreset
    ? WHEN_PRESET_OPTIONS.find((o) => o.id === draft.whenPreset)?.label
    : null;
  const dayActive = draft.days.length > 0 || Boolean(draft.whenPreset);
  const dayLabel = whenLabel
    ? whenLabel
    : chipLabel(
        "Day",
        draft.days.map((day) => DAY_SHORT[day] ?? day)
      );
  const dayChipLabel: ReactNode =
    isHomeMode && !dayActive ? (
      <>
        <span className="md:hidden">Date</span>
        <span className="hidden md:inline">Day</span>
      </>
    ) : (
      dayLabel
    );

  const timeLabel = chipLabel(
    "Time",
    draft.startTimes.map(
      (id) => timeOptions.find((o) => o.id === id)?.label ?? id
    )
  );
  const streetLabel = chipLabel(
    "Where",
    draft.locationBands.map(
      (id) => LOCATION_BANDS.find((band) => band.id === id)?.label ?? id
    )
  );
  const interestLabel = chipLabel("Interest", draft.categories);
  const subcategoryOptions = subcategoriesPresentOnActivities(
    subcategoryActivities,
    draft.categories
  );
  const subcategoryLabel = chipLabel("Subcategories", draft.subcategories);
  const formatLabel = chipLabel("Format", draft.activityTypes);
  const priceLabel = chipLabel(
    "Price",
    draft.prices.map(
      (id) => PRICE_OPTIONS.find((option) => option.id === id)?.label ?? id
    )
  );

  function toggleMenu(id: MenuId) {
    setOpenMenu((prev) => (prev === id ? null : id));
  }

  function toggleValue<T extends string>(
    key: "days" | "categories" | "activityTypes" | "locationBands" | "settings",
    value: T
  ) {
    applyDraft((prev) => {
      const current = prev[key] as string[];
      const next = current.includes(value)
        ? current.filter((item) => item !== value)
        : [...current, value];
      return {
        ...prev,
        [key]: next,
        ...(key === "days" ? { whenPreset: "" as const } : {}),
      };
    });
  }

  const toggleCategory = (category: string) => {
    applyDraft((prev) => {
      const categories = prev.categories.includes(category)
        ? prev.categories.filter((item) => item !== category)
        : [...prev.categories, category];
      const allowed = new Set(
        subcategoriesPresentOnActivities(subcategoryActivities, categories)
      );
      return {
        ...prev,
        categories,
        subcategories: prev.subcategories.filter((item) => allowed.has(item)),
      };
    });
  };

  const toggleSubcategory = (subcategory: string) => {
    applyDraft((prev) => {
      const subcategories = prev.subcategories.includes(subcategory)
        ? prev.subcategories.filter((item) => item !== subcategory)
        : [...prev.subcategories, subcategory];
      return {
        ...prev,
        subcategories,
        subcategory: subcategories[0] ?? "all",
      };
    });
  };

  const togglePrice = (priceId: PriceBucket) => {
    applyDraft((prev) => {
      const prices = prev.prices.includes(priceId)
        ? prev.prices.filter((id) => id !== priceId)
        : [...prev.prices, priceId];
      return {
        ...prev,
        prices,
        freeAdmission: prices.includes("free"),
      };
    });
  };

  const canClear = filtersAreActive(draft) || filtersAreActive(fromUrl);

  const freeSelected = draft.freeAdmission || draft.prices.includes("free");
  const moreActive =
    freeSelected ||
    draft.openNow ||
    draft.settings.length > 0 ||
    (!isBrowsePage && draft.subcategories.length > 0);

  const mobileMoreCount =
    draft.locationBands.length +
    draft.categories.length +
    draft.subcategories.length +
    draft.activityTypes.length +
    draft.prices.length +
    draft.settings.length +
    (draft.freeAdmission && !draft.prices.includes("free") ? 1 : 0) +
    (draft.openNow ? 1 : 0);

  const clearMobileMoreFilters = () => {
    applyDraft((prev) => ({
      ...prev,
      locationBands: [],
      locationBand: "all",
      categories: [],
      category: "all",
      subcategories: [],
      subcategory: "all",
      activityTypes: defaultType !== "all" ? [defaultType] : [],
      activityType: defaultType,
      prices: [],
      settings: [],
      freeAdmission: false,
      openNow: false,
    }));
  };

  return (
    <section ref={rootRef} aria-label="Search activities">
      <form
        onSubmit={onSubmit}
        className={
          isHomeMode
            ? "sketch-card-storybook home-search-mobile-bare bg-transparent p-0 md:bg-[#FBF8F3] md:p-4"
            : "sketch-card-storybook bg-[#FBF8F3] p-3 sm:p-4"
        }
      >
        <div
          className={
            isHomeMode
              ? "sketch-pill flex flex-row items-center gap-1.5 bg-[#FEFDFB] py-1.5 pl-4 pr-1.5 shadow-[0_2px_10px_rgba(41,35,54,0.05)] focus-within:ring-2 focus-within:ring-[#FFEEAE] md:gap-2 md:shadow-none"
              : "sketch-pill flex flex-col gap-2 bg-[#FEFDFB] p-1.5 sm:flex-row sm:items-center sm:py-1.5 sm:pl-4 sm:pr-1.5"
          }
        >
          <div
            className={
              isHomeMode
                ? "flex min-w-0 flex-1 items-center gap-2"
                : "flex min-w-0 flex-1 items-center gap-2 px-2 sm:px-0"
            }
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/icons/hero-search.png"
              alt=""
              className="h-5 w-5 shrink-0 object-contain"
            />
            <input
              type="search"
              value={draft.search}
              onChange={(e) =>
                setDraft((prev) => ({ ...prev, search: e.target.value }))
              }
              placeholder="Search activities, camps, classes & more..."
              className="min-w-0 flex-1 bg-transparent py-2 text-[14px] text-[#292336] placeholder:text-[#292336]/60 focus:outline-none [&::-webkit-search-cancel-button]:hidden [&::-webkit-search-decoration]:hidden"
              aria-label="Search activities, camps, classes and more"
              autoComplete="off"
            />
          </div>
          {showSearchClear ? (
            <button
              type="button"
              aria-label="Clear search"
              onClick={() => {
                setSubmittedSearch(null);
                applyDraft((prev) => ({
                  ...prev,
                  search: "",
                }));
              }}
              className={
                isHomeMode
                  ? "inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#FEF5D5] transition hover:bg-[#FBEBB8] md:h-10 md:w-10"
                  : "inline-flex h-11 w-full shrink-0 items-center justify-center rounded-full bg-[#FEF5D5] transition hover:bg-[#FBEBB8] sm:h-10 sm:w-10"
              }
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
              className={
                isHomeMode
                  ? "sketch-pill-gold inline-flex h-9 w-9 shrink-0 items-center justify-center bg-[#FFEEAE] text-[13px] font-bold text-[#292336] transition hover:bg-[#F6E39A] md:h-auto md:w-auto md:gap-2 md:px-4 md:py-2"
                  : "sketch-pill-gold inline-flex w-full shrink-0 items-center justify-center gap-2 bg-[#FFEEAE] px-4 py-2.5 text-[13px] font-bold text-[#292336] transition hover:bg-[#F6E39A] sm:w-auto sm:py-2"
              }
            >
              <span className={isHomeMode ? "sr-only md:not-sr-only" : ""}>
                Search
              </span>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/icons/hero-search-arrow.png"
                alt=""
                className="h-[18px] w-[18px] object-contain"
              />
            </button>
          )}
        </div>

        <div
          className={
            isHomeMode
              ? "relative mt-3 flex flex-wrap items-center gap-1.5 md:gap-2"
              : "mt-3 flex flex-wrap gap-2"
          }
        >
          <FilterChip
            id={`${baseId}-age`}
            label={ageLabel}
            open={openMenu === "age"}
            active={draft.ages.length > 0}
            fullWidthOnMobile={isHomeMode}
            onClick={() => toggleMenu("age")}
          >
            <MenuButton
              onClick={() =>
                applyDraft((prev) => ({ ...prev, ages: [], age: null }))
              }
            >
              All ages
            </MenuButton>
            <div className="flex flex-wrap gap-1.5 p-1">
              {(mode === "afterschool"
                ? AFTERSCHOOL_AGE_OPTIONS
                : AGE_OPTIONS
              ).map((opt) => {
                const active =
                  opt.value === "under-5"
                    ? underFiveSelected
                    : draft.ages.map(String).includes(opt.value);
                return (
                  <ChoicePill
                    key={opt.value}
                    active={active}
                    onClick={() => {
                      applyDraft((prev) => {
                        let next: number[];
                        if (opt.value === "under-5") {
                          next = active
                            ? prev.ages.filter(
                                (age) => !UNDER_FIVE_AGES.includes(age)
                              )
                            : Array.from(
                                new Set([...prev.ages, ...UNDER_FIVE_AGES])
                              );
                        } else {
                          next = active
                            ? prev.ages.filter(
                                (age) => String(age) !== opt.value
                              )
                            : [...prev.ages, Number(opt.value)];
                        }
                        next.sort((a, b) => a - b);
                        return {
                          ...prev,
                          ages: next,
                          age: next.length === 1 ? next[0] : null,
                        };
                      });
                    }}
                  >
                    {opt.label}
                  </ChoicePill>
                );
              })}
            </div>
          </FilterChip>

          <FilterChip
            id={`${baseId}-day`}
            label={dayChipLabel}
            open={openMenu === "day"}
            active={dayActive}
            fullWidthOnMobile={isHomeMode}
            onClick={() => toggleMenu("day")}
          >
            <MenuButton
              onClick={() =>
                applyDraft((prev) => ({ ...prev, days: [], whenPreset: "" }))
              }
            >
              Any day
            </MenuButton>
            {!isBrowsePage &&
              WHEN_PRESET_OPTIONS.filter((option) => option.id !== "custom").map(
                (option) => (
                  <MenuButton
                    key={option.id}
                    active={draft.whenPreset === option.id}
                    onClick={() =>
                      applyDraft((prev) => ({
                        ...prev,
                        whenPreset: option.id as WhenPreset,
                        days: [],
                      }))
                    }
                  >
                    {option.label}
                  </MenuButton>
                )
              )}
            <div
              className={`flex flex-wrap gap-1.5 p-2 ${
                isBrowsePage ? "" : "mt-1 border-t border-[#EFE9DF]"
              }`}
            >
              {dayOptions.map((day) => (
                <ChoicePill
                  key={day}
                  active={draft.days.includes(day)}
                  onClick={() => toggleValue("days", day)}
                >
                  {DAY_SHORT[day] ?? day}
                </ChoicePill>
              ))}
            </div>
          </FilterChip>

          <FilterChip
            id={`${baseId}-time`}
            label={timeLabel}
            open={openMenu === "time"}
            active={draft.startTimes.length > 0}
            fullWidthOnMobile={isHomeMode}
            onClick={() => toggleMenu("time")}
            menuAlign="end"
          >
            <MenuButton
              onClick={() =>
                applyDraft((prev) => ({ ...prev, startTimes: [] }))
              }
            >
              Any time
            </MenuButton>
            {timeOptions.map((option) => {
              const active = draft.startTimes.includes(
                option.id as StartTimeBucket
              );
              return (
                <MenuButton
                  key={option.id}
                  active={active}
                  onClick={() =>
                    applyDraft((prev) => ({
                      ...prev,
                      startTimes: prev.startTimes.includes(
                        option.id as StartTimeBucket
                      )
                        ? prev.startTimes.filter((id) => id !== option.id)
                        : [...prev.startTimes, option.id as StartTimeBucket],
                    }))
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

          <div className={isHomeMode ? "hidden md:contents" : "contents"}>
            <FilterChip
              id={`${baseId}-street`}
              label={streetLabel}
              open={openMenu === "street"}
              active={draft.locationBands.length > 0}
              onClick={() => toggleMenu("street")}
            >
              <MenuButton
                onClick={() =>
                  applyDraft((prev) => ({ ...prev, locationBands: [] }))
                }
              >
                Entire UWS
              </MenuButton>
              <div className="flex flex-wrap gap-1.5 p-1">
                {LOCATION_BANDS.map((band) => (
                  <ChoicePill
                    key={band.id}
                    active={draft.locationBands.includes(band.id)}
                    onClick={() => toggleValue("locationBands", band.id)}
                  >
                    {band.label}
                  </ChoicePill>
                ))}
              </div>
            </FilterChip>

            <FilterChip
              id={`${baseId}-interest`}
              label={interestLabel}
              open={openMenu === "interest"}
              active={draft.categories.length > 0}
              onClick={() => toggleMenu("interest")}
            >
              <MenuButton
                onClick={() =>
                  applyDraft((prev) => ({
                    ...prev,
                    categories: [],
                    subcategories: [],
                    subcategory: "all",
                  }))
                }
              >
                Any interest
              </MenuButton>
              <div className="flex flex-wrap gap-1.5 p-1">
                {CATEGORIES.map((category) => (
                  <ChoicePill
                    key={category}
                    active={draft.categories.includes(category)}
                    onClick={() => toggleCategory(category)}
                  >
                    {category}
                  </ChoicePill>
                ))}
              </div>
            </FilterChip>

            {isBrowsePage ? (
              <FilterChip
                id={`${baseId}-subcategory`}
                label={subcategoryLabel}
                open={openMenu === "subcategory"}
                active={draft.subcategories.length > 0}
                onClick={() => toggleMenu("subcategory")}
              >
                <MenuButton
                  onClick={() =>
                    applyDraft((prev) => ({
                      ...prev,
                      subcategories: [],
                      subcategory: "all",
                    }))
                  }
                >
                  Any subcategory
                </MenuButton>
                <div className="flex flex-wrap gap-1.5 p-1">
                  {subcategoryOptions.map((subcategory) => (
                    <ChoicePill
                      key={subcategory}
                      active={draft.subcategories.includes(subcategory)}
                      onClick={() => toggleSubcategory(subcategory)}
                    >
                      {subcategory}
                    </ChoicePill>
                  ))}
                </div>
              </FilterChip>
            ) : null}

            {!isBrowsePage ? (
              <>
                <FilterChip
                  id={`${baseId}-format`}
                  label={formatLabel}
                  open={openMenu === "format"}
                  active={draft.activityTypes.length > 0}
                  onClick={() => toggleMenu("format")}
                  menuAlign="end"
                >
                  <MenuButton
                    onClick={() =>
                      applyDraft((prev) => ({
                        ...prev,
                        activityTypes: [],
                        activityType: "all",
                      }))
                    }
                  >
                    Any format
                  </MenuButton>
                  <div className="flex flex-wrap gap-1.5 p-1">
                    {FORMAT_OPTIONS.map((format) => (
                      <ChoicePill
                        key={format}
                        active={draft.activityTypes.includes(format)}
                        onClick={() => toggleValue("activityTypes", format)}
                      >
                        {format}
                      </ChoicePill>
                    ))}
                  </div>
                </FilterChip>

                <FilterChip
                  id={`${baseId}-price`}
                  label={priceLabel}
                  open={openMenu === "price"}
                  active={draft.prices.length > 0}
                  onClick={() => toggleMenu("price")}
                >
                  <MenuButton
                    onClick={() =>
                      applyDraft((prev) => ({
                        ...prev,
                        prices: [],
                        freeAdmission: false,
                      }))
                    }
                  >
                    Any price
                  </MenuButton>
                  {PRICE_OPTIONS.map((option) => {
                    const active = draft.prices.includes(option.id);
                    return (
                      <MenuButton
                        key={option.id}
                        active={active}
                        onClick={() => togglePrice(option.id)}
                      >
                        {option.label}
                      </MenuButton>
                    );
                  })}
                </FilterChip>

                <FilterChip
                  id={`${baseId}-more`}
                  label={moreActive ? "More Filters · on" : "More Filters"}
                  open={openMenu === "more"}
                  active={moreActive}
                  icon={
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src="/icons/hero-more-filters.png"
                      alt=""
                      className="h-4 w-4 object-contain"
                    />
                  }
                  onClick={() => toggleMenu("more")}
                  menuAlign="end"
                  menuClassName={!isBrowsePage ? "w-80" : undefined}
                >
                  <label className="flex cursor-pointer items-center gap-2 rounded-xl px-2 py-2 hover:bg-[#F7F3EC]">
                    <input
                      type="checkbox"
                      checked={freeSelected}
                      onChange={(e) =>
                        applyDraft((prev) => {
                          const withoutFree = prev.prices.filter(
                            (id) => id !== "free"
                          );
                          return {
                            ...prev,
                            freeAdmission: e.target.checked,
                            prices: e.target.checked
                              ? [...withoutFree, "free"]
                              : withoutFree,
                          };
                        })
                      }
                      className="accent-[#292336]"
                    />
                    <span className="text-sm font-semibold text-[#292336]">
                      Free admission
                    </span>
                  </label>
                  <label className="flex cursor-pointer items-center gap-2 rounded-xl px-2 py-2 hover:bg-[#F7F3EC]">
                    <input
                      type="checkbox"
                      checked={draft.openNow}
                      onChange={(e) =>
                        applyDraft((prev) => ({
                          ...prev,
                          openNow: e.target.checked,
                        }))
                      }
                      className="accent-[#292336]"
                    />
                    <span className="text-sm font-semibold text-[#292336]">
                      Open now
                    </span>
                  </label>
                  <div className="mt-1 sketch-border-t px-1 pt-2">
                    <p className="px-1 text-[11px] font-extrabold uppercase tracking-[0.12em] text-[#8A8494]">
                      Indoor / Outdoor
                    </p>
                    <div className="mt-2 flex flex-wrap gap-1.5 p-1">
                      {SETTING_OPTIONS.map((setting) => (
                        <ChoicePill
                          key={setting}
                          active={draft.settings.includes(setting)}
                          onClick={() => toggleValue("settings", setting)}
                        >
                          {setting}
                        </ChoicePill>
                      ))}
                    </div>
                  </div>
                  {!isBrowsePage ? (
                    <div className="mt-1 sketch-border-t px-1 pt-2">
                      <p className="px-1 text-[11px] font-extrabold uppercase tracking-[0.12em] text-[#8A8494]">
                        Subcategories
                      </p>
                      <div className="mt-2 flex max-h-48 flex-wrap gap-1.5 overflow-y-auto p-1">
                        {subcategoryOptions.map((subcategory) => (
                          <ChoicePill
                            key={subcategory}
                            active={draft.subcategories.includes(subcategory)}
                            onClick={() => toggleSubcategory(subcategory)}
                          >
                            {subcategory}
                          </ChoicePill>
                        ))}
                      </div>
                    </div>
                  ) : null}
                  <button
                    type="button"
                    onClick={() =>
                      applyDraft((prev) => ({
                        ...prev,
                        freeAdmission: false,
                        openNow: false,
                        prices: prev.prices.filter((id) => id !== "free"),
                        settings: [],
                        subcategories: [],
                        subcategory: "all",
                      }))
                    }
                    className="px-2 py-2 text-left text-xs font-semibold text-[#292336]/65 underline"
                  >
                    Clear more filters
                  </button>
                </FilterChip>
              </>
            ) : null}
          </div>

          {isHomeMode ? (
            <button
              type="button"
              aria-haspopup="dialog"
              aria-expanded={mobileMoreOpen}
              onClick={() => {
                setOpenMenu(null);
                setMobileMoreOpen(true);
              }}
              className={`inline-flex items-center gap-1.5 bg-white px-3 py-1.5 text-[12.5px] font-semibold text-[#292336] md:hidden ${
                mobileMoreCount > 0 || mobileMoreOpen
                  ? "sketch-pill-active"
                  : "sketch-pill"
              }`}
            >
              <span>More filters</span>
              {mobileMoreCount > 0 ? (
                <span className="inline-flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-[#FFEEAE] px-1 text-[11px] font-extrabold leading-none text-[#292336]">
                  {mobileMoreCount}
                </span>
              ) : null}
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/icons/hero-more-filters.png"
                alt=""
                className="h-3.5 w-3.5 shrink-0 object-contain"
              />
            </button>
          ) : null}

          {canClear ? (
            <button
              type="button"
              onClick={() => {
                setOpenMenu(null);
                setMobileMoreOpen(false);
                setSubmittedSearch(null);
                applyDraft(() => clearedFilters(defaultType));
              }}
              className={
                isHomeMode
                  ? "inline-flex items-center rounded-full border border-[#292336]/25 bg-white px-3 py-1.5 text-[12.5px] font-bold text-[#292336] hover:border-[#292336]/45 md:px-3.5 md:py-2 md:text-[13px]"
                  : "inline-flex items-center rounded-full border border-[#292336]/25 bg-white px-3.5 py-2 text-[13px] font-bold text-[#292336] hover:border-[#292336]/45"
              }
            >
              Clear filters
            </button>
          ) : null}
        </div>
      </form>

      {isHomeMode && mobileMoreOpen && typeof document !== "undefined"
        ? createPortal(
            <div
              className="fixed inset-0 z-[70] flex flex-col justify-end md:hidden"
              role="dialog"
              aria-modal="true"
              aria-labelledby={`${baseId}-mobile-more-title`}
            >
              <div
                className="animate-sheet-backdrop absolute inset-0 bg-[#292336]/45 backdrop-blur-[1.5px]"
                onClick={() => setMobileMoreOpen(false)}
                aria-hidden
              />

              <div className="animate-sheet-up relative flex max-h-[88dvh] w-full flex-col rounded-t-[28px] bg-[#FAF7F2] shadow-[0_-12px_40px_rgba(41,35,54,0.2)]">
                <div className="flex justify-center pt-3 pb-1">
                  <div
                    className="h-1 w-10 rounded-full bg-[#D8D0C4]"
                    aria-hidden
                  />
                </div>

                <div className="flex items-center justify-between border-b border-[#EAE1D4]/70 px-5 pb-3 pt-1">
                  <div className="flex items-center gap-2">
                    <h2
                      id={`${baseId}-mobile-more-title`}
                      className="font-heading text-[19px] font-extrabold tracking-tight text-[#292336]"
                    >
                      More filters
                    </h2>
                    {mobileMoreCount > 0 ? (
                      <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-[#FFEEAE] px-1.5 text-[11px] font-extrabold text-[#292336]">
                        {mobileMoreCount}
                      </span>
                    ) : null}
                  </div>
                  <button
                    type="button"
                    onClick={() => setMobileMoreOpen(false)}
                    aria-label="Close more filters"
                    className="-mr-1.5 flex h-9 w-9 items-center justify-center rounded-full text-[#292336]/75 transition-colors hover:bg-[#EFEAE0] hover:text-[#292336]"
                  >
                    <X className="h-5 w-5" strokeWidth={2.25} />
                  </button>
                </div>

                <div className="flex-1 space-y-5 overflow-y-auto overscroll-contain px-5 py-4">
                  {/* Where */}
                  <section aria-label="Where">
                    <h3 className="mb-2 text-[14px] font-extrabold text-[#292336]">
                      Where (UWS)
                    </h3>
                    <div className="flex flex-wrap gap-1.5">
                      <ChoicePill
                        surface="sheet"
                        active={draft.locationBands.length === 0}
                        onClick={() =>
                          applyDraft((prev) => ({
                            ...prev,
                            locationBands: [],
                            locationBand: "all",
                          }))
                        }
                      >
                        Entire UWS
                      </ChoicePill>
                      {LOCATION_BANDS.map((band) => (
                        <ChoicePill
                          key={band.id}
                          surface="sheet"
                          active={draft.locationBands.includes(band.id)}
                          onClick={() => toggleValue("locationBands", band.id)}
                        >
                          {band.label}
                        </ChoicePill>
                      ))}
                    </div>
                  </section>

                  {/* Interest / Category */}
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
                        active={draft.categories.length === 0}
                        onClick={() =>
                          applyDraft((prev) => ({
                            ...prev,
                            categories: [],
                            category: "all",
                            subcategories: [],
                            subcategory: "all",
                          }))
                        }
                      >
                        Any interest
                      </ChoicePill>
                      {CATEGORIES.map((category) => (
                        <ChoicePill
                          key={category}
                          surface="sheet"
                          active={draft.categories.includes(category)}
                          onClick={() => toggleCategory(category)}
                        >
                          {category}
                        </ChoicePill>
                      ))}
                    </div>
                  </section>

                  {/* Price */}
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
                        active={
                          draft.prices.length === 0 && !draft.freeAdmission
                        }
                        onClick={() =>
                          applyDraft((prev) => ({
                            ...prev,
                            prices: [],
                            freeAdmission: false,
                          }))
                        }
                      >
                        Any price
                      </ChoicePill>
                      {PRICE_OPTIONS.map((option) => (
                        <ChoicePill
                          key={option.id}
                          surface="sheet"
                          active={draft.prices.includes(option.id)}
                          onClick={() => togglePrice(option.id)}
                        >
                          {option.label}
                        </ChoicePill>
                      ))}
                    </div>
                  </section>

                  {/* Setting (Indoor / Outdoor) */}
                  <section
                    className="border-t border-[#EAE1D4]/70 pt-4"
                    aria-label="Indoor or outdoor"
                  >
                    <h3 className="mb-2 text-[14px] font-extrabold text-[#292336]">
                      Indoor / Outdoor
                    </h3>
                    <div className="flex flex-wrap gap-1.5">
                      <ChoicePill
                        surface="sheet"
                        active={draft.settings.length === 0}
                        onClick={() =>
                          applyDraft((prev) => ({ ...prev, settings: [] }))
                        }
                      >
                        Any setting
                      </ChoicePill>
                      {SETTING_OPTIONS.map((setting) => (
                        <ChoicePill
                          key={setting}
                          surface="sheet"
                          active={draft.settings.includes(setting)}
                          onClick={() => toggleValue("settings", setting)}
                        >
                          {setting}
                        </ChoicePill>
                      ))}
                    </div>
                  </section>

                  {/* Format */}
                  <section
                    className="border-t border-[#EAE1D4]/70 pt-4"
                    aria-label="Format"
                  >
                    <h3 className="mb-2 text-[14px] font-extrabold text-[#292336]">
                      Format
                    </h3>
                    <div className="flex flex-wrap gap-1.5">
                      <ChoicePill
                        surface="sheet"
                        active={draft.activityTypes.length === 0}
                        onClick={() =>
                          applyDraft((prev) => ({
                            ...prev,
                            activityTypes: [],
                            activityType: "all",
                          }))
                        }
                      >
                        Any format
                      </ChoicePill>
                      {FORMAT_OPTIONS.map((format) => (
                        <ChoicePill
                          key={format}
                          surface="sheet"
                          active={draft.activityTypes.includes(format)}
                          onClick={() => toggleValue("activityTypes", format)}
                        >
                          {format}
                        </ChoicePill>
                      ))}
                    </div>
                  </section>

                  {/* Quick options */}
                  <section
                    className="border-t border-[#EAE1D4]/70 pt-4"
                    aria-label="Quick options"
                  >
                    <h3 className="mb-2 text-[14px] font-extrabold text-[#292336]">
                      Quick options
                    </h3>
                    <div className="flex flex-col gap-1">
                      <label className="flex cursor-pointer items-center gap-2.5 rounded-xl bg-white px-3 py-2.5">
                        <input
                          type="checkbox"
                          checked={freeSelected}
                          onChange={(e) =>
                            applyDraft((prev) => {
                              const withoutFree = prev.prices.filter(
                                (id) => id !== "free"
                              );
                              return {
                                ...prev,
                                freeAdmission: e.target.checked,
                                prices: e.target.checked
                                  ? [...withoutFree, "free"]
                                  : withoutFree,
                              };
                            })
                          }
                          className="h-4 w-4 accent-[#292336]"
                        />
                        <span className="text-[13.5px] font-semibold text-[#292336]">
                          Free admission
                        </span>
                      </label>
                      <label className="flex cursor-pointer items-center gap-2.5 rounded-xl bg-white px-3 py-2.5">
                        <input
                          type="checkbox"
                          checked={draft.openNow}
                          onChange={(e) =>
                            applyDraft((prev) => ({
                              ...prev,
                              openNow: e.target.checked,
                            }))
                          }
                          className="h-4 w-4 accent-[#292336]"
                        />
                        <span className="text-[13.5px] font-semibold text-[#292336]">
                          Open now
                        </span>
                      </label>
                    </div>
                  </section>

                  {/* Subcategories */}
                  {subcategoryOptions.length > 0 ? (
                    <section
                      className="border-t border-[#EAE1D4]/70 pt-4"
                      aria-label="Subcategories"
                    >
                      <h3 className="mb-2 text-[14px] font-extrabold text-[#292336]">
                        Subcategories
                      </h3>
                      <div className="flex max-h-44 flex-wrap gap-1.5 overflow-y-auto pr-0.5">
                        {subcategoryOptions.map((subcategory) => (
                          <ChoicePill
                            key={subcategory}
                            surface="sheet"
                            active={draft.subcategories.includes(subcategory)}
                            onClick={() => toggleSubcategory(subcategory)}
                          >
                            {subcategory}
                          </ChoicePill>
                        ))}
                      </div>
                    </section>
                  ) : null}
                </div>

                <div className="flex items-center justify-between gap-3 border-t border-[#EAE1D4]/70 bg-[#FAF7F2] px-5 pt-3.5 pb-[max(1rem,env(safe-area-inset-bottom))]">
                  <button
                    type="button"
                    disabled={mobileMoreCount === 0}
                    onClick={clearMobileMoreFilters}
                    className="px-2 py-2.5 text-[14px] font-semibold text-[#292336] transition-opacity hover:opacity-75 disabled:cursor-not-allowed disabled:opacity-35"
                  >
                    Clear more
                  </button>
                  <button
                    type="button"
                    onClick={() => setMobileMoreOpen(false)}
                    className="flex-1 rounded-full bg-[#292336] px-5 py-3 text-center text-[14px] font-bold text-white shadow-[0_2px_10px_rgba(41,35,54,0.2)] transition active:scale-[0.99]"
                  >
                    {mobileMoreCount > 0
                      ? `Show results (${mobileMoreCount})`
                      : "Done"}
                  </button>
                </div>
              </div>
            </div>,
            document.body
          )
        : null}
    </section>
  );
}

function FilterChip({
  id,
  label,
  open,
  active,
  onClick,
  icon,
  menuAlign = "start",
  menuClassName,
  fullWidthOnMobile = false,
  children,
}: {
  id: string;
  label: ReactNode;
  open: boolean;
  active: boolean;
  onClick: () => void;
  icon?: ReactNode;
  menuAlign?: "start" | "end";
  menuClassName?: string;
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
        className={`inline-flex items-center gap-1.5 bg-white font-semibold text-[#292336] ${
          fullWidthOnMobile
            ? "px-3 py-1.5 text-[12.5px] md:px-3.5 md:py-2 md:text-[13px]"
            : "px-3.5 py-2 text-[13px]"
        } ${active || open ? "sketch-pill-active" : "sketch-pill"}`}
      >
        <span>{label}</span>
        {icon ?? (
          <ChevronDown className="h-3.5 w-3.5 text-[#292336]/65" aria-hidden />
        )}
      </button>
      {open ? (
        <div
          id={id}
          className={`sketch-card absolute z-[60] mt-2 max-h-[min(24rem,70vh)] overflow-auto bg-white p-2 shadow-[0_8px_20px_rgba(120,104,84,0.08)] ${
            fullWidthOnMobile
              ? `left-0 right-0 w-full ${
                  menuClassName === "w-80" ? "md:w-80" : "md:w-64"
                } ${
                  menuAlign === "end"
                    ? "md:left-auto md:right-0"
                    : "md:right-auto md:left-0"
                }`
              : `${
                  menuClassName ?? "w-64"
                } max-w-[calc(100vw-2rem)] ${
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
        active ? "bg-[#292336] text-white" : "text-[#292336] hover:bg-[#F7F3EC]"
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
