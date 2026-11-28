function nonempty(value: unknown): string | null {
  if (value === null || value === undefined) return null;
  const s = String(value).trim();
  return s.length > 0 ? s : null;
}

/** Validate external link hrefs so only http: / https: URLs are rendered. */
export function safeExternalUrl(
  raw: string | null | undefined
): string | null {
  const value = nonempty(raw);
  if (!value) return null;
  try {
    const parsed = new URL(value);
    if (parsed.protocol === "http:" || parsed.protocol === "https:") {
      return parsed.toString();
    }
    return null;
  } catch {
    return null;
  }
}

/**
 * Validate image/logo src values so only safe same-origin relative paths
 * starting with "/" (never protocol-relative "//") or http: / https: URLs
 * are rendered.
 */
export function safeImageUrl(
  raw: string | null | undefined
): string | null {
  const value = nonempty(raw);
  if (!value) return null;
  if (/[\u0000-\u001f\u007f]/.test(value)) return null;
  if (value.startsWith("/")) {
    if (value.startsWith("//") || value.startsWith("/\\")) return null;
    try {
      const parsed = new URL(value, "https://local.invalid");
      if (parsed.origin !== "https://local.invalid") return null;
      return value;
    } catch {
      return null;
    }
  }
  return safeExternalUrl(value);
}
