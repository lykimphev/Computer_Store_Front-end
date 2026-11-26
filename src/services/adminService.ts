import apiClient from "../apis/apiClient";

const unwrap = (res: any) => res?.data?.data ?? res?.data ?? res;

/**
 * Resize and compress a selected image file into a compact data URL
 * so it uploads cleanly without hitting serverless payload limits.
 */
export const fileToCompressedDataUrl = (file: File, maxDimension = 800, quality = 0.82): Promise<string> =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Failed to read selected image file"));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error("Invalid image format"));
      img.onload = () => {
        const scale = Math.min(1, maxDimension / Math.max(img.width, img.height));
        const canvas = document.createElement("canvas");
        canvas.width = Math.max(1, Math.round(img.width * scale));
        canvas.height = Math.max(1, Math.round(img.height * scale));
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          resolve(String(reader.result));
          return;
        }
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        const mime = file.type === "image/png" ? "image/png" : "image/jpeg";
        resolve(canvas.toDataURL(mime, quality));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });

const makeCrud = (endpoint: string) => ({
  list: async (params?: Record<string, any>) => unwrap(await apiClient.get(endpoint, { params })),
  create: async (payload: Record<string, any>) => unwrap(await apiClient.post(endpoint, payload)),
  update: async (id: number | string, payload: Record<string, any>) =>
    unwrap(await apiClient.put(`${endpoint}/${id}`, payload)),
  remove: async (id: number | string) => unwrap(await apiClient.delete(`${endpoint}/${id}`)),
});

export const AdminService = {
  products: makeCrud("/products"),
  categories: makeCrud("/categories"),
  brands: makeCrud("/brands"),
  suppliers: makeCrud("/suppliers"),
  employees: makeCrud("/employees"),
  orders: makeCrud("/orders"),
  payments: makeCrud("/payments"),
  paymentMethods: makeCrud("/payment-methods"),
  purchases: makeCrud("/purchases"),
  roles: makeCrud("/roles"),
  reviews: makeCrud("/reviews"),
  users: {
    ...makeCrud("/users"),
    toggleStatus: async (id: number | string) =>
      (await apiClient.patch(`/users/${id}/toggle-status`)).data,
  },
  invoices: {
    list: async () => unwrap(await apiClient.get("/invoices")),
  },
};

export default AdminService;
