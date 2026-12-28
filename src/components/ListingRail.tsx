"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { resolveBundledImageSrc } from "@/lib/static-assets";

const ARROW_BUTTON_CLASS =
  "absolute top-1/2 z-10 flex h-11 w-11 -translate-y-1/2 items-center justify-center overflow-hidden rounded-full border border-[#D9CBB8] bg-white shadow-[0_2px_8px_rgba(30,48,80,0.16)] transition hover:bg-[#FDFBF7]";

const CHEVRON_SRC = {
  left: resolveBundledImageSrc("/icons/rail-chevron-left.png") ?? "/icons/rail-chevron-left.png",
  right: resolveBundledImageSrc("/icons/rail-chevron-right.png") ?? "/icons/rail-chevron-right.png",
} as const;

function RailChevron({ direction }: { direction: "left" | "right" }) {
  return (
    /* eslint-disable-next-line @next/next/no-img-element */
    <img
      src={CHEVRON_SRC[direction]}
      alt=""
      aria-hidden="true"
      width={52}
      height={52}
      className="h-[52px] w-[52px] max-w-none shrink-0 object-contain"
      decoding="async"
    />
  );
}

export default function ListingRail({
  frameClassName,
  scrollerClassName,
  ariaLabel,
  children,
}: {
  frameClassName: string;
  scrollerClassName: string;
  ariaLabel: string;
  children: ReactNode;
}) {
  const scrollerRef = useRef<HTMLUListElement | null>(null);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(false);

  const updateScrollState = useCallback(() => {
    const el = scrollerRef.current;
    if (!el) return;
    const maxScroll = el.scrollWidth - el.clientWidth;
    setCanScrollLeft(el.scrollLeft > 2);
    setCanScrollRight(maxScroll - el.scrollLeft > 2);
  }, []);

  useEffect(() => {
    const el = scrollerRef.current;
    if (!el) return;

    updateScrollState();
    el.addEventListener("scroll", updateScrollState, { passive: true });
    const observer = new ResizeObserver(updateScrollState);
    observer.observe(el);
    el.addEventListener("load", updateScrollState, true);
    window.addEventListener("resize", updateScrollState);
    const frameId = window.requestAnimationFrame(updateScrollState);
    const timeoutIds = [120, 400, 1000].map((delay) =>
      window.setTimeout(updateScrollState, delay)
    );

    return () => {
      el.removeEventListener("scroll", updateScrollState);
      el.removeEventListener("load", updateScrollState, true);
      window.removeEventListener("resize", updateScrollState);
      observer.disconnect();
      window.cancelAnimationFrame(frameId);
      for (const timeoutId of timeoutIds) window.clearTimeout(timeoutId);
    };
  }, [children, updateScrollState]);

  const scrollByPage = (direction: -1 | 1) => {
    const el = scrollerRef.current;
    if (!el) return;
    const delta = Math.max(Math.round(el.clientWidth * 0.85), 180);
    el.scrollBy({ left: direction * delta, behavior: "smooth" });
  };

  return (
    <div className={frameClassName}>
      <ul
        ref={scrollerRef}
        className={scrollerClassName}
        aria-label={ariaLabel}
      >
        {children}
      </ul>
      {canScrollLeft ? (
        <button
          type="button"
          aria-label="Scroll left"
          onClick={() => scrollByPage(-1)}
          className={`${ARROW_BUTTON_CLASS} left-1 md:left-0`}
        >
          <RailChevron direction="left" />
        </button>
      ) : null}
      {canScrollRight ? (
        <button
          type="button"
          aria-label="Scroll right"
          onClick={() => scrollByPage(1)}
          className={`${ARROW_BUTTON_CLASS} right-1 md:right-0`}
        >
          <RailChevron direction="right" />
        </button>
      ) : null}
    </div>
  );
}
