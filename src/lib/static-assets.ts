import { STATIC_ASSET_SRC } from "@/lib/generated-static-assets";
import { safeImageUrl } from "@/lib/url";

/**
 * Resolve an image/logo src for rendering.
 *
 * Known `/public` paths map to hashed `/_next/static/media/*` URLs produced by
 * static imports (same pipeline as fonts/CSS). Those files are part of the
 * official Next build output and load with the same private-app auth cookies
 * as JS chunks — unlike post-build copies into `lcl-public/` (#103) which the
 * Cursor publish host does not ship.
 *
 * Unknown local paths, including app-storage files under `/__cursor/assets/`,
 * fall back to the original `/…` public URL.
 */
export function resolveBundledImageSrc(
  raw: string | null | undefined
): string | null {
  const safe = safeImageUrl(raw);
  if (!safe) return null;
  if (safe.startsWith("/")) {
    return STATIC_ASSET_SRC[safe] ?? safe;
  }
  return safe;
}
