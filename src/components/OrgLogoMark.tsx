"use client";

import { useState } from "react";
import { resolveBundledImageSrc } from "@/lib/static-assets";

/**
 * Logo slot: image when available, otherwise org name in Plus Jakarta Sans.
 * Do not invent placeholder logos. Uses plain `<img>` + bundled static URLs.
 * On load failure, falls back to text when provided (visible, not hidden).
 */
export default function OrgLogoMark({
  src,
  alt,
  textFallback,
  isLogo = false,
  className = "",
  textClassName = "",
}: {
  src: string | null;
  alt: string;
  textFallback?: string | null;
  isLogo?: boolean;
  className?: string;
  textClassName?: string;
}) {
  const resolved = resolveBundledImageSrc(src);
  const [failed, setFailed] = useState(false);

  if (textFallback && (!resolved || failed)) {
    return (
      <span
        className={`flex h-full w-full items-center justify-center px-2 text-center font-[family-name:var(--font-jakarta)] font-bold leading-tight tracking-tight text-[#292336] ${textClassName}`}
        role="img"
        aria-label={textFallback}
      >
        <span className="line-clamp-3">{textFallback}</span>
      </span>
    );
  }

  if (!resolved || failed) return null;

  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={resolved}
      alt={alt}
      className={className}
      loading="lazy"
      decoding="async"
      onError={() => setFailed(true)}
      data-is-logo={isLogo ? "true" : "false"}
    />
  );
}
