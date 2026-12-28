"use client";

import { useEffect, type ReactNode } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { ChevronRight, X } from "lucide-react";
import OrgLogoMark from "@/components/OrgLogoMark";
import SafeFillImage from "@/components/SafeFillImage";
import { getCategoryPillStyle } from "@/lib/taxonomy";

export const MOBILE_RAIL_CARD_CLASS = "w-[min(280px,74vw)] shrink-0 snap-start";
export const MOBILE_RAIL_IMAGE_SIZES = "280px";
export const MOBILE_RAIL_SEE_ALL_CLASS =
  "w-[min(168px,46vw)] shrink-0 snap-start";

/** Homepage rails: mobile keeps 280px cards; desktop fits 4 squares across. */
export const HOME_SQUARE_RAIL_CARD_CLASS =
  "w-[min(280px,74vw)] shrink-0 snap-start md:w-[calc((100%-3.75rem)/4)]";
export const HOME_SQUARE_RAIL_SEE_ALL_CLASS =
  "w-[min(168px,46vw)] shrink-0 snap-start md:w-[calc((100%-3.75rem)/4)]";
export const HOME_SQUARE_RAIL_IMAGE_SIZES =
  "(max-width: 767px) 280px, 25vw";
export const HOME_SQUARE_RAIL_SCROLL_CLASS =
  "no-scrollbar flex flex-nowrap items-stretch gap-3.5 overflow-x-auto px-5 pb-1.5 pt-0.5 scroll-px-5 snap-x snap-proximity md:gap-5 md:px-0 md:scroll-px-0";
export const HOME_SQUARE_RAIL_FRAME_CLASS =
  "relative -mx-5 mt-4 overflow-hidden md:mx-0";

export interface MobileSquareCardProps {
  title: string;
  href: string;
  /** Organization running the activity. Omit on org-level cards whose title is already the org name. */
  orgName?: string | null;
  category: string | null;
  imageSrc: string | null;
  imageFit: "cover" | "contain";
  imageAlt: string;
  textFallback: string | null;
  timeLabel?: string | null;
  secondaryMeta: string | null;
  grouped?: boolean;
  expanded?: boolean;
  onOpenGroup?: () => void;
  dimmed?: boolean;
  sizes?: string;
  /** "rail" for 280px horizontal scrollable rails, "grid" for 2-column homepage grids. */
  variant?: "grid" | "rail";
}

export function MobileListingSquareCard({
  title,
  href,
  orgName = null,
  category,
  imageSrc,
  imageFit,
  imageAlt,
  textFallback,
  timeLabel = null,
  secondaryMeta,
  grouped = false,
  expanded = false,
  onOpenGroup,
  dimmed = false,
  sizes,
  variant = "grid",
}: MobileSquareCardProps) {
  const categoryPillStyle = getCategoryPillStyle(category);
  const hasTime = Boolean(timeLabel && timeLabel !== "—");
  const cleanOrg = orgName?.trim() || null;
  const showOrgName =
    Boolean(cleanOrg) &&
    cleanOrg!.toLowerCase() !== title.trim().toLowerCase();
  const isRail = variant === "rail";
  const resolvedSizes =
    sizes ??
    (isRail ? MOBILE_RAIL_IMAGE_SIZES : "(max-width: 767px) 50vw, 200px");

  const cardInner = (
    <>
      <div className="relative min-h-0 flex-1 overflow-hidden bg-[#F3ECE0]">
        {imageSrc && imageFit === "cover" ? (
          <SafeFillImage
            src={imageSrc}
            alt={imageAlt}
            className="object-cover"
            sizes={resolvedSizes}
          />
        ) : (
          <div
            className={`flex h-full items-center justify-center ${
              isRail
                ? category
                  ? "px-5 pb-3.5 pt-10"
                  : "px-5 py-4"
                : category
                  ? "px-3.5 pb-2.5 pt-8"
                  : "px-3.5 py-3"
            }`}
          >
            <OrgLogoMark
              src={imageSrc}
              alt={imageAlt}
              textFallback={textFallback}
              isLogo={imageFit === "contain"}
              className="max-h-full max-w-full object-contain"
              textClassName={isRail ? "text-[14.5px]" : "text-[13px]"}
            />
          </div>
        )}
        {category && (
          <span
            className={`absolute z-[2] inline-flex truncate rounded-full font-semibold leading-tight shadow-[0_1px_4px_rgba(41,35,54,0.1)] ${
              isRail
                ? "left-3 top-3 max-w-[calc(100%-1.5rem)] px-3 py-1 text-[11.5px]"
                : "left-2.5 top-2.5 max-w-[calc(100%-1.25rem)] px-2.5 py-0.5 text-[10.5px]"
            }`}
            style={{
              backgroundColor: categoryPillStyle.background,
              color: categoryPillStyle.color,
            }}
          >
            {category}
          </span>
        )}
      </div>
      <div
        className={`flex shrink-0 flex-col bg-white ${
          isRail ? "px-3.5 pb-3.5 pt-3" : "px-3 pb-3 pt-2.5"
        }`}
      >
        <h4
          className={`line-clamp-2 font-extrabold text-[#292336] ${
            isRail
              ? "text-[16px] leading-[1.24]"
              : "text-[14px] leading-[1.22]"
          }`}
        >
          {title}
        </h4>
        {showOrgName && (
          <p
            className={`truncate font-semibold leading-[1.25] text-[#8A8494] ${
              isRail ? "mt-1 text-[13px]" : "mt-1 text-[12px]"
            }`}
            title={cleanOrg!}
          >
            {cleanOrg}
          </p>
        )}
        {(hasTime || secondaryMeta) && (
          <p
            className={`truncate font-semibold leading-[1.25] text-[#6B6578] ${
              isRail ? "mt-1 text-[12.5px]" : "mt-1 text-[12px]"
            }`}
          >
            {hasTime && (
              <span className="font-bold tabular-nums text-[#292336]">
                {timeLabel}
              </span>
            )}
            {hasTime && secondaryMeta ? " · " : ""}
            {secondaryMeta}
          </p>
        )}
      </div>
    </>
  );

  const sharedClass = `sketch-card sketch-card-hover flex aspect-square h-full w-full flex-col overflow-hidden bg-white text-left transition hover:shadow-[0_4px_14px_rgba(120,104,84,0.06)] ${
    dimmed ? "opacity-45" : ""
  }`;

  if (grouped && onOpenGroup) {
    return (
      <button
        type="button"
        aria-haspopup="dialog"
        aria-expanded={expanded}
        onClick={onOpenGroup}
        className={sharedClass}
      >
        {cardInner}
      </button>
    );
  }

  return (
    <Link href={href} className={sharedClass}>
      {cardInner}
    </Link>
  );
}

/** End-of-rail link matching the 280px homepage/category square height. */
export function MobileRailSeeAllCard({
  href,
  label = "See all",
  squareOnDesktop = false,
}: {
  href: string;
  label?: string;
  /** Match desktop homepage squares, which are narrower than the mobile rail cards. */
  squareOnDesktop?: boolean;
}) {
  return (
    <Link
      href={href}
      className={`sketch-card sketch-card-hover flex w-full flex-col items-center justify-center gap-2 bg-[#FAF7F2] px-4 text-center transition hover:shadow-[0_4px_14px_rgba(120,104,84,0.06)] ${
        squareOnDesktop
          ? "h-[min(280px,74vw)] md:aspect-square md:h-auto"
          : "h-[min(280px,74vw)]"
      }`}
    >
      <span className="text-[16px] font-extrabold leading-tight text-[#292336]">
        {label}
      </span>
      <span className="text-[13px] font-semibold text-[#6B6578]">
        Browse more
      </span>
    </Link>
  );
}

/**
 * Horizontally scrollable mobile rail of square cards matching `/calendar`.
 * Bleeds edge-to-edge inside a `px-5` parent with `overflow-hidden` so
 * page-level horizontal overflow stays at 0px.
 */
export function MobileSquareCardRail({
  title,
  headingId,
  count,
  ariaLabel,
  itemCount,
  children,
}: {
  title: string;
  headingId: string;
  count?: number;
  ariaLabel?: string;
  itemCount: number;
  children: ReactNode;
}) {
  return (
    <section aria-labelledby={headingId}>
      <div className="mb-2 flex items-baseline justify-between gap-2">
        <h3
          id={headingId}
          className="text-[12px] font-extrabold uppercase tracking-[0.12em] text-[#8A8494]"
        >
          {title}
        </h3>
        {typeof count === "number" && (
          <span className="text-[11px] font-semibold tabular-nums text-[#8A8494]">
            {count}
          </span>
        )}
      </div>

      <div className="relative -mx-5 overflow-hidden">
        <ul
          className="no-scrollbar flex flex-nowrap items-stretch gap-3.5 overflow-x-auto px-5 pb-1.5 pt-0.5 scroll-px-5 snap-x snap-proximity"
          aria-label={ariaLabel ?? title}
        >
          {children}
        </ul>
        {itemCount > 1 && (
          <div
            className="pointer-events-none absolute inset-y-0 right-0 w-7 bg-gradient-to-l from-[#FDFBF7]/90 via-[#FDFBF7]/35 to-transparent"
            aria-hidden
          />
        )}
      </div>
    </section>
  );
}

export interface MobileGroupOptionItem {
  id: string;
  href: string;
  name: string;
  meta: string;
}

export function MobileGroupOptionsSheet({
  open,
  title,
  subtitle,
  options,
  onClose,
  showOnDesktop = false,
}: {
  open: boolean;
  title: string;
  subtitle: string | null;
  options: MobileGroupOptionItem[];
  onClose: () => void;
  /** Homepage desktop square cards reuse this picker; other pages keep it mobile-only. */
  showOnDesktop?: boolean;
}) {
  useEffect(() => {
    if (!open) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [open, onClose]);

  if (!open || typeof document === "undefined") return null;

  return createPortal(
    <div
      className={`fixed inset-0 z-[70] flex flex-col ${
        showOnDesktop
          ? "justify-end md:items-center md:justify-center md:p-6"
          : "justify-end md:hidden"
      }`}
      role="dialog"
      aria-modal="true"
      aria-label={`${title} options`}
    >
      <div
        className="animate-sheet-backdrop absolute inset-0 bg-[#292336]/45 backdrop-blur-[1.5px]"
        onClick={onClose}
        aria-hidden
      />
      <div
        className={`animate-sheet-up relative flex max-h-[80dvh] w-full flex-col rounded-t-[28px] bg-[#FAF7F2] shadow-[0_-12px_40px_rgba(41,35,54,0.2)] ${
          showOnDesktop
            ? "md:max-h-[min(80dvh,36rem)] md:max-w-lg md:rounded-[28px] md:shadow-[0_12px_40px_rgba(41,35,54,0.2)]"
            : ""
        }`}
      >
        <div className="flex justify-center pb-1 pt-3">
          <div className="h-1 w-10 rounded-full bg-[#D8D0C4]" aria-hidden />
        </div>
        <div className="flex items-start justify-between gap-3 border-b border-[#EAE1D4]/80 px-5 pb-3.5 pt-1">
          <div className="min-w-0">
            <h3 className="font-heading text-[18px] font-extrabold leading-snug tracking-tight text-[#292336]">
              {title}
            </h3>
            {subtitle && (
              <p className="mt-0.5 truncate text-[12.5px] font-semibold text-[#6B6578]">
                {subtitle}
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close options"
            className="-mr-1.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-[#292336]/75 transition-colors hover:bg-[#EFEAE0] hover:text-[#292336]"
          >
            <X className="h-5 w-5" strokeWidth={2.25} />
          </button>
        </div>
        <ul className="flex-1 divide-y divide-[#EFE9DF] overflow-y-auto overscroll-contain px-4 py-2 pb-[max(1.25rem,env(safe-area-inset-bottom))]">
          {options.map((option) => (
            <li key={option.id}>
              <Link
                href={option.href}
                onClick={onClose}
                className="flex items-center justify-between gap-3 rounded-2xl px-3 py-3 transition-colors hover:bg-white"
              >
                <div className="min-w-0">
                  <p className="text-[14px] font-bold leading-snug text-[#292336]">
                    {option.name}
                  </p>
                  {option.meta && (
                    <p className="mt-0.5 text-[12px] font-semibold text-[#6B6578]">
                      {option.meta}
                    </p>
                  )}
                </div>
                <ChevronRight
                  className="h-4 w-4 shrink-0 text-[#C5BBA8]"
                  aria-hidden
                />
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </div>,
    document.body
  );
}
