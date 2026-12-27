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

export interface SignUpWording {
  main: string;
  small: string | null;
}

const SPOTS_LIMITED_RE =
  /\b(?:limited\s+(?:spots?|space|capacity|seating|availability)|spots?\s+(?:are\s+)?limited|space\s+is\s+limited|fill(?:s)?\s+(?:up\s+)?fast)\b/i;

/**
 * Map sheet registration values onto friendly main + small lines for
 * organization "At a glance" cards and activity detail pages.
 * Only mentions "Spots are limited" when `contextText` confirms it.
 */
export function formatSignUpWording(
  raw: string | null | undefined,
  contextText?: string | null
): SignUpWording | null {
  const trimmed = raw?.trim();
  if (!trimmed) return null;
  const key = normalizeKey(trimmed);
  if (!key) return null;

  if (key.includes("timed ticket")) {
    return { main: "Get a timed ticket", small: "Choose your entry time" };
  }

  if (key.includes("recommended") && (key.includes("walk in") || key.includes("drop in"))) {
    return { main: "Book ahead", small: "Walk-ins if there\u2019s room" };
  }

  if (
    key === "drop ins welcome" ||
    key === "drop in welcome" ||
    key === "walk ins welcome" ||
    key === "walk in welcome" ||
    key === "drop in" ||
    key === "drop in optional" ||
    key === "drop in option"
  ) {
    return {
      main: "Just show up",
      small: "Drop in anytime during open hours",
    };
  }

  if (
    key === "no" ||
    key === "none" ||
    key === "no registration" ||
    key === "no registration needed" ||
    key === "no registration required"
  ) {
    return { main: "Just show up", small: "No sign-up needed" };
  }

  if (key.includes("recommended")) {
    return { main: "Book ahead", small: "Recommended, not required" };
  }

  if (
    key === "required" ||
    key === "yes" ||
    key.includes("registration required") ||
    key.includes("advance")
  ) {
    const spotsLimited = Boolean(contextText && SPOTS_LIMITED_RE.test(contextText));
    return {
      main: "Sign up first",
      small: spotsLimited ? "Spots are limited" : null,
    };
  }

  if (key === "ongoing enrollment") {
    return { main: "Sign up first", small: "Ongoing enrollment" };
  }

  if (key.includes("varies")) {
    return { main: "Varies by program", small: null };
  }

  return { main: trimmed, small: null };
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
