"use client";

import { useEffect, useEffectEvent } from "react";
import { usePathname, useSearchParams } from "next/navigation";

const STORAGE_PREFIX = "lcl:scroll:";

function storageKey(pathname: string, search: string): string {
  return `${STORAGE_PREFIX}${pathname}${search}`;
}

/**
 * Saves window scroll before leaving a list page and restores it when
 * returning (browser back / in-app BackNavLink), so users land back in
 * the section they were viewing (e.g. home #programs).
 */
export default function ScrollRestore() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const search = searchParams.toString() ? `?${searchParams.toString()}` : "";

  const saveScroll = useEffectEvent(() => {
    try {
      sessionStorage.setItem(
        storageKey(pathname, search),
        String(Math.round(window.scrollY))
      );
    } catch {
      // Ignore quota / private mode failures.
    }
  });

  const restoreScroll = useEffectEvent(() => {
    let raw: string | null = null;
    try {
      raw = sessionStorage.getItem(storageKey(pathname, search));
    } catch {
      return;
    }
    if (raw == null) return;
    // Hash targets such as /#browse should land on that section, not a prior scroll.
    if (window.location.hash) return;
    const y = Number(raw);
    if (!Number.isFinite(y) || y <= 0) return;

    const apply = () => window.scrollTo({ top: y, left: 0, behavior: "auto" });
    apply();
    // Layout may settle after first paint (images, filters).
    requestAnimationFrame(apply);
    window.setTimeout(apply, 50);
    window.setTimeout(apply, 200);
  });

  useEffect(() => {
    restoreScroll();

    const onClickCapture = (event: MouseEvent) => {
      const target = event.target;
      if (!(target instanceof Element)) return;
      const anchor = target.closest("a[href]");
      if (!(anchor instanceof HTMLAnchorElement)) return;
      if (anchor.target && anchor.target !== "_self") return;
      if (event.metaKey || event.altKey || event.ctrlKey || event.shiftKey) {
        return;
      }
      try {
        const url = new URL(anchor.href, window.location.href);
        if (url.origin !== window.location.origin) return;
        const next = `${url.pathname}${url.search}`;
        const current = `${pathname}${search}`;
        if (next === current) return;
        saveScroll();
      } catch {
        // Ignore malformed hrefs.
      }
    };

    const onPageHide = () => saveScroll();

    document.addEventListener("click", onClickCapture, true);
    window.addEventListener("pagehide", onPageHide);
    return () => {
      document.removeEventListener("click", onClickCapture, true);
      window.removeEventListener("pagehide", onPageHide);
    };
  }, [pathname, search]);

  return null;
}
