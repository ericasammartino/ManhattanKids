"use client";

import { useState } from "react";
import HandDrawnIcon from "@/components/HandDrawnIcon";

export default function SharePageButton({
  title,
  className,
}: {
  title: string;
  className?: string;
}) {
  const [copied, setCopied] = useState(false);

  async function share() {
    const url = window.location.href;
    try {
      if (navigator.share) {
        await navigator.share({ title, url });
        return;
      }
    } catch {
      // Fall through to clipboard when the share sheet is cancelled or unavailable.
    }
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  }

  return (
    <button
      type="button"
      onClick={share}
      className={`inline-flex items-center gap-1.5 ${className ?? ""}`}
    >
      <HandDrawnIcon name={copied ? "check" : "share"} className="h-4 w-4" />
      <span>{copied ? "Copied" : "Share"}</span>
    </button>
  );
}
