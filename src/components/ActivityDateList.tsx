"use client";

import { useState } from "react";
import type { ClassDateRow } from "@/lib/activity-detail";

const INITIAL_COUNT = 4;

export default function ActivityDateList({ rows }: { rows: ClassDateRow[] }) {
  const [expanded, setExpanded] = useState(false);
  const visible = expanded ? rows : rows.slice(0, INITIAL_COUNT);
  const hidden = rows.slice(INITIAL_COUNT);

  return (
    <div>
      <div className="divide-y divide-[#E8E1D5]">
        {visible.map((row) => (
          <div
            key={row.id}
            className="flex flex-col gap-3 py-3.5 sm:flex-row sm:items-center sm:justify-between"
          >
            <div className="min-w-0">
              <div className="text-[15px] font-semibold text-[#1D2B4B]">
                {row.dateLabel}
              </div>
              <div className="mt-0.5 text-sm text-[#6B6578]">
                {[row.timeLabel, row.ageLabel].filter(Boolean).join(" · ")}
              </div>
            </div>
            {row.statusLabel ? (
              <span className="text-sm font-semibold text-[#1D2B4B]">
                {row.statusLabel}
              </span>
            ) : row.signUpUrl ? (
              <a
                href={row.signUpUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex h-9 w-fit items-center justify-center self-start rounded-full bg-[#F6D56A] px-4 text-sm font-bold text-[#1D2B4B] transition-colors hover:bg-[#F0C84A]"
              >
                Sign up
              </a>
            ) : null}
          </div>
        ))}
      </div>
      {hidden.length > 0 && !expanded && (
        <button
          type="button"
          onClick={() => setExpanded(true)}
          className="mt-3 text-sm font-semibold text-[#1D2B4B] underline-offset-2 hover:underline"
        >
          Show more dates
        </button>
      )}
    </div>
  );
}
