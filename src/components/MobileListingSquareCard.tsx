"use client";

import { useEffect, type ReactNode } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { ChevronRight, X } from "lucide-react";
import ListingRail from "@/components/ListingRail";
import OrgLogoMark from "@/components/OrgLogoMark";
import RatingStars from "@/components/RatingStars";
import SafeFillImage from "@/components/SafeFillImage";
import {
  RAIL_SEE_ALL,
  type RailSeeAllVariant,
} from "@/lib/rail-see-all";
import type { OrganizationReviewSummary } from "@/lib/reviews-shared";
import { getCategoryPillStyle } from "@/lib/taxonomy";

const SEE_ALL_LAVENDER = "#EEEAF5";
const SEE_ALL_INK = "#8B8499";

function SeeAllSparkle({ cx, cy, size = 7 }: { cx: number; cy: number; size?: number }) {
  const arm = size / 2;
  return (
    <g
      transform={`translate(${cx} ${cy})`}
      stroke="currentColor"
      strokeWidth="1.45"
      strokeLinecap="round"
    >
      <path d={`M0 ${-arm}v${size}`} />
      <path d={`M${-arm} 0h${size}`} />
    </g>
  );
}

function SeeAllLineIcon({ variant }: { variant: RailSeeAllVariant }) {
  return (
    <svg
      viewBox="0 0 120 120"
      className="h-[46%] w-[46%] max-h-[7.25rem] max-w-[7.25rem]"
      fill="none"
      aria-hidden
      style={{ color: SEE_ALL_INK }}
    >
      {variant === "this-week" ? (
        <>
          <rect
            x="28"
            y="38"
            width="54"
            height="50"
            rx="9"
            stroke="currentColor"
            strokeWidth="2.15"
          />
          <path d="M28 54h54" stroke="currentColor" strokeWidth="2.15" />
          <path
            d="M44 28v18"
            stroke="currentColor"
            strokeWidth="2.15"
            strokeLinecap="round"
          />
          <path
            d="M66 28v18"
            stroke="currentColor"
            strokeWidth="2.15"
            strokeLinecap="round"
          />
          <circle cx="84" cy="34" r="9" stroke="currentColor" strokeWidth="2.15" />
          <path
            d="M84 18v5M84 45v5M68 34h5M95 34h5M73 23.2l3.5 3.5M91.5 41.8l3.5 3.5M73 44.8l3.5-3.5M91.5 26.2l3.5-3.5"
            stroke="currentColor"
            strokeWidth="1.7"
            strokeLinecap="round"
          />
          <SeeAllSparkle cx={22} cy={28} />
          <SeeAllSparkle cx={98} cy={78} size={6} />
        </>
      ) : null}
      {variant === "afterschool" ? (
        <>
          <path
            d="M30 40c10-6 20-6 30 0 10-6 20-6 30 0v42c-10-6-20-6-30 0-10-6-20-6-30 0V40Z"
            stroke="currentColor"
            strokeWidth="2.15"
            strokeLinejoin="round"
          />
          <path d="M60 40v42" stroke="currentColor" strokeWidth="2.15" />
          <SeeAllSparkle cx={22} cy={28} />
          <SeeAllSparkle cx={98} cy={78} size={6} />
        </>
      ) : null}
      {variant === "summer-camps" ? (
        <>
          <circle cx="60" cy="60" r="16" stroke="currentColor" strokeWidth="2.15" />
          <path
            d="M60 30v8M60 82v8M30 60h8M82 60h8M38.7 38.7l5.7 5.7M75.6 75.6l5.7 5.7M38.7 81.3l5.7-5.7M75.6 44.4l5.7-5.7"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
          />
          <SeeAllSparkle cx={26} cy={28} />
          <SeeAllSparkle cx={96} cy={84} size={6} />
        </>
      ) : null}
      {variant === "holiday-camps" ? (
        <>
          <path
            d="M60 34v52M37.5 47l45 26M37.5 73l45-26"
            stroke="currentColor"
            strokeWidth="2.15"
            strokeLinecap="round"
          />
          <path
            d="M60 42l-6-5M60 42l6-5M60 78l-6 5M60 78l6 5M44.5 51.5l-7-1.5M44.5 51.5l-1.5 7M75.5 68.5l7 1.5M75.5 68.5l1.5-7M44.5 68.5l-7 1.5M44.5 68.5l-1.5-7M75.5 51.5l7-1.5M75.5 51.5l1.5 7"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
          />
          <SeeAllSparkle cx={24} cy={28} />
          <SeeAllSparkle cx={98} cy={82} size={6} />
        </>
      ) : null}
      {variant === "places" ? (
        <>
          <path
            d="M60 88s-22-18.4-22-34a22 22 0 1 1 44 0c0 15.6-22 34-22 34Z"
            stroke="currentColor"
            strokeWidth="2.15"
            strokeLinejoin="round"
          />
          <circle cx="60" cy="54" r="8" stroke="currentColor" strokeWidth="2.15" />
          <SeeAllSparkle cx={26} cy={28} />
          <SeeAllSparkle cx={96} cy={80} size={6} />
        </>
      ) : null}
      {variant === "classes" ? (
        <>
          <ellipse
            cx="58"
            cy="62"
            rx="26"
            ry="22"
            stroke="currentColor"
            strokeWidth="2.15"
          />
          <circle cx="46" cy="54" r="4" stroke="currentColor" strokeWidth="1.8" />
          <circle cx="60" cy="48" r="4" stroke="currentColor" strokeWidth="1.8" />
          <circle cx="72" cy="56" r="4" stroke="currentColor" strokeWidth="1.8" />
          <circle cx="64" cy="70" r="4" stroke="currentColor" strokeWidth="1.8" />
          <circle cx="48" cy="70" r="5.5" stroke="currentColor" strokeWidth="1.8" />
          <SeeAllSparkle cx={24} cy={28} />
          <SeeAllSparkle cx={98} cy={78} size={6} />
        </>
      ) : null}
    </svg>
  );
}

function SeeAllArrowIcon() {
  return (
    <svg
      viewBox="0 0 16 16"
      className="h-3.5 w-3.5"
      fill="none"
      aria-hidden
      style={{ color: SEE_ALL_INK }}
    >
      <path
        d="M3 8h10M9.25 4.5 12.75 8 9.25 11.5"
        stroke="currentColor"
        strokeWidth="1.45"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export const MOBILE_RAIL_CARD_CLASS = "w-[min(280px,74vw)] shrink-0 snap-start";
export const MOBILE_RAIL_IMAGE_SIZES = "280px";
export const MOBILE_RAIL_SEE_ALL_CLASS = MOBILE_RAIL_CARD_CLASS;

/** Homepage rails: mobile keeps 280px cards; desktop fits 4 squares across. */
export const HOME_SQUARE_RAIL_CARD_CLASS =
  "w-[min(280px,74vw)] shrink-0 snap-start md:w-[calc((100%-3.75rem)/4)]";
export const HOME_SQUARE_RAIL_SEE_ALL_CLASS = HOME_SQUARE_RAIL_CARD_CLASS;
export const HOME_SQUARE_RAIL_IMAGE_SIZES =
  "(max-width: 767px) 280px, 25vw";
export const HOME_SQUARE_RAIL_SCROLL_CLASS =
  "no-scrollbar flex flex-nowrap items-stretch gap-3.5 overflow-x-auto px-5 pb-1.5 pt-0.5 scroll-px-5 snap-x snap-proximity md:gap-5 md:px-0 md:scroll-px-0";
export const HOME_SQUARE_RAIL_FRAME_CLASS =
  "relative -mx-5 mt-4 overflow-hidden md:mx-0";

/** Full listing pages: square cards in a desktop grid. */
export const DESKTOP_SQUARE_GRID_CLASS =
  "hidden gap-4 md:grid md:grid-cols-3 lg:grid-cols-4";
export const DESKTOP_SQUARE_GRID_NARROW_CLASS =
  "hidden gap-3 md:grid md:grid-cols-2 lg:grid-cols-2 xl:grid-cols-3";
export const DESKTOP_SQUARE_GRID_ORG_CLASS =
  "hidden gap-3.5 md:grid md:grid-cols-2 xl:grid-cols-3";
export const DESKTOP_SQUARE_IMAGE_SIZES =
  "(max-width: 767px) 50vw, (max-width: 1023px) 33vw, 25vw";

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
  /** Shown when a review summary exists. Parent reviews stay off while reviews are disabled. */
  reviewSummary?: OrganizationReviewSummary | null;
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
  reviewSummary = null,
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
  const showRating =
    reviewSummary != null && reviewSummary.reviewCount > 0;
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
        {showRating && reviewSummary && (
          <p
            className={`flex items-center gap-1 font-semibold leading-[1.25] text-[#6B6578] ${
              isRail ? "mt-1 text-[12px]" : "mt-1 text-[11px]"
            }`}
          >
            <RatingStars value={reviewSummary.averageRating} size="xs" />
            <span className="font-bold text-[#292336]">
              {reviewSummary.averageRating.toFixed(1)}
            </span>
            <span>
              ({reviewSummary.reviewCount})
            </span>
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

/** End-of-rail link matching the homepage/category square cards. */
export function MobileRailSeeAllCard({
  href,
  label,
  variant = "afterschool",
  count,
  countLabel: countLabelOverride,
  dayLabel,
}: {
  href: string;
  label?: string;
  variant?: RailSeeAllVariant;
  count?: number;
  countLabel?: string;
  /** Weekday or date used on this-week count lines. */
  dayLabel?: string;
  /** Kept so existing callers can keep passing desktop square sizing. */
  squareOnDesktop?: boolean;
}) {
  const config = RAIL_SEE_ALL[variant];
  const title = label?.trim() || config.title;
  const countLabel =
    countLabelOverride?.trim() ||
    (typeof count === "number" ? config.countLabel(count, dayLabel) : null);

  return (
    <Link
      href={href}
      aria-label={countLabel ? `${title}. ${countLabel}` : title}
      className="sketch-card sketch-card-hover flex aspect-square h-full w-full flex-col overflow-hidden bg-white text-left transition hover:shadow-[0_4px_14px_rgba(120,104,84,0.06)]"
    >
      <div
        className="flex min-h-0 flex-1 items-center justify-center"
        style={{ backgroundColor: SEE_ALL_LAVENDER }}
      >
        <SeeAllLineIcon variant={variant} />
      </div>
      <div className="flex shrink-0 items-center gap-2 bg-white px-3.5 pb-3.5 pt-3">
        <div className="min-w-0 flex-1">
          <span className="block text-[15px] font-extrabold leading-[1.2] text-[#292336] md:text-[16px]">
            {title}
          </span>
          {countLabel ? (
            <span className="mt-0.5 block text-[12px] font-semibold leading-[1.25] text-[#8A8494] md:text-[12.5px]">
              {countLabel}
            </span>
          ) : null}
        </div>
        <span
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full"
          style={{ backgroundColor: SEE_ALL_LAVENDER }}
          aria-hidden
        >
          <SeeAllArrowIcon />
        </span>
      </div>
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
  children,
}: {
  title: string;
  headingId: string;
  count?: number;
  ariaLabel?: string;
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

      <ListingRail
        frameClassName="relative -mx-5 overflow-hidden"
        scrollerClassName="no-scrollbar flex flex-nowrap items-stretch gap-3.5 overflow-x-auto px-5 pb-1.5 pt-0.5 scroll-px-5 snap-x snap-proximity"
        ariaLabel={ariaLabel ?? title}
      >
        {children}
      </ListingRail>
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
