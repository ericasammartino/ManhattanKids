import { formatFilterAgeLabel, formatListingAgeRange } from "@/lib/age-format";
import type { ActivityFilters } from "@/lib/activity-filters";
import {
  PRICE_OPTIONS,
  TIME_OF_DAY_OPTIONS,
  WHEN_PRESET_OPTIONS,
} from "@/lib/filter-options";
import { LOCATION_BANDS } from "@/lib/location-bands";

export type SearchResultsCopy = {
  title: string;
  subtitle: string;
};

function quoteQuery(search: string): string {
  return `“${search.trim()}”`;
}

function programNoun(count: number): string {
  return count === 1 ? "program" : "programs";
}

function placeNoun(count: number): string {
  return count === 1 ? "place" : "places";
}

function activityNoun(count: number): string {
  return count === 1 ? "activity" : "activities";
}

function ageLabel(age: number): string {
  return formatFilterAgeLabel(age);
}

/** Human-readable filter labels for the line under a results heading. */
export function describeSearchFilters(filters: ActivityFilters): string[] {
  const bits: string[] = [];

  const ages =
    filters.ages.length > 0
      ? filters.ages
      : filters.age != null
        ? [filters.age]
        : [];
  for (const age of ages) bits.push(ageLabel(age));
  if (filters.ageMin != null || filters.ageMax != null) {
    if (filters.ageMin != null && filters.ageMax != null) {
      bits.push(formatListingAgeRange(filters.ageMin, filters.ageMax));
    } else if (filters.ageMin != null) {
      bits.push(formatListingAgeRange(filters.ageMin, null));
    } else if (filters.ageMax != null) {
      bits.push(formatListingAgeRange(null, filters.ageMax));
    }
  }

  bits.push(...filters.days);

  for (const startTime of filters.startTimes) {
    const option = TIME_OF_DAY_OPTIONS.find((item) => item.id === startTime);
    bits.push(option?.label ?? startTime);
  }

  if (filters.whenPreset) {
    const option = WHEN_PRESET_OPTIONS.find(
      (item) => item.id === filters.whenPreset
    );
    if (option) bits.push(option.label);
  } else if (filters.dateFrom || filters.dateTo) {
    const from = filters.dateFrom || filters.dateTo;
    const to = filters.dateTo || filters.dateFrom;
    bits.push(from === to ? from : `${from} – ${to}`);
  }

  for (const price of filters.prices) {
    const option = PRICE_OPTIONS.find((item) => item.id === price);
    bits.push(option?.label ?? price);
  }
  if (filters.freeAdmission && !filters.prices.includes("free")) {
    bits.push("Free");
  }

  bits.push(...filters.categories);
  bits.push(...filters.activityTypes);
  bits.push(...filters.subcategories);

  for (const bandId of filters.locationBands) {
    const band = LOCATION_BANDS.find((item) => item.id === bandId);
    if (band) bits.push(band.label);
  }

  if (filters.openNow) bits.push("Open now");

  return bits;
}

function extraFiltersAreActive(filters: ActivityFilters): boolean {
  return describeSearchFilters(filters).length > 0;
}

function joinCounts(programCount: number, placeCount: number): string {
  const parts: string[] = [];
  if (programCount > 0) {
    parts.push(`${programCount} ${programNoun(programCount)}`);
  }
  if (placeCount > 0) {
    parts.push(`${placeCount} ${placeNoun(placeCount)}`);
  }
  if (parts.length === 0) return "0 programs";
  if (parts.length === 1) return parts[0]!;
  return `${parts[0]} and ${parts[1]}`;
}

function noMatchDayPhrase(filters: ActivityFilters): string {
  if (filters.days.length === 1) return ` on ${filters.days[0]}`;
  if (filters.whenPreset === "today") return " today";
  if (filters.whenPreset === "tomorrow") return " tomorrow";
  if (filters.whenPreset === "this-weekend") return " this weekend";
  return "";
}

/**
 * Heading and subtitle for search / filter results.
 * Browse-with-no-query keeps the page’s own title.
 */
export function searchResultsCopy(options: {
  search: string;
  filters: ActivityFilters;
  programCount: number;
  placeCount: number;
  defaultTitle: string;
  defaultSubtitle?: string;
}): SearchResultsCopy {
  const search = options.search.trim();
  const filters = options.filters;
  const hasFilters = extraFiltersAreActive(filters);
  const total = options.programCount + options.placeCount;
  const filterBits = describeSearchFilters(filters);

  if (!search && !hasFilters) {
    return {
      title: options.defaultTitle,
      subtitle: options.defaultSubtitle ?? "",
    };
  }

  if (total === 0) {
    const title = search
      ? `No matches for ${quoteQuery(search)}${noMatchDayPhrase(filters)}`
      : "No matches";
    return {
      title,
      subtitle: "Try another day or clear a filter",
    };
  }

  if (search && !hasFilters) {
    return {
      title: `Results for ${quoteQuery(search)}`,
      subtitle: `${joinCounts(options.programCount, options.placeCount)} on the Upper West Side`,
    };
  }

  if (search && hasFilters) {
    const countBits: string[] = [];
    if (options.programCount > 0 || options.placeCount === 0) {
      countBits.push(
        `${options.programCount} ${programNoun(options.programCount)}`
      );
    }
    if (options.placeCount > 0) {
      countBits.push(
        `${options.placeCount} ${placeNoun(options.placeCount)}`
      );
    }
    return {
      title: `Results for ${quoteQuery(search)}`,
      subtitle: [...countBits, ...filterBits].join(" · "),
    };
  }

  const fitVerb = (count: number) => (count === 1 ? "fits" : "fit");
  const campNoun = options.defaultTitle.toLowerCase().includes("camp")
    ? options.programCount === 1
      ? "camp"
      : "camps"
    : activityNoun(options.programCount);
  const countLabel =
    options.programCount > 0
      ? `${options.programCount} ${campNoun} that ${fitVerb(options.programCount)}`
      : `${options.placeCount} ${placeNoun(options.placeCount)} that ${fitVerb(options.placeCount)}`;

  return {
    title: countLabel,
    subtitle: filterBits.join(" · "),
  };
}
