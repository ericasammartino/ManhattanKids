"use client";

import { useState } from "react";
import { resolveBundledImageSrc } from "@/lib/static-assets";

const FALLBACK =
  "https://images.unsplash.com/photo-1587825140708-dfaf72ae4b04?w=400&h=300&fit=crop";

interface Props {
  src: string;
  alt: string;
  className?: string;
}

export default function ActivityImage({ src, alt, className }: Props) {
  const resolvedSrc = resolveBundledImageSrc(src) ?? FALLBACK;
  const [current, setCurrent] = useState(resolvedSrc);

  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={current}
      alt={alt}
      className={className}
      onError={() => {
        if (current !== FALLBACK) setCurrent(FALLBACK);
      }}
    />
  );
}
