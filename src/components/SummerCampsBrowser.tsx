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
import GroupedActivityCard from "@/components/GroupedActivityCard";
import {
  MobileListingSquareCard,
  MobileSquareCardRail,
} from "@/components/MobileListingSquareCard";
import {
  activityOrgName,
  activitySquareMeta,
  displayPrimaryCategory,
  groupItemsByCategory,
  resolveActivitySquareMedia,
} from "@/lib/activity-card-media";
import { LOCATION_BANDS } from "@/lib/location-bands";
import {
  filterSummerCamps,
  SUMMER_CAMP_HOURS_OPTIONS,
  SUMMER_CAMP_PRICE_OPTIONS,
  SUMMER_CAMP_TYPE_OPTIONS,
  SUMMER_CAMP_WEEKS,
  type SummerCampHoursId,
  type SummerCampPriceId,
  type SummerCampTypeId,
  type SummerCampWeekId,
} from "@/lib/summer-camps";
import type { EnrichedActivity } from "@/types";

type Props = {
  activities: EnrichedActivity[];
};

type MenuId = "age" | "weeks" | "hours" | "type" | "where" | "price";

const AGE_OPTIONS = Array.from({ length: 19 }, (_, age) => ({
  value: age,
  label: age === 0 ? "Under 1" : String(age),
}));

function chipLabel(base: string, values: string[]): string {
  if (values.length === 0) return base;
  if (values.length === 1) return values[0];
  return `${values.length} selected`;
}

export default function SummerCampsBrowser({ activities }: Props) {
  const baseId = useId();
  const rootRef = useRef<HTMLElement>(null);
  const [openMenu, setOpenMenu] = useState<MenuId | null>(null);
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const [search, setSearch] = useState("");
  const [submittedSearch, setSubmittedSearch] = useState("");
  const [ages, setAges] = useState<number[]>([]);
  const [weeks, setWeeks] = useState<SummerCampWeekId[]>([]);
  const [hours, setHours] = useState<SummerCampHoursId[]>([]);
  const [types, setTypes] = useState<SummerCampTypeId[]>([]);
  const [locationBands, setLocationBands] = useState<string[]>([]);
  const [weeklyPrices, setWeeklyPrices] = useState<SummerCampPriceId[]>([]);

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

  const filtered = useMemo(() => {
    return filterSummerCamps(activities, {
      search: submittedSearch,
      ages,
      weeks,
      hours,
      types,
      locationBands,
      weeklyPrices,
    });
  }, [
    activities,
    submittedSearch,
    ages,
    weeks,
    hours,
    types,
    locationBands,
    weeklyPrices,
  ]);

  const mobileCategoryGroups = useMemo(
    () =>
      groupItemsByCategory(filtered, (activity) =>
        displayPrimaryCategory(activity["Primary Category"])
      ),
    [filtered]
  );

  const hasFilters =
    Boolean(search.trim()) ||
    Boolean(submittedSearch.trim()) ||
    ages.length > 0 ||
    weeks.length > 0 ||
    hours.length > 0 ||
    types.length > 0 ||
    locationBands.length > 0 ||
    weeklyPrices.length > 0;

  function clearFilters() {
    setOpenMenu(null);
    setSearch("");
    setSubmittedSearch("");
    setAges([]);
    setWeeks([]);
    setHours([]);
    setTypes([]);
    setLocationBands([]);
    setWeeklyPrices([]);
  }

  function toggleMenu(id: MenuId) {
    setOpenMenu((prev) => (prev === id ? null : id));
  }

  const ageLabel =
    ages.length === 0
      ? "Age"
      : ages.length === 1
        ? ages[0] === 0
          ? "Under 1"
          : `Age ${ages[0]}`
        : `${ages.length} ages`;

  const weeksLabel = chipLabel(
    "Weeks",
    weeks.map(
      (id) => SUMMER_CAMP_WEEKS.find((w) => w.id === id)?.label ?? id
    )
  );
  const hoursLabel = chipLabel(
    "Hours",
    hours.map(
      (id) => SUMMER_CAMP_HOURS_OPTIONS.find((h) => h.id === id)?.label ?? id
    )
  );
  const typeLabel = chipLabel(
    "Type",
    types.map(
      (id) => SUMMER_CAMP_TYPE_OPTIONS.find((t) => t.id === id)?.label ?? id
    )
  );
  const whereLabel = chipLabel(
    "Where",
    locationBands.map(
      (id) => LOCATION_BANDS.find((band) => band.id === id)?.label ?? id
    )
  );
  const priceLabel = chipLabel(
    "Price per week",
    weeklyPrices.map(
      (id) => SUMMER_CAMP_PRICE_OPTIONS.find((p) => p.id === id)?.label ?? id
    )
  );

  return (
    <div>
      <section ref={rootRef} aria-label="Search summer camps" className="mt-6">
        <form
          className="sketch-card-storybook bg-[#FBF8F3] p-3 sm:p-4"
          role="search"
          onSubmit={(event) => {
            event.preventDefault();
            setOpenMenu(null);
            setSubmittedSearch(search.trim());
          }}
        >
          <label className="sr-only" htmlFor="summer-camps-search">
            Search summer camps
          </label>
          <div className="sketch-pill flex flex-row items-center gap-1.5 bg-[#FEFDFB] py-1.5 pl-3.5 pr-1.5 focus-within:ring-2 focus-within:ring-[#FFEEAE] sm:gap-2 sm:pl-4">
            <div className="flex min-w-0 flex-1 items-center gap-2">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/icons/hero-search.png"
                alt=""
                className="h-5 w-5 shrink-0 object-contain"
              />
              <input
                id="summer-camps-search"
                type="search"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search summer camps by name, program, or interest..."
                className="min-w-0 flex-1 bg-transparent py-1.5 text-[14px] text-[#292336] placeholder:text-[#292336]/65 focus:outline-none sm:py-2 [&::-webkit-search-cancel-button]:hidden [&::-webkit-search-decoration]:hidden"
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
                className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#FEF5D5] transition hover:bg-[#FBEBB8] sm:h-10 sm:w-10"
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
                className="sketch-pill-gold inline-flex h-9 w-9 shrink-0 items-center justify-center bg-[#FFEEAE] text-[13px] font-bold text-[#292336] transition hover:bg-[#F6E39A] sm:h-auto sm:w-auto sm:gap-2 sm:px-4 sm:py-2"
              >
                <span className="sr-only sm:not-sr-only">Search</span>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src="/icons/hero-search-arrow.png"
                  alt=""
                  className="h-[18px] w-[18px] object-contain"
                />
              </button>
            )}
          </div>

          <div className="mt-3 flex flex-wrap items-center gap-1.5 sm:gap-2">
            <FilterChip
              id={`${baseId}-age`}
              label={ageLabel}
              open={openMenu === "age"}
              active={ages.length > 0}
              onClick={() => toggleMenu("age")}
            >
              <p className="px-3 pb-1.5 pt-1 text-[11.5px] font-medium text-[#6B6578]">
                Child&apos;s age by the start of camp
              </p>
              <MenuButton onClick={() => setAges([])}>All ages</MenuButton>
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
              id={`${baseId}-weeks`}
              label={weeksLabel}
              open={openMenu === "weeks"}
              active={weeks.length > 0}
              onClick={() => toggleMenu("weeks")}
            >
              <MenuButton onClick={() => setWeeks([])}>Any week</MenuButton>
              <div className="mt-1 space-y-0.5 border-t border-[#EFE9DF] pt-1">
                {SUMMER_CAMP_WEEKS.map((week) => {
                  const checked = weeks.includes(week.id);
                  return (
                    <label
                      key={week.id}
                      className="flex cursor-pointer items-center gap-2.5 rounded-xl px-2.5 py-1.5 hover:bg-[#F7F3EC]"
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() =>
                          setWeeks((prev) =>
                            checked
                              ? prev.filter((id) => id !== week.id)
                              : [...prev, week.id]
                          )
                        }
                        className="accent-[#292336]"
                      />
                      <span className="text-sm font-semibold text-[#292336]">
                        {week.label}
                      </span>
                    </label>
                  );
                })}
              </div>
            </FilterChip>

            <FilterChip
              id={`${baseId}-hours`}
              label={hoursLabel}
              open={openMenu === "hours"}
              active={hours.length > 0}
              onClick={() => toggleMenu("hours")}
            >
              <MenuButton onClick={() => setHours([])}>Any hours</MenuButton>
              {SUMMER_CAMP_HOURS_OPTIONS.map((option) => {
                const active = hours.includes(option.id);
                return (
                  <MenuButton
                    key={option.id}
                    active={active}
                    onClick={() =>
                      setHours((prev) =>
                        active
                          ? prev.filter((id) => id !== option.id)
                          : [...prev, option.id]
                      )
                    }
                  >
                    {option.label}
                  </MenuButton>
                );
              })}
            </FilterChip>

            <FilterChip
              id={`${baseId}-type`}
              label={typeLabel}
              open={openMenu === "type"}
              active={types.length > 0}
              onClick={() => toggleMenu("type")}
              menuClassName="w-72"
            >
              <MenuButton onClick={() => setTypes([])}>Any type</MenuButton>
              <div className="flex flex-wrap gap-1.5 p-1">
                {SUMMER_CAMP_TYPE_OPTIONS.map((option) => {
                  const active = types.includes(option.id);
                  return (
                    <ChoicePill
                      key={option.id}
                      active={active}
                      onClick={() =>
                        setTypes((prev) =>
                          active
                            ? prev.filter((id) => id !== option.id)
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
              id={`${baseId}-price`}
              label={priceLabel}
              open={openMenu === "price"}
              active={weeklyPrices.length > 0}
              onClick={() => toggleMenu("price")}
              menuAlign="end"
            >
              <MenuButton onClick={() => setWeeklyPrices([])}>
                Any price
              </MenuButton>
              {SUMMER_CAMP_PRICE_OPTIONS.map((option) => {
                const active = weeklyPrices.includes(option.id);
                return (
                  <MenuButton
                    key={option.id}
                    active={active}
                    onClick={() =>
                      setWeeklyPrices((prev) =>
                        active
                          ? prev.filter((id) => id !== option.id)
                          : [...prev, option.id]
                      )
                    }
                  >
                    {option.label}
                  </MenuButton>
                );
              })}
            </FilterChip>

            {hasFilters ? (
              <button
                type="button"
                onClick={clearFilters}
                className="inline-flex items-center rounded-full border border-[#292336]/25 bg-white px-3.5 py-2 text-[13px] font-bold text-[#292336] hover:border-[#292336]/45"
              >
                Clear filters
              </button>
            ) : null}
          </div>
        </form>
      </section>

      <p className="mt-5 text-[13px] font-semibold text-[#6B6578]">
        {filtered.length}{" "}
        {filtered.length === 1 ? "summer camp" : "summer camps"}
        {submittedSearch.trim() ? ` matching “${submittedSearch.trim()}”` : ""}
      </p>

      {filtered.length === 0 ? (
        <p className="sketch-card-dashed mt-6 bg-[#FAF7F2] px-4 py-6 text-sm text-[#5A5466]">
          No summer camps match those filters. Try widening your search or
          clearing a filter.
        </p>
      ) : (
        <>
          <div className="mt-5 space-y-6 md:hidden">
            {mobileCategoryGroups.map((group) => (
              <MobileSquareCardRail
                key={group.key}
                title={group.label}
                headingId={`summer-camps-cat-${group.key}`}
                count={group.items.length}
                ariaLabel={`${group.label} summer camps`}
                itemCount={group.items.length}
              >
                {group.items.map((activity) => {
                  const org = activityOrgName(activity);
                  const category = displayPrimaryCategory(
                    activity["Primary Category"]
                  );
                  const media = resolveActivitySquareMedia(activity, org);
                  return (
                    <li
                      key={activity["Activity ID"]}
                      className="w-[154px] shrink-0 snap-start"
                    >
                      <MobileListingSquareCard
                        title={activity["Activity Name"]}
                        href={`/activities/${activity["Activity ID"]}`}
                        orgName={org}
                        category={category}
                        imageSrc={media.src}
                        imageFit={media.fit}
                        imageAlt={media.alt}
                        textFallback={media.textFallback}
                        secondaryMeta={activitySquareMeta(activity, "price")}
                        sizes="154px"
                      />
                    </li>
                  );
                })}
              </MobileSquareCardRail>
            ))}
          </div>

          <div className="mt-5 hidden gap-5 md:grid md:grid-cols-2 lg:grid-cols-3">
            {filtered.map((activity) => {
              const id = activity["Activity ID"];
              return (
                <GroupedActivityCard
                  key={id}
                  activity={activity}
                  expanded={expandedId === id}
                  onToggle={() =>
                    setExpandedId((current) => (current === id ? null : id))
                  }
                />
              );
            })}
          </div>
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
  menuClassName,
  children,
}: {
  id: string;
  label: string;
  open: boolean;
  active: boolean;
  onClick: () => void;
  menuAlign?: "start" | "end";
  menuClassName?: string;
  children: ReactNode;
}) {
  return (
    <div className="relative">
      <button
        type="button"
        aria-expanded={open}
        aria-controls={id}
        onClick={onClick}
        className={`inline-flex items-center gap-1.5 bg-white px-3 py-1.5 text-[12.5px] font-semibold text-[#292336] sm:px-3.5 sm:py-2 sm:text-[13px] ${
          active || open ? "sketch-pill-active" : "sketch-pill"
        }`}
      >
        <span>{label}</span>
        <ChevronDown className="h-3.5 w-3.5 text-[#292336]/65" aria-hidden />
      </button>
      {open ? (
        <div
          id={id}
          className={`sketch-card absolute z-[60] mt-2 max-h-[min(24rem,70vh)] ${
            menuClassName ?? "w-64"
          } max-w-[calc(100vw-2rem)] overflow-auto bg-white p-2 shadow-[0_8px_20px_rgba(120,104,84,0.08)] ${
            menuAlign === "end" ? "right-0" : "left-0"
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
}: {
  children: ReactNode;
  active: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`px-2.5 py-1 text-xs font-bold ${
        active
          ? "sketch-pill-active bg-[#292336] text-white"
          : "sketch-pill bg-[#FBF8F3] text-[#292336]"
      }`}
    >
      {children}
    </button>
  );
}
