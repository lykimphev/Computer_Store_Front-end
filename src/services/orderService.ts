import apiClient from "../apis/apiClient";
import type { ApiResponse } from "../apis/apiResponse";
import type { CartItem } from "../model/CartItem";
import { authService } from "./authService";

const END_POINT = "/order";
const LEGACY_LOCAL_ORDERS_KEY = "kp_customer_order_invoices";

export interface OrderDetail {
  id: number;
  user_id: number;
  order_number: string;
  total_amount: number;
  payment_method: string;
  payment_status: string;
  order_status: string;
  shipping_address: string;
  phone: string;
  notes?: string;
  created_at: string;
  items: Array<{
    id: number;
    product_id: number;
    qty: number;
    price: number;
    subtotal: number;
    product?: {
      id: string;
      name: string;
      image: string;
      price: number;
      brand?: string;
    };
  }>;
}

/**
 * ORDER & INVOICE SERVICE LAYER
 * =============================
 * Handles checkout, order persistence, invoice fetching, and customer history.
 */
export const OrderService = {
  createOrder: async (
    items: CartItem[],
    paymentMethod: string = "cash",
    phone: string = "012 345 678",
    shippingAddress: string = "Phnom Penh, Cambodia"
  ): Promise<ApiResponse<any>> => {
    const currentUser = authService.getCurrentUser();

    try {
      const payload = {
        user_id: currentUser?.id && typeof currentUser.id === "number" ? currentUser.id : undefined,
        email: currentUser?.email,
        items: items.map((item) => ({
          product_id: item.product.id,
          qty: item.quantity,
        })),
        payment_method: paymentMethod,
        phone: phone || "012 345 678",
        shipping_address: shippingAddress || "Phnom Penh, Cambodia",
      };

      const response = await apiClient.post(END_POINT, payload);
      const resData = response.data || response;
      const orderObj = resData.data || resData;

      return {
        success: true,
        statuscode: 201,
        message: resData.message || "Order placed successfully",
        data: orderObj,
      };
    } catch (error: any) {
      const backendMessage = error?.response?.data?.message;
      throw new Error(backendMessage || "Failed to place order. Please try again.");
    }
  },

  getUserOrders: async (userEmail?: string): Promise<ApiResponse<any[]>> => {
    try {
      // Clear legacy local-only invoice cache so only real database records display.
      try {
        localStorage.removeItem(LEGACY_LOCAL_ORDERS_KEY);
      } catch {}

      const params: any = {};
      if (userEmail) params.email = userEmail;

      const response = await apiClient.get(END_POINT, { params });
      const resData = response.data || response;
      const orders = Array.isArray(resData.data) ? resData.data : Array.isArray(resData) ? resData : [];

      return {
        success: true,
        statuscode: 200,
        message: "Orders retrieved successfully",
        data: orders,
      };
    } catch (error: any) {
      return {
        success: false,
        statuscode: error?.response?.status || 500,
        message: error?.response?.data?.message || "Failed to fetch orders",
        data: [],
      };
    }
  },
};

export const orderService = OrderService;
export default OrderService;
