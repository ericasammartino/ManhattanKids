"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

type Props = {
  href: string;
  className?: string;
  children: ReactNode;
};

/**
 * Prefer in-app history so Back returns to the prior page/section
 * (filters, #programs scroll, etc.). Fall back to `href` when there
 * is no same-origin history entry to go back to.
 */
export default function BackNavLink({ href, className, children }: Props) {
  const router = useRouter();

  return (
    <Link
      href={href}
      className={className}
      onClick={(event) => {
        if (
          event.defaultPrevented ||
          event.button !== 0 ||
          event.metaKey ||
          event.altKey ||
          event.ctrlKey ||
          event.shiftKey
        ) {
          return;
        }

        if (typeof window === "undefined") return;

        const referrer = document.referrer;
        let sameOriginReferrer = false;
        try {
          sameOriginReferrer =
            Boolean(referrer) &&
            new URL(referrer).origin === window.location.origin;
        } catch {
          sameOriginReferrer = false;
        }

        if (!sameOriginReferrer && window.history.length <= 1) return;

        event.preventDefault();
        router.back();
      }}
    >
      {children}
    </Link>
  );
}
