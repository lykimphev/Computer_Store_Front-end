import apiClient from "../apis/apiClient";
import type { ApiResponse } from "../apis/apiResponse";
import type { CreateReviewPayload, Review } from "../model/Review";

const END_POINT = "/reviews";

/**
 * REVIEW SERVICE LAYER
 * ====================
 * Handles fetching, creating, and deleting customer product reviews.
 */
export const ReviewService = {
  getReviewsByProduct: async (productId: string | number): Promise<ApiResponse<Review[]>> => {
    try {
      const response = await apiClient.get(END_POINT, {
        params: { product_id: productId },
      });
      const resData = response.data || response;
      const reviews: Review[] = Array.isArray(resData?.data)
        ? resData.data
        : Array.isArray(resData)
          ? resData
          : [];

      return {
        success: true,
        statuscode: 200,
        message: resData?.message || "Reviews fetched successfully",
        data: reviews,
      };
    } catch (error: any) {
      return {
        success: false,
        statuscode: error?.response?.status || 500,
        message: error?.response?.data?.message || "Failed to fetch reviews",
        data: [],
      };
    }
  },

  createReview: async (payload: CreateReviewPayload): Promise<ApiResponse<Review | null>> => {
    try {
      const response = await apiClient.post(END_POINT, payload);
      const resData = response.data || response;
      const review: Review | null = resData?.data || null;

      return {
        success: true,
        statuscode: response.status || 201,
        message: resData?.message || "Review submitted successfully",
        data: review,
      };
    } catch (error: any) {
      return {
        success: false,
        statuscode: error?.response?.status || 500,
        message: error?.response?.data?.message || "Failed to submit review",
        data: null,
      };
    }
  },

  deleteReview: async (reviewId: number): Promise<ApiResponse<null>> => {
    try {
      const response = await apiClient.delete(`${END_POINT}/${reviewId}`);
      return {
        success: true,
        statuscode: 200,
        message: response.data?.message || "Review deleted",
        data: null,
      };
    } catch (error: any) {
      return {
        success: false,
        statuscode: error?.response?.status || 500,
        message: error?.response?.data?.message || "Failed to delete review",
        data: null,
      };
    }
  },
};

export const reviewService = ReviewService;
export default ReviewService;
