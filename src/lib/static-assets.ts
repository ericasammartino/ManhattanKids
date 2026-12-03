import { STATIC_ASSET_SRC } from "@/lib/generated-static-assets";
import { safeImageUrl } from "@/lib/url";

/**
 * Resolve an image/logo src for rendering.
 *
 * In production, local `/public` paths are rewritten to bundled
 * `/_next/static/media/lcl-public/*` URLs (copied at build time) so images
 * still load when the host omits `public/` or breaks `/_next/image` behind
 * the private-app auth gate. In development, keep the normal `/public` paths.
 */
export function resolveBundledImageSrc(
  raw: string | null | undefined
): string | null {
  const safe = safeImageUrl(raw);
  if (!safe) return null;
  if (safe.startsWith("/")) {
    if (process.env.NODE_ENV !== "production") return safe;
    return STATIC_ASSET_SRC[safe] ?? safe;
  }
  return safe;
}
