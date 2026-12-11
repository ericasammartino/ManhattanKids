"use client";

import { FormEvent, useEffect, useState } from "react";
import { MessageSquareText, Star } from "lucide-react";
import {
  REVIEW_AUTHOR_MAX,
  REVIEW_BODY_MAX,
  REVIEW_BODY_MIN,
  type OrganizationReview,
} from "@/lib/reviews-shared";

type Props = {
  organizationSlug: string;
  organizationName: string;
};

function formatReviewDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

function StarRating({
  value,
  onChange,
  interactive = false,
  size = "md",
}: {
  value: number;
  onChange?: (rating: number) => void;
  interactive?: boolean;
  size?: "sm" | "md";
}) {
  const iconClass = size === "sm" ? "h-3.5 w-3.5" : "h-5 w-5";

  return (
    <div
      className="inline-flex items-center gap-0.5"
      role={interactive ? "radiogroup" : "img"}
      aria-label={interactive ? "Rating" : `${value} out of 5 stars`}
    >
      {[1, 2, 3, 4, 5].map((star) => {
        const filled = star <= value;
        if (!interactive) {
          return (
            <Star
              key={star}
              className={`${iconClass} ${
                filled ? "fill-[#F6B346] text-[#F6B346]" : "text-[#E0D7C8]"
              }`}
              aria-hidden
            />
          );
        }

        return (
          <button
            key={star}
            type="button"
            role="radio"
            aria-checked={value === star}
            aria-label={`${star} star${star === 1 ? "" : "s"}`}
            onClick={() => onChange?.(star)}
            className="rounded-md p-0.5 transition hover:scale-105 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F6B346]/focus-visible:ring-offset-1"
          >
            <Star
              className={`${iconClass} ${
                filled ? "fill-[#F6B346] text-[#F6B346]" : "text-[#D5C8B3]"
              }`}
              aria-hidden
            />
          </button>
        );
      })}
    </div>
  );
}

export default function OrganizationReviews({
  organizationSlug,
  organizationName,
}: Props) {
  const [reviews, setReviews] = useState<OrganizationReview[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [rating, setRating] = useState(0);
  const [body, setBody] = useState("");
  const [authorName, setAuthorName] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [formSuccess, setFormSuccess] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function loadReviews() {
      setLoading(true);
      setLoadError(null);
      try {
        const response = await fetch(
          `/api/organizations/${encodeURIComponent(organizationSlug)}/reviews`,
        );
        const data = (await response.json()) as {
          reviews?: OrganizationReview[];
          error?: string;
        };
        if (!response.ok) {
          throw new Error(data.error || "Could not load reviews.");
        }
        if (!cancelled) {
          setReviews(data.reviews ?? []);
        }
      } catch (error) {
        if (!cancelled) {
          setLoadError(
            error instanceof Error
              ? error.message
              : "Could not load reviews.",
          );
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    void loadReviews();
    return () => {
      cancelled = true;
    };
  }, [organizationSlug]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError(null);
    setFormSuccess(null);

    if (rating < 1) {
      setFormError("Choose a rating from 1 to 5 stars.");
      return;
    }

    setSubmitting(true);
    try {
      const response = await fetch(
        `/api/organizations/${encodeURIComponent(organizationSlug)}/reviews`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            rating,
            body,
            authorName: authorName.trim() || undefined,
          }),
        },
      );
      const data = (await response.json()) as {
        review?: OrganizationReview;
        error?: string;
      };
      if (!response.ok || !data.review) {
        throw new Error(data.error || "Could not save your review.");
      }

      setReviews((current) => [data.review!, ...current]);
      setRating(0);
      setBody("");
      setAuthorName("");
      setFormSuccess("Thanks — your review is posted.");
    } catch (error) {
      setFormError(
        error instanceof Error ? error.message : "Could not save your review.",
      );
    } finally {
      setSubmitting(false);
    }
  }

  const average =
    reviews.length > 0
      ? reviews.reduce((sum, review) => sum + review.rating, 0) / reviews.length
      : null;

  return (
    <section className="rounded-[1.5rem] border border-[#E8E1D5] bg-white p-5 shadow-[0_4px_18px_rgba(29,43,75,0.04)] sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="font-heading text-lg font-extrabold tracking-tight text-[#1D2B4B] sm:text-xl">
            Parent Reviews
          </h2>
          <p className="mt-1 text-sm text-[#5A5466]">
            Share a quick note about {organizationName}.
          </p>
        </div>
        {average !== null && (
          <div className="rounded-2xl border border-[#EFE9DF] bg-[#FDFBF7] px-3 py-2 text-right">
            <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-[#8A8494]">
              Average
            </p>
            <p className="mt-0.5 text-sm font-extrabold text-[#1D2B4B]">
              {average.toFixed(1)} · {reviews.length} review
              {reviews.length === 1 ? "" : "s"}
            </p>
          </div>
        )}
      </div>

      <form
        onSubmit={handleSubmit}
        className="mt-5 rounded-2xl border border-[#EFE9DF] bg-[#FDFBF7] p-4 sm:p-5"
      >
        <label className="block text-xs font-bold uppercase tracking-wider text-[#6B6578]">
          Your rating
        </label>
        <div className="mt-2">
          <StarRating value={rating} onChange={setRating} interactive />
        </div>

        <label
          htmlFor={`review-body-${organizationSlug}`}
          className="mt-4 block text-xs font-bold uppercase tracking-wider text-[#6B6578]"
        >
          Review
        </label>
        <textarea
          id={`review-body-${organizationSlug}`}
          value={body}
          onChange={(event) => setBody(event.target.value)}
          maxLength={REVIEW_BODY_MAX}
          rows={3}
          placeholder={`What should other parents know? (${REVIEW_BODY_MIN}–${REVIEW_BODY_MAX} characters)`}
          className="mt-2 w-full resize-y rounded-2xl border border-[#E8E1D5] bg-white px-3.5 py-3 text-sm leading-relaxed text-[#1D2B4B] outline-none transition placeholder:text-[#A49DAC] focus:border-[#F6B346] focus:ring-2 focus:ring-[#F6B346]/40"
          required
        />
        <p className="mt-1 text-right text-[11px] font-semibold text-[#8A8494]">
          {body.trim().length}/{REVIEW_BODY_MAX}
        </p>

        <label
          htmlFor={`review-author-${organizationSlug}`}
          className="mt-2 block text-xs font-bold uppercase tracking-wider text-[#6B6578]"
        >
          Name <span className="font-semibold normal-case tracking-normal text-[#A49DAC]">(optional)</span>
        </label>
        <input
          id={`review-author-${organizationSlug}`}
          type="text"
          value={authorName}
          onChange={(event) => setAuthorName(event.target.value)}
          maxLength={REVIEW_AUTHOR_MAX}
          placeholder="e.g. Maya, UWS parent"
          className="mt-2 w-full rounded-2xl border border-[#E8E1D5] bg-white px-3.5 py-2.5 text-sm text-[#1D2B4B] outline-none transition placeholder:text-[#A49DAC] focus:border-[#F6B346] focus:ring-2 focus:ring-[#F6B346]/40"
        />

        {formError && (
          <p className="mt-3 text-sm font-semibold text-[#B42318]" role="alert">
            {formError}
          </p>
        )}
        {formSuccess && (
          <p className="mt-3 text-sm font-semibold text-[#1D6B3A]" role="status">
            {formSuccess}
          </p>
        )}

        <button
          type="submit"
          disabled={submitting}
          className="mt-4 inline-flex items-center justify-center gap-2 rounded-full bg-[#1D2B4B] px-5 py-2.5 text-sm font-bold text-white shadow-[0_6px_18px_rgba(29,43,75,0.16)] transition hover:bg-[#273A63] disabled:cursor-not-allowed disabled:opacity-60"
        >
          <MessageSquareText className="h-4 w-4 text-[#F6B346]" aria-hidden />
          <span>{submitting ? "Posting…" : "Post review"}</span>
        </button>
      </form>

      <div className="mt-5">
        {loading && (
          <p className="text-sm font-semibold text-[#8A8494]">Loading reviews…</p>
        )}
        {!loading && loadError && (
          <p className="text-sm font-semibold text-[#B42318]">{loadError}</p>
        )}
        {!loading && !loadError && reviews.length === 0 && (
          <p className="text-sm text-[#5A5466]">
            No reviews yet — be the first parent to share.
          </p>
        )}
        {!loading && !loadError && reviews.length > 0 && (
          <ul className="space-y-3">
            {reviews.map((review) => (
              <li
                key={review.id}
                className="rounded-2xl border border-[#EFE9DF] bg-white px-3.5 py-3.5"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <StarRating value={review.rating} size="sm" />
                  <span className="text-[11px] font-semibold text-[#8A8494]">
                    {formatReviewDate(review.createdAt)}
                  </span>
                </div>
                <p className="mt-2 text-sm leading-relaxed text-[#3F374C]">
                  {review.body}
                </p>
                <p className="mt-2 text-xs font-bold text-[#5A5466]">
                  {review.authorName || "A Little City Life parent"}
                </p>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}
