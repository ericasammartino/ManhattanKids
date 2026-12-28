"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import HandDrawnIcon from "@/components/HandDrawnIcon";

const ARROW_BUTTON_CLASS =
  "absolute top-1/2 z-10 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full border border-[#EAE1D4]/80 bg-[#FDFBF7] shadow-[0_1px_4px_rgba(41,35,54,0.08)] transition hover:bg-white";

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
          <HandDrawnIcon name="arrow-left" className="h-4 w-4" />
        </button>
      ) : null}
      {canScrollRight ? (
        <button
          type="button"
          aria-label="Scroll right"
          onClick={() => scrollByPage(1)}
          className={`${ARROW_BUTTON_CLASS} right-1 md:right-0`}
        >
          <HandDrawnIcon name="arrow-right" className="h-4 w-4" />
        </button>
      ) : null}
    </div>
  );
}
