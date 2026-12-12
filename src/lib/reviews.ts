import { timingSafeEqual } from "node:crypto";
import { sql } from "@/lib/db";
import {
  REVIEW_AUTHOR_MAX,
  REVIEW_BODY_MAX,
  REVIEW_BODY_MIN,
  type OrganizationReview,
  type OrganizationReviewSummary,
} from "@/lib/reviews-shared";

export {
  REVIEW_AUTHOR_MAX,
  REVIEW_BODY_MAX,
  REVIEW_BODY_MIN,
  type OrganizationReview,
  type OrganizationReviewSummary,
} from "@/lib/reviews-shared";

type ReviewRow = {
  id: string;
  organization_slug: string;
  rating: number;
  body: string;
  author_name: string | null;
  created_at: string | Date;
};

function mapReview(row: ReviewRow): OrganizationReview {
  return {
    id: row.id,
    organizationSlug: row.organization_slug,
    rating: Number(row.rating),
    body: row.body,
    authorName: row.author_name,
    createdAt:
      row.created_at instanceof Date
        ? row.created_at.toISOString()
        : String(row.created_at),
  };
}

export async function listOrganizationReviews(
  organizationSlug: string,
): Promise<OrganizationReview[]> {
  const rows = await sql<ReviewRow>(
    `select id, organization_slug, rating, body, author_name, created_at
     from organization_reviews
     where organization_slug = $1
     order by created_at desc
     limit 100`,
    [organizationSlug],
  );
  return rows.map(mapReview);
}

export type CreateReviewInput = {
  organizationSlug: string;
  rating: number;
  body: string;
  authorName?: string | null;
};

export type CreateReviewResult =
  | { ok: true; review: OrganizationReview }
  | { ok: false; error: string };

export function validateReviewInput(input: {
  rating: unknown;
  body: unknown;
  authorName?: unknown;
}):
  | { ok: true; rating: number; body: string; authorName: string | null }
  | { ok: false; error: string } {
  const rating = Number(input.rating);
  if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
    return { ok: false, error: "Choose a rating from 1 to 5 stars." };
  }

  if (typeof input.body !== "string") {
    return { ok: false, error: "Write a short review." };
  }
  const body = input.body.trim().replace(/\s+/g, " ");
  if (body.length < REVIEW_BODY_MIN) {
    return {
      ok: false,
      error: `Reviews need at least ${REVIEW_BODY_MIN} characters.`,
    };
  }
  if (body.length > REVIEW_BODY_MAX) {
    return {
      ok: false,
      error: `Keep reviews to ${REVIEW_BODY_MAX} characters or fewer.`,
    };
  }

  let authorName: string | null = null;
  if (typeof input.authorName === "string") {
    const trimmed = input.authorName.trim().replace(/\s+/g, " ");
    if (trimmed.length > REVIEW_AUTHOR_MAX) {
      return {
        ok: false,
        error: `Names can be up to ${REVIEW_AUTHOR_MAX} characters.`,
      };
    }
    authorName = trimmed.length > 0 ? trimmed : null;
  }

  return { ok: true, rating, body, authorName };
}

export async function createOrganizationReview(
  input: CreateReviewInput,
): Promise<CreateReviewResult> {
  const validated = validateReviewInput(input);
  if (!validated.ok) {
    return validated;
  }

  const id = crypto.randomUUID();
  const rows = await sql<ReviewRow>(
    `insert into organization_reviews
       (id, organization_slug, rating, body, author_name)
     values ($1, $2, $3, $4, $5)
     returning id, organization_slug, rating, body, author_name, created_at`,
    [
      id,
      input.organizationSlug,
      validated.rating,
      validated.body,
      validated.authorName,
    ],
  );

  const row = rows[0];
  if (!row) {
    return { ok: false, error: "Could not save your review. Try again." };
  }

  return { ok: true, review: mapReview(row) };
}

type SummaryRow = {
  organization_slug: string;
  average_rating: number | string;
  review_count: number | string;
};

export async function getOrganizationReviewSummaries(): Promise<
  Record<string, OrganizationReviewSummary>
> {
  const rows = await sql<SummaryRow>(
    `select organization_slug,
            avg(rating)::float8 as average_rating,
            count(*)::int as review_count
     from organization_reviews
     group by organization_slug`,
  );

  const summaries: Record<string, OrganizationReviewSummary> = {};
  for (const row of rows) {
    const count = Number(row.review_count);
    if (!Number.isFinite(count) || count <= 0) continue;
    summaries[row.organization_slug] = {
      organizationSlug: row.organization_slug,
      averageRating: Math.round(Number(row.average_rating) * 10) / 10,
      reviewCount: count,
    };
  }
  return summaries;
}

export type DeleteReviewResult =
  | { ok: true }
  | { ok: false; error: string; status: 404 | 500 };

export async function deleteOrganizationReview(
  organizationSlug: string,
  reviewId: string,
): Promise<DeleteReviewResult> {
  try {
    const rows = await sql<{ id: string }>(
      `delete from organization_reviews
       where id = $1 and organization_slug = $2
       returning id`,
      [reviewId, organizationSlug],
    );
    if (!rows[0]) {
      return { ok: false, error: "Review not found.", status: 404 };
    }
    return { ok: true };
  } catch (error) {
    console.error("Failed to delete organization review", error);
    return {
      ok: false,
      error: "Could not delete that review right now.",
      status: 500,
    };
  }
}

/**
 * Admin key for removing reviews. Published apps need `REVIEWS_ADMIN_KEY`
 * bound as an app secret. Local/dev falls back to a fixed key when unset.
 */
export function getConfiguredReviewsAdminKey(): string | null {
  const fromEnv = process.env.REVIEWS_ADMIN_KEY?.trim() ?? "";
  if (fromEnv) return fromEnv;
  const published = (process.env.CURSOR_APP_ID?.trim() ?? "") !== "";
  if (!published) {
    return "local-reviews-admin";
  }
  return null;
}

export function isValidReviewsAdminKey(candidate: unknown): boolean {
  if (typeof candidate !== "string" || candidate.length === 0) return false;
  const expected = getConfiguredReviewsAdminKey();
  if (!expected) return false;
  const left = Buffer.from(candidate);
  const right = Buffer.from(expected);
  if (left.length !== right.length) return false;
  return timingSafeEqual(left, right);
}
