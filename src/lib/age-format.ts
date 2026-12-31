/**
 * Shared age labels for listing cards and detail pages.
 * Whole years stay as numbers. Fractional ages use decimal years
 * (1.5 → "1.5 years") instead of month mixes like "1y 6m" or "3 mos".
 */

function formatDecimalYears(years: number): string {
  const rounded = Math.round(years * 100) / 100;
  const text = Number.isInteger(rounded)
    ? String(rounded)
    : rounded.toFixed(2).replace(/0+$/, "").replace(/\.$/, "");
  return `${text} years`;
}

/** One age point: "5" or "1.5 years". */
export function formatAgePointLabel(age: number): string {
  if (!Number.isFinite(age)) return String(age);
  if (Number.isInteger(age)) return String(age);

  const months = Math.round(age * 12);
  if (months % 12 === 0) return String(months / 12);

  const years = months / 12;
  return formatDecimalYears(years);
}

function agePointUsesYears(label: string): boolean {
  return label.endsWith(" years");
}

/**
 * Consistent Age / Ages labels:
 * "All ages", "Age 5", "Age 1.5 years", "Ages 5–8", "Ages 5+",
 * "Ages up to 4", "Ages 0.25 years+".
 */
export function formatListingAgeRange(
  min: number | null,
  max: number | null
): string {
  if (min === null && max === null) return "All ages";
  if (min === 0 && max === null) return "All ages";

  if (min === null && max !== null) {
    const point = formatAgePointLabel(max);
    return `Ages up to ${point}`;
  }
  if (min !== null && max === null) {
    const point = formatAgePointLabel(min);
    return `Ages ${point}+`;
  }
  if (min !== null && max !== null && min === max) {
    const point = formatAgePointLabel(min);
    return `Age ${point}`;
  }
  if (min !== null && max !== null) {
    const start = formatAgePointLabel(min);
    const end = formatAgePointLabel(max);
    if (agePointUsesYears(start) || agePointUsesYears(end)) {
      const startNum = start.replace(/ years$/, "");
      const endNum = end.replace(/ years$/, "");
      return `Ages ${startNum}–${endNum} years`;
    }
    return `Ages ${start}–${end}`;
  }
  return "All ages";
}
