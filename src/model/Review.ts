/**
 * PRODUCT REVIEW DATA MODEL
 */
export interface ReviewUser {
  id: number;
  name: string;
}

export interface Review {
  id: number;
  productId: number;
  userId: number;
  rating: number;
  comment: string | null;
  createdAt: string;
  user?: ReviewUser;
}

export interface CreateReviewPayload {
  product_id: number;
  rating: number;
  comment?: string;
}
