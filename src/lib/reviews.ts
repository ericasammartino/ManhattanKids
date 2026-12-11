import { sql } from "@/lib/db";
import {
  REVIEW_AUTHOR_MAX,
  REVIEW_BODY_MAX,
  REVIEW_BODY_MIN,
  type OrganizationReview,
} from "@/lib/reviews-shared";

export {
  REVIEW_AUTHOR_MAX,
  REVIEW_BODY_MAX,
  REVIEW_BODY_MIN,
  type OrganizationReview,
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
