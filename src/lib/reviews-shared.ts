export const REVIEW_BODY_MIN = 10;
export const REVIEW_BODY_MAX = 500;
export const REVIEW_AUTHOR_MAX = 80;

export type OrganizationReview = {
  id: string;
  organizationSlug: string;
  rating: number;
  body: string;
  authorName: string | null;
  createdAt: string;
};

export type OrganizationReviewSummary = {
  organizationSlug: string;
  averageRating: number;
  reviewCount: number;
};

/** sessionStorage key for the unlocked reviews admin key (client only). */
export const REVIEWS_ADMIN_SESSION_KEY = "manhattanKids.reviewsAdminKey";
