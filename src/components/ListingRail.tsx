import type { ReactNode } from "react";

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
  return (
    <div className={frameClassName}>
      <ul className={scrollerClassName} aria-label={ariaLabel}>
        {children}
      </ul>
    </div>
  );
}
