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
