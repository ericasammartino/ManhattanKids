"use client";

import Image from "next/image";
import { useState } from "react";
import { resolveBundledImageSrc } from "@/lib/static-assets";

/**
 * next/image with fill that hides itself on load failure so callers
 * never leave a broken-image icon in the layout.
 *
 * Local public paths are rewritten to bundled `/_next/static/media/*`
 * URLs so they survive hosts that omit `public/` or break `/_next/image`.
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
  if (failed || !resolved) return null;

  return (
    <Image
      src={resolved}
      alt={alt}
      fill
      priority={priority}
      className={className}
      sizes={sizes}
      onError={() => {
        setFailed(true);
        onFailed?.();
      }}
    />
  );
}
