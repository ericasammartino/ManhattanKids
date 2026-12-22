import { NextResponse } from "next/server";
import { REVIEWS_ENABLED } from "@/lib/feature-flags";
import { getOrganizationProfileBySlug } from "@/lib/organization-profiles";
import {
  createOrganizationReview,
  listOrganizationReviews,
} from "@/lib/reviews";
import {
  consumeReviewPostSlot,
  reviewClientKey,
} from "@/lib/reviews-rate-limit";

type RouteContext = {
  params: Promise<{ slug: string }>;
};

export async function GET(_request: Request, context: RouteContext) {
  if (!REVIEWS_ENABLED) {
    return NextResponse.json({ error: "Reviews are unavailable." }, { status: 404 });
  }
  const { slug } = await context.params;
  const profile = getOrganizationProfileBySlug(slug);
  if (!profile) {
    return NextResponse.json({ error: "Organization not found." }, { status: 404 });
  }

  try {
    const reviews = await listOrganizationReviews(profile.slug);
    return NextResponse.json({ reviews });
  } catch (error) {
    console.error("Failed to list organization reviews", error);
    return NextResponse.json(
      { error: "Could not load reviews right now." },
      { status: 500 },
    );
  }
}

export async function POST(request: Request, context: RouteContext) {
  if (!REVIEWS_ENABLED) {
    return NextResponse.json({ error: "Reviews are unavailable." }, { status: 404 });
  }
  const { slug } = await context.params;
  const profile = getOrganizationProfileBySlug(slug);
  if (!profile) {
    return NextResponse.json({ error: "Organization not found." }, { status: 404 });
  }

  const rate = consumeReviewPostSlot(reviewClientKey(request));
  if (!rate.ok) {
    return NextResponse.json(
      {
        error:
          "Too many reviews from this network. Try again later.",
      },
      {
        status: 429,
        headers: { "Retry-After": String(rate.retryAfterSeconds) },
      },
    );
  }

  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }

  if (!payload || typeof payload !== "object") {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }

  const body = payload as {
    rating?: unknown;
    body?: unknown;
    authorName?: unknown;
  };

  try {
    const result = await createOrganizationReview({
      organizationSlug: profile.slug,
      rating: body.rating as number,
      body: body.body as string,
      authorName:
        typeof body.authorName === "string" ? body.authorName : null,
    });

    if (!result.ok) {
      return NextResponse.json({ error: result.error }, { status: 400 });
    }

    return NextResponse.json({ review: result.review }, { status: 201 });
  } catch (error) {
    console.error("Failed to create organization review", error);
    return NextResponse.json(
      { error: "Could not save your review right now." },
      { status: 500 },
    );
  }
}
