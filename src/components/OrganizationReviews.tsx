"use client";

import { FormEvent, useEffect, useState } from "react";
import { KeyRound, Star, Trash2 } from "lucide-react";
import HandDrawnIcon from "@/components/HandDrawnIcon";
import RatingStars from "@/components/RatingStars";
import {
  REVIEW_AUTHOR_MAX,
  REVIEW_BODY_MAX,
  REVIEW_BODY_MIN,
  REVIEWS_ADMIN_SESSION_KEY,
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

function InteractiveStarRating({
  value,
  onChange,
}: {
  value: number;
  onChange: (rating: number) => void;
}) {
  return (
    <div className="inline-flex items-center gap-0.5" role="radiogroup" aria-label="Rating">
      {[1, 2, 3, 4, 5].map((star) => {
        const filled = star <= value;
        return (
          <button
            key={star}
            type="button"
            role="radio"
            aria-checked={value === star}
            aria-label={`${star} star${star === 1 ? "" : "s"}`}
            onClick={() => onChange(star)}
            className="rounded-md p-0.5 transition hover:scale-105 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F6B346]/focus-visible:ring-offset-1"
          >
            <Star
              className={`h-5 w-5 ${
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

function readStoredAdminKey(): string {
  if (typeof window === "undefined") return "";
  try {
    return sessionStorage.getItem(REVIEWS_ADMIN_SESSION_KEY)?.trim() ?? "";
  } catch {
    return "";
  }
}

function storeAdminKey(key: string) {
  try {
    sessionStorage.setItem(REVIEWS_ADMIN_SESSION_KEY, key);
  } catch {
    // Ignore private-mode / blocked storage.
  }
}

function clearStoredAdminKey() {
  try {
    sessionStorage.removeItem(REVIEWS_ADMIN_SESSION_KEY);
  } catch {
    // Ignore private-mode / blocked storage.
  }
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
  const [adminUnlocked, setAdminUnlocked] = useState(false);
  const [adminKey, setAdminKey] = useState("");
  const [adminDraft, setAdminDraft] = useState("");
  const [showAdminUnlock, setShowAdminUnlock] = useState(false);
  const [adminError, setAdminError] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  useEffect(() => {
    const stored = readStoredAdminKey();
    if (stored) {
      setAdminKey(stored);
      setAdminUnlocked(true);
    }
  }, []);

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

  function handleUnlock(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const trimmed = adminDraft.trim();
    if (!trimmed) {
      setAdminError("Enter the reviews admin key.");
      return;
    }
    storeAdminKey(trimmed);
    setAdminKey(trimmed);
    setAdminUnlocked(true);
    setShowAdminUnlock(false);
    setAdminDraft("");
    setAdminError(null);
  }

  function handleLock() {
    clearStoredAdminKey();
    setAdminKey("");
    setAdminUnlocked(false);
    setShowAdminUnlock(false);
    setAdminDraft("");
    setAdminError(null);
  }

  async function handleDelete(review: OrganizationReview) {
    if (!adminKey) return;
    const confirmed = window.confirm(
      `Remove this review${review.authorName ? ` from ${review.authorName}` : ""}?`,
    );
    if (!confirmed) return;

    setDeletingId(review.id);
    setAdminError(null);
    try {
      const response = await fetch(
        `/api/organizations/${encodeURIComponent(organizationSlug)}/reviews/${encodeURIComponent(review.id)}`,
        {
          method: "DELETE",
          headers: {
            "x-reviews-admin-key": adminKey,
          },
        },
      );
      const data = (await response.json().catch(() => ({}))) as {
        error?: string;
      };
      if (response.status === 401) {
        handleLock();
        setShowAdminUnlock(true);
        setAdminError("Admin key was rejected. Unlock again.");
        return;
      }
      if (!response.ok) {
        throw new Error(data.error || "Could not delete that review.");
      }
      setReviews((current) => current.filter((item) => item.id !== review.id));
    } catch (error) {
      setAdminError(
        error instanceof Error
          ? error.message
          : "Could not delete that review.",
      );
    } finally {
      setDeletingId(null);
    }
  }

  const average =
    reviews.length > 0
      ? reviews.reduce((sum, review) => sum + review.rating, 0) / reviews.length
      : null;

  return (
    <section className="rounded-[1.5rem] border border-[#EAE1D4]/70 bg-white p-5 shadow-[0_4px_18px_rgba(41,35,54,0.04)] sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="font-heading text-lg font-extrabold tracking-tight text-[#292336] sm:text-xl">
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
            <p className="mt-0.5 text-sm font-extrabold text-[#292336]">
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
          <InteractiveStarRating value={rating} onChange={setRating} />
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
          className="mt-2 w-full resize-y rounded-2xl border border-[#EAE1D4]/70 bg-white px-3.5 py-3 text-sm leading-relaxed text-[#292336] outline-none transition placeholder:text-[#A49DAC] focus:border-[#E6D38A] focus:ring-2 focus:ring-[#FFEEAE]"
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
          className="mt-2 w-full rounded-2xl border border-[#EAE1D4]/70 bg-white px-3.5 py-2.5 text-sm text-[#292336] outline-none transition placeholder:text-[#A49DAC] focus:border-[#E6D38A] focus:ring-2 focus:ring-[#FFEEAE]"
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
          className="mt-4 inline-flex items-center justify-center gap-2 rounded-full bg-[#292336] px-5 py-2.5 text-sm font-bold text-white shadow-[0_6px_18px_rgba(41,35,54,0.16)] transition hover:bg-[#4DA6B5] hover:text-[#292336] disabled:cursor-not-allowed disabled:opacity-60"
        >
          <HandDrawnIcon name="speech-bubble" className="h-4 w-4 shrink-0" inverted />
          <span>{submitting ? "Posting…" : "Post review"}</span>
        </button>
      </form>

      <div className="mt-5">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <p className="text-xs font-bold uppercase tracking-[0.12em] text-[#8A8494]">
            Reviews
          </p>
          {adminUnlocked ? (
            <button
              type="button"
              onClick={handleLock}
              className="text-[11px] font-semibold text-[#8A8494] underline-offset-2 hover:text-[#292336] hover:underline hover:decoration-[#4DA6B5] hover:decoration-2"
            >
              Lock admin
            </button>
          ) : (
            <button
              type="button"
              onClick={() => {
                setShowAdminUnlock((open) => !open);
                setAdminError(null);
              }}
              className="inline-flex items-center gap-1 rounded-full border border-[#EAE1D4]/70 bg-[#FDFBF7] px-2.5 py-1 text-[11px] font-bold text-[#5A5466] transition hover:border-[#4DA6B5]/80 hover:text-[#292336] hover:underline hover:decoration-[#4DA6B5] hover:decoration-2"
            >
              <KeyRound className="h-3 w-3" aria-hidden />
              Manage reviews
            </button>
          )}
        </div>

        {showAdminUnlock && !adminUnlocked && (
          <form
            onSubmit={handleUnlock}
            className="mb-4 rounded-2xl border border-dashed border-[#E0D7C8] bg-[#FDFBF7] p-3"
          >
            <label
              htmlFor={`reviews-admin-key-${organizationSlug}`}
              className="block text-[11px] font-bold uppercase tracking-wider text-[#6B6578]"
            >
              Reviews admin key
            </label>
            <div className="mt-2 flex flex-wrap gap-2">
              <input
                id={`reviews-admin-key-${organizationSlug}`}
                type="password"
                value={adminDraft}
                onChange={(event) => setAdminDraft(event.target.value)}
                autoComplete="off"
                placeholder="Enter admin key"
                className="min-w-[12rem] flex-1 rounded-xl border border-[#EAE1D4]/70 bg-white px-3 py-2 text-sm text-[#292336] outline-none focus:border-[#E6D38A] focus:ring-2 focus:ring-[#FFEEAE]"
              />
              <button
                type="submit"
                className="rounded-full bg-[#292336] px-4 py-2 text-xs font-bold text-white transition hover:bg-[#4DA6B5] hover:text-[#292336]"
              >
                Unlock
              </button>
            </div>
            <p className="mt-2 text-[11px] leading-relaxed text-[#8A8494]">
              Unlocks delete controls for this browser tab. Uses the
              REVIEWS_ADMIN_KEY app secret.
            </p>
          </form>
        )}

        {adminError && (
          <p className="mb-3 text-sm font-semibold text-[#B42318]" role="alert">
            {adminError}
          </p>
        )}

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
                  <RatingStars value={review.rating} size="sm" />
                  <div className="flex items-center gap-2">
                    <span className="text-[11px] font-semibold text-[#8A8494]">
                      {formatReviewDate(review.createdAt)}
                    </span>
                    {adminUnlocked && (
                      <button
                        type="button"
                        onClick={() => void handleDelete(review)}
                        disabled={deletingId === review.id}
                        className="inline-flex items-center gap-1 rounded-full border border-[#F0D9D6] bg-[#FFF8F7] px-2.5 py-1 text-[11px] font-bold text-[#B42318] transition hover:bg-[#4DA6B5] hover:text-[#292336] disabled:cursor-not-allowed disabled:opacity-60"
                      >
                        <Trash2 className="h-3 w-3" aria-hidden />
                        {deletingId === review.id ? "Removing…" : "Remove"}
                      </button>
                    )}
                  </div>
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
