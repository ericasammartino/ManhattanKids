"use client";

import { useEffect } from "react";
import { usePathname, useSearchParams } from "next/navigation";

function scrollToHash(): boolean {
  const id = window.location.hash.replace(/^#/, "");
  if (!id) return true;
  const target = document.getElementById(id);
  if (!target) return false;
  target.scrollIntoView({ block: "start" });
  return true;
}

/** Scroll to the URL hash after client navigations such as Browse → /#browse. */
export default function HashScroll() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const search = searchParams.toString();

  useEffect(() => {
    let cancelled = false;
    let attempts = 0;

    const tryScroll = () => {
      if (cancelled) return;
      attempts += 1;
      const found = scrollToHash();
      if (!found && attempts < 40) {
        window.setTimeout(tryScroll, 50);
      }
    };

    tryScroll();
    window.addEventListener("hashchange", tryScroll);
    return () => {
      cancelled = true;
      window.removeEventListener("hashchange", tryScroll);
    };
  }, [pathname, search]);

  return null;
}
