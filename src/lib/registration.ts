/** Canonical registration labels used on the daily activities list. */
export const DAILY_LISTING_REGISTRATION_LABELS = [
  "No Registration Required",
  "Drop-in Optional",
  "Advance Registration Recommended",
] as const;

function normalizeKey(raw: string): string {
  return raw
    .trim()
    .toLowerCase()
    .replace(/[_-]+/g, " ")
    .replace(/\s+/g, " ");
}

/** Normalize sheet and note wording onto the site registration labels. */
export function normalizeRegistrationLabel(
  raw: string | null | undefined
): string | null {
  if (!raw) return null;
  const key = normalizeKey(String(raw));
  if (!key) return null;
  if (
    key === "no registration required" ||
    key === "no registration needed" ||
    key === "no registration" ||
    key === "walk ins welcome" ||
    key === "walk in welcome"
  ) {
    return "No Registration Required";
  }
  if (
    key === "drop in optional" ||
    key === "drop in option" ||
    key === "drop in" ||
    key === "drop ins welcome" ||
    key === "drop in welcome"
  ) {
    return "Drop-in Optional";
  }
  if (
    key === "advance registration recommended" ||
    key === "advanced registration recommended" ||
    key === "registration recommended"
  ) {
    return "Advance Registration Recommended";
  }
  if (
    key === "advance registration required" ||
    key === "advanced registration required" ||
    key === "registration required" ||
    key === "required"
  ) {
    return "Advance Registration Required";
  }
  if (key === "ongoing enrollment") return "Ongoing Enrollment";
  return String(raw).trim();
}

/** True when the daily list should include this registration label. */
export function isDailyListingRegistration(
  raw: string | null | undefined
): boolean {
  const label = normalizeRegistrationLabel(raw);
  return (
    label === "No Registration Required" ||
    label === "Drop-in Optional" ||
    label === "Advance Registration Recommended"
  );
}

/**
 * Prefer a daily-list label when consolidated rows disagree, otherwise keep
 * the first known label.
 */
export function mergeRegistrationLabels(
  current: string | null | undefined,
  incoming: string | null | undefined
): string | null {
  const next = normalizeRegistrationLabel(incoming);
  const prev = normalizeRegistrationLabel(current);
  if (!next) return prev;
  if (!prev) return next;
  if (isDailyListingRegistration(next) && !isDailyListingRegistration(prev)) {
    return next;
  }
  return prev;
}
