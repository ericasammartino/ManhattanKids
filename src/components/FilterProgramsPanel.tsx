"use client";

import { useCallback, useMemo, useState, useTransition } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { SlidersHorizontal } from "lucide-react";
import HandDrawnIcon from "@/components/HandDrawnIcon";
import { formatFilterAgeLabel } from "@/lib/age-format";
import { CATEGORIES, DAY_OPTIONS, MONTH_OPTIONS } from "@/lib/data";
import { LOCATION_BANDS } from "@/lib/location-bands";
import {
  encodeFilterList,
  resolveActivityFilters,
} from "@/lib/activity-filters";
import { subcategoriesForCategories } from "@/lib/taxonomy";
import MultiSelectMenu from "@/components/MultiSelectMenu";

const AGE_OPTIONS = Array.from({ length: 19 }, (_, age) => ({
  value: String(age),
  label: formatFilterAgeLabel(age),
}));

type Props = {
  resultsPath?: string;
  defaultType?: string;
};

export default function FilterProgramsPanel({
  resultsPath = "/",
  defaultType = "Afterschool Program",
}: Props) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [isPending, startTransition] = useTransition();
  const fromUrl = resolveActivityFilters(
    Object.fromEntries(searchParams.entries()),
    { defaultType, defaultNeighborhood: "all" }
  );
  const urlKey = searchParams.toString();

  const [prevUrlKey, setPrevUrlKey] = useState(urlKey);
  const [categories, setCategories] = useState(fromUrl.categories);
  const [subcategories, setSubcategories] = useState(fromUrl.subcategories);
  const [days, setDays] = useState(fromUrl.days);
  const [months, setMonths] = useState(fromUrl.months);
  const [locationBands, setLocationBands] = useState(fromUrl.locationBands);
  const [ages, setAges] = useState(fromUrl.ages.map(String));

  if (urlKey !== prevUrlKey) {
    setPrevUrlKey(urlKey);
    setCategories(fromUrl.categories);
    setSubcategories(fromUrl.subcategories);
    setDays(fromUrl.days);
    setMonths(fromUrl.months);
    setLocationBands(fromUrl.locationBands);
    setAges(fromUrl.ages.map(String));
  }

  const subcategoryOptions = useMemo(
    () =>
      subcategoriesForCategories(categories).map((s) => ({
        value: s,
        label: s,
      })),
    [categories]
  );

  const writeUrl = useCallback(
    (next: {
      categories: string[];
      subcategories: string[];
      days: string[];
      months: string[];
      locationBands: string[];
      ages: string[];
      clearExtras?: boolean;
    }) => {
      const params = new URLSearchParams(searchParams.toString());
      const setList = (key: string, values: string[]) => {
        const encoded = encodeFilterList(values);
        if (encoded) params.set(key, encoded);
        else params.delete(key);
      };

      setList("category", next.categories);
      setList("subcategory", next.subcategories);
      setList("day", next.days);
      setList("month", next.months);
      setList("location", next.locationBands);
      setList("age", next.ages);

      if (next.clearExtras) {
        params.delete("time");
        params.delete("type");
        params.delete("schedule");
      }
      params.set("neighborhood", "all");

      const qs = params.toString();
      const target = resultsPath === pathname ? pathname : resultsPath;
      startTransition(() => {
        router.replace(qs ? `${target}?${qs}#programs` : `${target}#programs`, {
          scroll: false,
        });
      });
    },
    [pathname, resultsPath, router, searchParams]
  );

  const apply = (patch: Partial<{
    categories: string[];
    subcategories: string[];
    days: string[];
    months: string[];
    locationBands: string[];
    ages: string[];
  }>) => {
    let nextSubs = patch.subcategories ?? subcategories;
    if (patch.categories) {
      const allowed = new Set(subcategoriesForCategories(patch.categories));
      nextSubs = nextSubs.filter((s) => allowed.has(s));
      setCategories(patch.categories);
      setSubcategories(nextSubs);
    }
    if (patch.subcategories !== undefined && !patch.categories) {
      setSubcategories(patch.subcategories);
    }
    if (patch.days !== undefined) setDays(patch.days);
    if (patch.months !== undefined) setMonths(patch.months);
    if (patch.locationBands !== undefined) setLocationBands(patch.locationBands);
    if (patch.ages !== undefined) setAges(patch.ages);

    writeUrl({
      categories: patch.categories ?? categories,
      subcategories: nextSubs,
      days: patch.days ?? days,
      months: patch.months ?? months,
      locationBands: patch.locationBands ?? locationBands,
      ages: patch.ages ?? ages,
    });
  };

  const clearAll = () => {
    setCategories([]);
    setSubcategories([]);
    setDays([]);
    setMonths([]);
    setLocationBands([]);
    setAges([]);
    writeUrl({
      categories: [],
      subcategories: [],
      days: [],
      months: [],
      locationBands: [],
      ages: [],
      clearExtras: true,
    });
  };

  const hasActive =
    categories.length > 0 ||
    subcategories.length > 0 ||
    days.length > 0 ||
    fromUrl.startTimes.length > 0 ||
    months.length > 0 ||
    locationBands.length > 0 ||
    ages.length > 0;

  return (
    <section
      className={`mx-auto hidden max-w-6xl px-4 md:block md:px-6 ${isPending ? "opacity-90" : ""}`}
      aria-label="Filter programs"
    >
      <div
        className="rounded-[1.5rem] border border-[#EAE1D4]/70 px-4 py-5 sm:px-6 sm:py-6"
        style={{
          background: "linear-gradient(180deg, #faf6ef 0%, #f7f2e9 100%)",
        }}
      >
        <div className="mb-4 flex items-center justify-between gap-3">
          <div className="inline-flex items-center gap-2 text-[15px] font-bold text-[#292336]">
            <SlidersHorizontal className="h-4 w-4" aria-hidden />
            Filter Programs
          </div>
          {hasActive && (
            <button
              type="button"
              onClick={clearAll}
              className="text-sm font-semibold text-[#26606B] hover:underline"
            >
              Clear All
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <MultiSelectMenu
            label="Category"
            icon={<HandDrawnIcon name="star" className="h-4 w-4 shrink-0" />}
            iconBg="#F6DEDC"
            options={CATEGORIES.map((c) => ({ value: c, label: c }))}
            selected={categories}
            emptyLabel="All Categories"
            onChange={(next) => apply({ categories: next })}
          />
          <MultiSelectMenu
            label="Subcategory"
            icon={<HandDrawnIcon name="flag" className="h-4 w-4 shrink-0" />}
            iconBg="#FEE2CF"
            options={subcategoryOptions}
            selected={subcategories}
            emptyLabel="All Subcategories"
            onChange={(next) => apply({ subcategories: next })}
          />
          <MultiSelectMenu
            label="Day"
            icon={<HandDrawnIcon name="calendar" className="h-4 w-4 shrink-0" />}
            iconBg="#DCEDEB"
            options={DAY_OPTIONS.map((d) => ({ value: d, label: d }))}
            selected={days}
            emptyLabel="Any Day"
            onChange={(next) => apply({ days: next })}
          />
          <MultiSelectMenu
            label="Location"
            icon={<HandDrawnIcon name="pin" className="h-4 w-4 shrink-0" />}
            iconBg="#FFEEAE"
            options={LOCATION_BANDS.map((b) => ({
              value: b.id,
              label: b.label,
            }))}
            selected={locationBands}
            emptyLabel="Entire UWS"
            onChange={(next) => apply({ locationBands: next })}
          />
          <MultiSelectMenu
            label="Age"
            icon={<HandDrawnIcon name="person" className="h-4 w-4 shrink-0" />}
            iconBg="#EBDFE6"
            options={AGE_OPTIONS}
            selected={ages}
            emptyLabel="All Ages"
            onChange={(next) => apply({ ages: next })}
          />
          <MultiSelectMenu
            label="Month"
            icon={<HandDrawnIcon name="calendar" className="h-4 w-4 shrink-0" />}
            iconBg="#E6EDD4"
            options={MONTH_OPTIONS.map((m) => ({ value: m, label: m }))}
            selected={months}
            emptyLabel="Any Month"
            onChange={(next) => apply({ months: next })}
          />
        </div>
      </div>
    </section>
  );
}
