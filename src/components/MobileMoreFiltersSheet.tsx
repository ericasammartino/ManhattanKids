"use client";

import { useEffect, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";

export function MobileMoreFiltersButton({
  count,
  open,
  onClick,
}: {
  count: number;
  open: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      aria-haspopup="dialog"
      aria-expanded={open}
      onClick={onClick}
      className={`inline-flex items-center gap-1 whitespace-nowrap bg-white px-2.5 py-1.5 text-[12px] font-semibold text-[#292336] md:hidden ${
        count > 0 || open ? "sketch-pill-active" : "sketch-pill"
      }`}
    >
      <span>More filters</span>
      {count > 0 ? (
        <span className="inline-flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-[#FFEEAE] px-1 text-[11px] font-extrabold leading-none text-[#292336]">
          {count}
        </span>
      ) : null}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/icons/hero-more-filters.png"
        alt=""
        className="h-3.5 w-3.5 shrink-0 object-contain"
      />
    </button>
  );
}

export function MobileMoreFiltersSheet({
  open,
  titleId,
  activeCount,
  onClose,
  onClear,
  children,
}: {
  open: boolean;
  titleId: string;
  activeCount: number;
  onClose: () => void;
  onClear: () => void;
  children: ReactNode;
}) {
  useEffect(() => {
    if (!open) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKey);
    };
  }, [open, onClose]);

  if (!open || typeof document === "undefined") {
    return null;
  }

  return createPortal(
    <div
      className="fixed inset-0 z-[70] flex flex-col justify-end md:hidden"
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
    >
      <div
        className="animate-sheet-backdrop absolute inset-0 bg-[#292336]/45 backdrop-blur-[1.5px]"
        onClick={onClose}
        aria-hidden
      />

      <div className="animate-sheet-up relative flex max-h-[88dvh] w-full flex-col rounded-t-[28px] bg-[#FAF7F2] shadow-[0_-12px_40px_rgba(41,35,54,0.2)]">
        <div className="flex justify-center pt-3 pb-1">
          <div className="h-1 w-10 rounded-full bg-[#D8D0C4]" aria-hidden />
        </div>

        <div className="flex items-center justify-between border-b border-[#EAE1D4]/70 px-5 pb-3 pt-1">
          <div className="flex items-center gap-2">
            <h2
              id={titleId}
              className="font-heading text-[19px] font-extrabold tracking-tight text-[#292336]"
            >
              More filters
            </h2>
            {activeCount > 0 ? (
              <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-[#FFEEAE] px-1.5 text-[11px] font-extrabold text-[#292336]">
                {activeCount}
              </span>
            ) : null}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close more filters"
            className="-mr-1.5 flex h-9 w-9 items-center justify-center rounded-full text-[#292336]/75 transition-colors hover:bg-[#FFD333] hover:text-[#292336]"
          >
            <X className="h-5 w-5" strokeWidth={2.25} />
          </button>
        </div>

        <div className="flex-1 space-y-5 overflow-y-auto overscroll-contain px-5 py-4">
          {children}
        </div>

        <div className="flex items-center justify-between gap-3 border-t border-[#EAE1D4]/70 bg-[#FAF7F2] px-5 pt-3.5 pb-[max(1rem,env(safe-area-inset-bottom))]">
          <button
            type="button"
            disabled={activeCount === 0}
            onClick={onClear}
            className="px-2 py-2.5 text-[14px] font-semibold text-[#292336] transition-opacity hover:opacity-75 disabled:cursor-not-allowed disabled:opacity-35"
          >
            Clear more
          </button>
          <button
            type="button"
            onClick={onClose}
            className="flex-1 rounded-full bg-[#292336] px-5 py-3 text-center text-[14px] font-bold text-white shadow-[0_2px_10px_rgba(41,35,54,0.2)] transition active:scale-[0.99]"
          >
            {activeCount > 0 ? `Show results (${activeCount})` : "Done"}
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
}
