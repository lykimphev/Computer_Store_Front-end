import React from "react";
import { DollarSign, ShoppingBag, Package, Users, AlertTriangle, Plus, ArrowRight } from "lucide-react";
import { formatImageUrl } from "../../services/productService";

interface AdminDashboardTabProps {
  products: any[];
  orders: any[];
  users: any[];
  onNavigateTab: (tab: string) => void;
  onQuickAddProduct: () => void;
}

export const AdminDashboardTab: React.FC<AdminDashboardTabProps> = ({
  products,
  orders,
  users,
  onNavigateTab,
  onQuickAddProduct,
}) => {
  const totalRevenue = orders
    .filter((o) => o.order_status !== "cancelled")
    .reduce((sum, o) => sum + Number(o.total_amount || 0), 0);

  const lowStockProducts = products.filter((p) => Number(p.stock || 0) <= 5);
  const recentOrders = orders.slice(0, 6);

  const statusCounts = {
    pending: orders.filter((o) => o.order_status === "pending").length,
    processing: orders.filter((o) => o.order_status === "processing").length,
    delivered: orders.filter((o) => o.order_status === "delivered" || o.order_status === "completed").length,
    cancelled: orders.filter((o) => o.order_status === "cancelled").length,
  };

  const statCards = [
    {
      label: "Total Revenue",
      value: `$${totalRevenue.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`,
      color: "text-success",
      bg: "bg-success-subtle text-success",
      icon: <DollarSign size={24} />,
    },
    {
      label: "Total Orders",
      value: orders.length.toLocaleString(),
      color: "text-primary",
      bg: "bg-primary-subtle text-primary",
      icon: <ShoppingBag size={24} />,
    },
    {
      label: "Catalog Products",
      value: products.length.toLocaleString(),
      color: "text-dark",
      bg: "bg-info-subtle text-info",
      icon: <Package size={24} />,
    },
    {
      label: "Registered Users",
      value: users.length.toLocaleString(),
      color: "text-dark",
      bg: "bg-warning-subtle text-warning",
      icon: <Users size={24} />,
    },
  ];

  return (
    <div className="d-flex flex-column gap-4">
      {/* Stat Cards */}
      <div className="row g-3">
        {statCards.map((card) => (
          <div key={card.label} className="col-12 col-sm-6 col-xl-3">
            <div className="card border-0 shadow-sm rounded-4 p-4 bg-white h-100">
              <div className="d-flex align-items-center justify-content-between">
                <div>
                  <div className="text-secondary small fw-bold text-uppercase">{card.label}</div>
                  <div className={`h3 fw-bold mb-0 mt-2 ${card.color}`}>{card.value}</div>
                </div>
                <div className={`rounded-4 p-3 ${card.bg}`}>{card.icon}</div>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Quick Actions + Order Breakdown + Low Stock Alerts */}
      <div className="row g-4">
        <div className="col-12 col-lg-8">
          <div className="card border-0 shadow-sm rounded-4 p-4 bg-white h-100">
            <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
              <h5 className="fw-bold text-dark m-0">Recent Orders & Quick Actions</h5>
              <div className="d-flex gap-2">
                <button
                  type="button"
                  onClick={onQuickAddProduct}
                  className="btn btn-primary btn-sm rounded-3 fw-semibold d-flex align-items-center gap-1"
                >
                  <Plus size={16} /> Add Product
                </button>
                <button
                  type="button"
                  onClick={() => onNavigateTab("orders")}
                  className="btn btn-outline-secondary btn-sm rounded-3 fw-semibold d-flex align-items-center gap-1"
                >
                  All Orders <ArrowRight size={14} />
                </button>
              </div>
            </div>

            {/* Order Status Pills */}
            <div className="d-flex flex-wrap gap-2 mb-3">
              <span className="badge bg-warning-subtle text-dark px-3 py-2 rounded-pill">
                Pending: {statusCounts.pending}
              </span>
              <span className="badge bg-info-subtle text-dark px-3 py-2 rounded-pill">
                Processing: {statusCounts.processing}
              </span>
              <span className="badge bg-success-subtle text-success px-3 py-2 rounded-pill">
                Delivered: {statusCounts.delivered}
              </span>
              <span className="badge bg-danger-subtle text-danger px-3 py-2 rounded-pill">
                Cancelled: {statusCounts.cancelled}
              </span>
            </div>

            {recentOrders.length === 0 ? (
              <div className="text-muted small py-4 text-center">No orders yet.</div>
            ) : (
              <div className="table-responsive">
                <table className="table table-hover align-middle mb-0">
                  <thead className="table-light">
                    <tr>
                      <th className="small text-secondary">Order #</th>
                      <th className="small text-secondary">Customer</th>
                      <th className="small text-secondary">Total</th>
                      <th className="small text-secondary">Payment</th>
                      <th className="small text-secondary">Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {recentOrders.map((ord) => (
                      <tr key={ord.id}>
                        <td className="fw-bold font-monospace small">{ord.order_number}</td>
                        <td className="small">{ord.customer_name || ord.user?.name || "Customer"}</td>
                        <td className="fw-semibold small">${Number(ord.total_amount || 0).toFixed(2)}</td>
                        <td>
                          <span
                            className={`badge rounded-pill ${
                              ord.payment_status === "paid"
                                ? "bg-success-subtle text-success"
                                : "bg-warning-subtle text-dark"
                            }`}
                          >
                            {ord.payment_method?.toUpperCase()} ({ord.payment_status})
                          </span>
                        </td>
                        <td>
                          <span className="badge bg-primary-subtle text-primary rounded-pill">
                            {ord.order_status}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>

        <div className="col-12 col-lg-4">
          <div className="card border-0 shadow-sm rounded-4 p-4 bg-white h-100">
            <div className="d-flex justify-content-between align-items-center mb-3">
              <h5 className="fw-bold text-dark m-0 d-flex align-items-center gap-2">
                <AlertTriangle size={18} className="text-warning" /> Low Stock Alerts
              </h5>
              <span className="badge bg-warning-subtle text-dark rounded-pill">{lowStockProducts.length}</span>
            </div>
            {lowStockProducts.length === 0 ? (
              <div className="text-success small py-4 text-center fw-semibold">
                All products have healthy stock (&gt; 5 units).
              </div>
            ) : (
              <div className="d-flex flex-column gap-2" style={{ maxHeight: "320px", overflowY: "auto" }}>
                {lowStockProducts.slice(0, 10).map((p) => (
                  <div
                    key={p.id}
                    className="d-flex align-items-center justify-content-between p-2 rounded-3 bg-light border"
                  >
                    <div className="d-flex align-items-center gap-2 overflow-hidden">
                      <img
loading="lazy" decoding="async"                         src={formatImageUrl(p.image)}
                        alt={p.name}
                        className="rounded"
                        style={{ width: "34px", height: "34px", objectFit: "contain", background: "#fff" }}
                      />
                      <div className="text-truncate small fw-semibold">{p.name}</div>
                    </div>
                    <span className={`badge rounded-pill ${Number(p.stock) <= 0 ? "bg-danger" : "bg-warning text-dark"}`}>
                      {p.stock} left
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
