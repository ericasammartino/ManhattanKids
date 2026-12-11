import { NextResponse } from "next/server";
import { getOrganizationProfileBySlug } from "@/lib/organization-profiles";
import {
  deleteOrganizationReview,
  getConfiguredReviewsAdminKey,
  isValidReviewsAdminKey,
} from "@/lib/reviews";

type RouteContext = {
  params: Promise<{ slug: string; id: string }>;
};

function readAdminKey(request: Request): string | null {
  const header = request.headers.get("x-reviews-admin-key");
  if (header && header.trim()) return header.trim();
  const url = new URL(request.url);
  const queryKey = url.searchParams.get("adminKey");
  if (queryKey && queryKey.trim()) return queryKey.trim();
  return null;
}

export async function DELETE(request: Request, context: RouteContext) {
  const { slug, id } = await context.params;
  const profile = getOrganizationProfileBySlug(slug);
  if (!profile) {
    return NextResponse.json({ error: "Organization not found." }, { status: 404 });
  }

  if (!getConfiguredReviewsAdminKey()) {
    return NextResponse.json(
      {
        error:
          "Review deletion is not configured. Set the REVIEWS_ADMIN_KEY app secret.",
      },
      { status: 503 },
    );
  }

  if (!isValidReviewsAdminKey(readAdminKey(request))) {
    return NextResponse.json(
      { error: "Invalid admin key." },
      { status: 401 },
    );
  }

  if (!id || typeof id !== "string") {
    return NextResponse.json({ error: "Review not found." }, { status: 404 });
  }

  const result = await deleteOrganizationReview(profile.slug, id);
  if (!result.ok) {
    return NextResponse.json({ error: result.error }, { status: result.status });
  }

  return NextResponse.json({ ok: true });
}
