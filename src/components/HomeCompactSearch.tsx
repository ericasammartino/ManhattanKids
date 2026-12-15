"use client";

import {
  FormEvent,
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
  useTransition,
} from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import {
  Calendar,
  ChevronDown,
  Search,
  SlidersHorizontal,
  Users,
} from "lucide-react";
import { CATEGORIES } from "@/lib/data";
import {
  encodeFilterList,
  emptyExtendedFilters,
  resolveActivityFilters,
  type ActivityFilters,
} from "@/lib/activity-filters";
import { WHEN_PRESET_OPTIONS, type WhenPreset } from "@/lib/filter-options";
import { LOCATION_BANDS } from "@/lib/location-bands";

const AGE_OPTIONS = Array.from({ length: 19 }, (_, age) => ({
  value: String(age),
  label: age === 0 ? "Under 1" : String(age),
}));

type Props = {
  resultsPath?: string;
  defaultType?: string;
};

export default function HomeCompactSearch({
  resultsPath = "/",
  defaultType = "all",
}: Props) {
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
  const [openMenu, setOpenMenu] = useState<"age" | "date" | "filters" | null>(
    null
  );

  if (urlKey !== prevUrlKey) {
    setPrevUrlKey(urlKey);
    setDraft(fromUrl);
  }

  useEffect(() => {
    if (!openMenu) return;
    const onDoc = (e: MouseEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) setOpenMenu(null);
    };
    document.addEventListener("mousedown", onDoc);
    return () => document.removeEventListener("mousedown", onDoc);
  }, [openMenu]);

  const writeUrl = useCallback(
    (next: ActivityFilters) => {
      const params = new URLSearchParams();
      const setList = (key: string, values: string[]) => {
        const encoded = encodeFilterList(values);
        if (encoded) params.set(key, encoded);
      };

      if (next.search.trim()) params.set("search", next.search.trim());
      if (next.lookingFor !== "everything") params.set("looking", next.lookingFor);
      setList("category", next.categories);
      setList("age", next.ages.map(String));
      setList("price", next.prices);
      setList("location", next.locationBands);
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

      const qs = params.toString();
      const target = resultsPath === pathname ? pathname : resultsPath;
      startTransition(() => {
        router.replace(qs ? `${target}?${qs}#programs` : `${target}#programs`, {
          scroll: false,
        });
      });
      requestAnimationFrame(() => {
        document.getElementById("programs")?.scrollIntoView({
          behavior: "smooth",
          block: "start",
        });
      });
    },
    [defaultType, pathname, resultsPath, router]
  );

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    setOpenMenu(null);
    writeUrl(draft);
  };

  const ageLabel =
    draft.ages.length === 0
      ? "Age"
      : draft.ages.length === 1
        ? draft.ages[0] === 0
          ? "Under 1"
          : `Age ${draft.ages[0]}`
        : `${draft.ages.length} ages`;

  const dateLabel = draft.whenPreset
    ? WHEN_PRESET_OPTIONS.find((o) => o.id === draft.whenPreset)?.label ?? "Date"
    : "Date";

  const filtersActive =
    draft.prices.length +
      draft.categories.length +
      draft.locationBands.length +
      (draft.freeAdmission ? 1 : 0) +
      (draft.openNow ? 1 : 0) >
    0;

  return (
    <section
      ref={rootRef}
      className="mx-auto max-w-6xl px-5 md:px-6"
      aria-label="Search activities"
    >
      <form
        onSubmit={onSubmit}
        className="flex flex-col gap-2 rounded-[1.35rem] border border-[#E8E1D5] bg-white p-2 shadow-[0_8px_24px_rgba(29,43,75,0.06)] sm:flex-row sm:items-center sm:gap-0 sm:rounded-full sm:py-1.5 sm:pl-4 sm:pr-1.5"
      >
        <div className="relative min-w-0 flex-1">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8A8494] sm:left-0"
            aria-hidden
          />
          <input
            type="search"
            value={draft.search}
            onChange={(e) =>
              setDraft((prev) => ({ ...prev, search: e.target.value }))
            }
            placeholder="Search activities or providers"
            className="w-full rounded-full bg-transparent py-2.5 pl-10 pr-3 text-[14px] text-[#1D2B4B] placeholder:text-[#8A8494] focus:outline-none sm:pl-7 sm:pr-4"
            aria-label="Search activities or providers"
            autoComplete="off"
          />
        </div>

        <div className="hidden h-8 w-px bg-[#EFE9DF] sm:block" aria-hidden />

        <div className="relative">
          <button
            type="button"
            aria-expanded={openMenu === "age"}
            aria-controls={`${baseId}-age`}
            onClick={() =>
              setOpenMenu((prev) => (prev === "age" ? null : "age"))
            }
            className="inline-flex w-full items-center gap-2 rounded-full px-3 py-2.5 text-left text-[13px] font-bold text-[#1D2B4B] hover:bg-[#FAF7F2] sm:w-auto sm:min-w-[6.5rem]"
          >
            <Users className="h-3.5 w-3.5 text-[#D9820B]" aria-hidden />
            <span className="truncate">{ageLabel}</span>
            <ChevronDown className="ml-auto h-3.5 w-3.5 text-[#8A8494]" aria-hidden />
          </button>
          {openMenu === "age" && (
            <div
              id={`${baseId}-age`}
              className="absolute left-0 z-40 mt-2 max-h-64 w-56 overflow-auto rounded-2xl border border-[#E8E1D5] bg-white p-2 shadow-xl"
            >
              <button
                type="button"
                onClick={() => {
                  setDraft((prev) => ({ ...prev, ages: [], age: null }));
                  setOpenMenu(null);
                }}
                className="mb-1 w-full rounded-xl px-3 py-2 text-left text-sm font-semibold text-[#6B6578] hover:bg-[#FAF7F2]"
              >
                All ages
              </button>
              <div className="flex flex-wrap gap-1.5 p-1">
                {AGE_OPTIONS.map((opt) => {
                  const active = draft.ages.map(String).includes(opt.value);
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => {
                        const next = active
                          ? draft.ages.filter((a) => String(a) !== opt.value)
                          : [...draft.ages, Number(opt.value)];
                        setDraft((prev) => ({
                          ...prev,
                          ages: next,
                          age: next.length === 1 ? next[0] : null,
                        }));
                      }}
                      className={`rounded-full border px-2.5 py-1 text-xs font-bold ${
                        active
                          ? "border-[#1D2B4B] bg-[#1D2B4B] text-white"
                          : "border-[#E4DCCE] bg-[#FAF7F2] text-[#1D2B4B]"
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        <div className="hidden h-8 w-px bg-[#EFE9DF] sm:block" aria-hidden />

        <div className="relative">
          <button
            type="button"
            aria-expanded={openMenu === "date"}
            aria-controls={`${baseId}-date`}
            onClick={() =>
              setOpenMenu((prev) => (prev === "date" ? null : "date"))
            }
            className="inline-flex w-full items-center gap-2 rounded-full px-3 py-2.5 text-left text-[13px] font-bold text-[#1D2B4B] hover:bg-[#FAF7F2] sm:w-auto sm:min-w-[6.5rem]"
          >
            <Calendar className="h-3.5 w-3.5 text-[#D9820B]" aria-hidden />
            <span className="truncate">{dateLabel}</span>
            <ChevronDown className="ml-auto h-3.5 w-3.5 text-[#8A8494]" aria-hidden />
          </button>
          {openMenu === "date" && (
            <div
              id={`${baseId}-date`}
              className="absolute left-0 z-40 mt-2 w-52 rounded-2xl border border-[#E8E1D5] bg-white p-2 shadow-xl"
            >
              <button
                type="button"
                onClick={() => {
                  setDraft((prev) => ({ ...prev, whenPreset: "" }));
                  setOpenMenu(null);
                }}
                className="w-full rounded-xl px-3 py-2 text-left text-sm font-semibold text-[#6B6578] hover:bg-[#FAF7F2]"
              >
                Any date
              </button>
              {WHEN_PRESET_OPTIONS.filter((o) => o.id !== "custom").map(
                (opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => {
                      setDraft((prev) => ({
                        ...prev,
                        whenPreset: opt.id as WhenPreset,
                      }));
                      setOpenMenu(null);
                    }}
                    className={`w-full rounded-xl px-3 py-2 text-left text-sm font-semibold ${
                      draft.whenPreset === opt.id
                        ? "bg-[#1D2B4B] text-white"
                        : "text-[#1D2B4B] hover:bg-[#FAF7F2]"
                    }`}
                  >
                    {opt.label}
                  </button>
                )
              )}
            </div>
          )}
        </div>

        <div className="hidden h-8 w-px bg-[#EFE9DF] sm:block" aria-hidden />

        <div className="relative">
          <button
            type="button"
            aria-expanded={openMenu === "filters"}
            aria-controls={`${baseId}-filters`}
            onClick={() =>
              setOpenMenu((prev) => (prev === "filters" ? null : "filters"))
            }
            className="inline-flex w-full items-center gap-2 rounded-full px-3 py-2.5 text-left text-[13px] font-bold text-[#1D2B4B] hover:bg-[#FAF7F2] sm:w-auto"
          >
            <SlidersHorizontal
              className="h-3.5 w-3.5 text-[#D9820B]"
              aria-hidden
            />
            <span>{filtersActive ? "Filters · on" : "Filters"}</span>
            <ChevronDown className="ml-auto h-3.5 w-3.5 text-[#8A8494]" aria-hidden />
          </button>
          {openMenu === "filters" && (
            <div
              id={`${baseId}-filters`}
              className="absolute right-0 z-40 mt-2 max-h-[22rem] w-72 overflow-auto rounded-2xl border border-[#E8E1D5] bg-white p-3 shadow-xl"
            >
              <p className="mb-2 text-[11px] font-bold uppercase tracking-wide text-[#8A8494]">
                Street
              </p>
              <div className="mb-3 flex flex-wrap gap-1.5">
                {LOCATION_BANDS.map((band) => {
                  const active = draft.locationBands.includes(band.id);
                  return (
                    <button
                      key={band.id}
                      type="button"
                      onClick={() =>
                        setDraft((prev) => ({
                          ...prev,
                          locationBands: active
                            ? prev.locationBands.filter((id) => id !== band.id)
                            : [...prev.locationBands, band.id],
                        }))
                      }
                      className={`rounded-full border px-2.5 py-1 text-[11px] font-bold ${
                        active
                          ? "border-[#1D2B4B] bg-[#1D2B4B] text-white"
                          : "border-[#E4DCCE] bg-[#FAF7F2] text-[#1D2B4B]"
                      }`}
                    >
                      {band.label}
                    </button>
                  );
                })}
              </div>
              <p className="mb-2 text-[11px] font-bold uppercase tracking-wide text-[#8A8494]">
                Category
              </p>
              <div className="mb-3 flex flex-wrap gap-1.5">
                {CATEGORIES.slice(0, 8).map((cat) => {
                  const active = draft.categories.includes(cat);
                  return (
                    <button
                      key={cat}
                      type="button"
                      onClick={() =>
                        setDraft((prev) => ({
                          ...prev,
                          categories: active
                            ? prev.categories.filter((c) => c !== cat)
                            : [...prev.categories, cat],
                        }))
                      }
                      className={`rounded-full border px-2.5 py-1 text-[11px] font-bold ${
                        active
                          ? "border-[#1D2B4B] bg-[#1D2B4B] text-white"
                          : "border-[#E4DCCE] bg-[#FAF7F2] text-[#1D2B4B]"
                      }`}
                    >
                      {cat}
                    </button>
                  );
                })}
              </div>
              <p className="mb-2 text-[11px] font-bold uppercase tracking-wide text-[#8A8494]">
                Quick filters
              </p>
              <label className="mb-2 flex cursor-pointer items-center gap-2 rounded-xl px-2 py-2 hover:bg-[#FAF7F2]">
                <input
                  type="checkbox"
                  checked={draft.freeAdmission}
                  onChange={(e) =>
                    setDraft((prev) => ({
                      ...prev,
                      freeAdmission: e.target.checked,
                      prices: e.target.checked ? ["free"] : [],
                    }))
                  }
                  className="accent-[#1D2B4B]"
                />
                <span className="text-sm font-semibold text-[#1D2B4B]">
                  Free admission
                </span>
              </label>
              <label className="mb-3 flex cursor-pointer items-center gap-2 rounded-xl px-2 py-2 hover:bg-[#FAF7F2]">
                <input
                  type="checkbox"
                  checked={draft.openNow}
                  onChange={(e) =>
                    setDraft((prev) => ({
                      ...prev,
                      openNow: e.target.checked,
                    }))
                  }
                  className="accent-[#1D2B4B]"
                />
                <span className="text-sm font-semibold text-[#1D2B4B]">
                  Open now
                </span>
              </label>
              <button
                type="button"
                onClick={() => {
                  setDraft((prev) => ({
                    ...prev,
                    ...emptyExtendedFilters(),
                    prices: [],
                    categories: [],
                    locationBands: [],
                    freeAdmission: false,
                    openNow: false,
                  }));
                }}
                className="text-xs font-semibold text-[#6B6578] underline"
              >
                Clear filters
              </button>
            </div>
          )}
        </div>

        <button
          type="submit"
          className="inline-flex items-center justify-center gap-2 rounded-full bg-[#E67E22] px-5 py-2.5 text-[13px] font-bold text-white transition hover:bg-[#D96F14] sm:ml-1"
        >
          <Search className="h-3.5 w-3.5" aria-hidden />
          Search
        </button>
      </form>
    </section>
  );
}
