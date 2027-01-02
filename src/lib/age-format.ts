/**
 * Shared age labels for listing cards, detail pages, org pages, and filters.
 * Ages under 1 year stay in months. Year-and-month ages use decimals
 * such as "1.5 years". Every year-based label includes the word years.
 */

function ageInMonths(age: number): number {
  return Math.round(age * 12);
}

function formatMonthLabel(months: number): string {
  return months === 1 ? "1 month" : `${months} months`;
}

function formatYearLabel(age: number): string {
  const months = ageInMonths(age);
  if (months % 12 === 0) {
    const years = months / 12;
    return years === 1 ? "1 year" : `${years} years`;
  }
  const years = months / 12;
  const rounded = Math.round(years * 100) / 100;
  const text = Number.isInteger(rounded)
    ? String(rounded)
    : rounded.toFixed(2).replace(/0+$/, "").replace(/\.$/, "");
  return text === "1" ? "1 year" : `${text} years`;
}

function isInfantAge(age: number): boolean {
  const months = ageInMonths(age);
  return months > 0 && months < 12;
}

/** One age point: "6 months", "1 year", "5 years", or "1.5 years". */
export function formatAgePointLabel(age: number): string {
  if (!Number.isFinite(age)) return String(age);
  if (isInfantAge(age)) return formatMonthLabel(ageInMonths(age));
  return formatYearLabel(age);
}

function rangeUnit(min: number, max: number): "months" | "years" | "mixed" {
  const minInfant = isInfantAge(min);
  const maxInfant = isInfantAge(max);
  if (minInfant && maxInfant) return "months";
  if (!minInfant && !maxInfant) return "years";
  return "mixed";
}

/**
 * Consistent Age / Ages labels:
 * "All ages", "Age 5 years", "Age 1.5 years", "Age 6 months",
 * "Ages 1–5 years", "Ages 6 months–5 years", "Ages 5+ years".
 */
export function formatListingAgeRange(
  min: number | null,
  max: number | null
): string {
  if (min === null && max === null) return "All ages";
  if (min === 0 && max === null) return "All ages";

  if (min === null && max !== null) {
    return `Ages up to ${formatAgePointLabel(max)}`;
  }
  if (min !== null && max === null) {
    const point = formatAgePointLabel(min);
    if (point.endsWith(" years") || point.endsWith(" year")) {
      return `Ages ${point.replace(/ years?$/, "")}+ years`;
    }
    return `Ages ${point}+`;
  }
  if (min !== null && max !== null && min === max) {
    return `Age ${formatAgePointLabel(min)}`;
  }
  if (min !== null && max !== null) {
    const unit = rangeUnit(min, max);
    if (unit === "months") {
      return `Ages ${ageInMonths(min)}–${formatMonthLabel(ageInMonths(max))}`;
    }
    if (unit === "years") {
      const start = formatAgePointLabel(min).replace(/ years?$/, "");
      const end = formatAgePointLabel(max);
      return `Ages ${start}–${end}`;
    }
    return `Ages ${formatAgePointLabel(min)}–${formatAgePointLabel(max)}`;
  }
  return "All ages";
}

/** Filter chip and option text without the words Age / Ages. */
export function formatFilterAgeLabel(age: number): string {
  if (age === 0) return "Under 1 year";
  return formatAgePointLabel(age);
}

/** Number-only age choice shown inside filter menus. */
export function formatFilterAgeNumber(age: number): string {
  return String(age);
}

/** Compact selected-count label for the filter control. */
export function formatFilterAgeCountLabel(count: number): string {
  return count === 1 ? "1 selected" : `${count} selected`;
}
