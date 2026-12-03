"use client";

import { useState } from "react";
import { resolveBundledImageSrc } from "@/lib/static-assets";

/**
 * Fill-positioned image using a plain `<img>` (no `/_next/image` optimizer).
 *
 * Local public paths are rewritten to hashed `/_next/static/media/*` URLs from
 * the static-import map so they ship with the Next build on Cursor private
 * hosting. On error we keep a visible placeholder (do not silently hide).
 */
export default function SafeFillImage({
  src,
  alt,
  className = "",
  sizes,
  priority = false,
  onFailed,
}: {
  src: string;
  alt: string;
  className?: string;
  sizes?: string;
  priority?: boolean;
  onFailed?: () => void;
}) {
  const [failed, setFailed] = useState(false);
  const resolved = resolveBundledImageSrc(src);

  if (!resolved) {
    return (
      <span
        className="absolute inset-0 flex items-center justify-center bg-[#EFE9DF] px-3 text-center text-xs font-semibold text-[#5A5466]"
        role="img"
        aria-label={alt || "Missing image"}
      >
        {alt || "Missing image"}
      </span>
    );
  }

  if (failed) {
    return (
      <span
        className="absolute inset-0 flex items-center justify-center bg-[#EFE9DF] px-3 text-center text-xs font-semibold text-[#5A5466]"
        role="img"
        aria-label={alt || "Image failed to load"}
      >
        {alt || "Image unavailable"}
      </span>
    );
  }

  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={resolved}
      alt={alt}
      className={`absolute inset-0 h-full w-full ${className}`}
      sizes={sizes}
      loading={priority ? "eager" : "lazy"}
      decoding="async"
      onError={() => {
        setFailed(true);
        onFailed?.();
      }}
    />
  );
}
