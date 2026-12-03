"use client";

import Image from "next/image";
import { useState } from "react";

/**
 * next/image with fill that hides itself on load failure so callers
 * never leave a broken-image icon in the layout.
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
  if (failed) return null;

  return (
    <Image
      src={src}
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
