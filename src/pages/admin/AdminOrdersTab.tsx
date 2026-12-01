import React, { useState } from "react";
import { Trash2, Eye, X, Printer } from "lucide-react";
import { AdminService } from "../../services/adminService";

interface AdminOrdersTabProps {
  mode: "orders" | "payments" | "invoices";
  orders: any[];
  employees: any[];
  payments: any[];
  invoices: any[];
  onRefresh: () => Promise<void>;
  onNotify: (msg: string, type?: "success" | "danger") => void;
}

export const AdminOrdersTab: React.FC<AdminOrdersTabProps> = ({
  mode,
  orders,
  employees,
  payments,
  invoices,
  onRefresh,
  onNotify,
}) => {
  const [selectedOrder, setSelectedOrder] = useState<any | null>(null);

  const handleOrderPatch = async (orderId: number, patch: Record<string, any>) => {
    try {
      await AdminService.orders.update(orderId, patch);
      onNotify("Order updated.");
      await onRefresh();
    } catch (err: any) {
      onNotify(err?.response?.data?.message || "Failed to update order", "danger");
    }
  };

  const handleDeleteOrder = async (order: any) => {
    if (!window.confirm(`Delete order ${order.order_number}?`)) return;
    try {
      await AdminService.orders.remove(order.id);
      onNotify("Order deleted.");
      await onRefresh();
    } catch (err: any) {
      onNotify(err?.response?.data?.message || "Failed to delete order", "danger");
    }
  };

  const handlePaymentStatus = async (paymentId: number, payment_status: string) => {
    try {
      await AdminService.payments.update(paymentId, { payment_status });
      onNotify("Payment status updated.");
      await onRefresh();
    } catch (err: any) {
      onNotify(err?.response?.data?.message || "Failed to update payment", "danger");
    }
  };

  if (mode === "payments") {
    return (
      <div className="card border-0 shadow-sm rounded-4 p-4 bg-white">
        <h5 className="fw-bold text-dark mb-1">Payments History ({payments.length})</h5>
        <small className="text-muted mb-3 d-block">Verify KHQR, card, and cash transactions</small>

        <div className="table-responsive">
          <table className="table table-hover align-middle mb-0">
            <thead className="table-light">
              <tr>
                <th>Transaction Ref</th>
                <th>Order #</th>
                <th>Method</th>
                <th>Amount</th>
                <th>Status</th>
                <th>Date</th>
              </tr>
            </thead>
            <tbody>
              {payments.map((pay) => (
                <tr key={pay.id}>
                  <td className="font-monospace small fw-bold">{pay.transactionRef || `#${pay.id}`}</td>
                  <td className="font-monospace small">{pay.order?.orderNumber || `#${pay.orderId}`}</td>
                  <td className="small">{pay.paymentMethod?.name || pay.order?.paymentMethod || "—"}</td>
                  <td className="fw-bold small">${Number(pay.amount || 0).toFixed(2)}</td>
                  <td>
                    <select
                      className="form-select form-select-sm"
                      style={{ width: "130px" }}
                      value={pay.paymentStatus || "pending"}
                      onChange={(e) => handlePaymentStatus(pay.id, e.target.value)}
                    >
                      <option value="pending">pending</option>
                      <option value="paid">paid</option>
                      <option value="failed">failed</option>
                    </select>
                  </td>
                  <td className="small text-muted">{new Date(pay.createdAt).toLocaleDateString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    );
  }

  if (mode === "invoices") {
    return (
      <div className="card border-0 shadow-sm rounded-4 p-4 bg-white">
        <div className="d-flex justify-content-between align-items-center mb-3">
          <div>
            <h5 className="fw-bold text-dark mb-0">Invoices ({invoices.length})</h5>
            <small className="text-muted">Auto-generated order receipts & warranty invoices</small>
          </div>
          <button type="button" className="btn btn-sm btn-outline-secondary rounded-3 d-flex align-items-center gap-1" onClick={() => window.print()}>
            <Printer size={15} /> Print
          </button>
        </div>

        <div className="table-responsive">
          <table className="table table-hover align-middle mb-0">
            <thead className="table-light">
              <tr>
                <th>Invoice #</th>
                <th>Order #</th>
                <th>Items</th>
                <th>Total</th>
                <th>Status</th>
                <th>Issued</th>
              </tr>
            </thead>
            <tbody>
              {invoices.map((inv) => (
                <tr key={inv.id}>
                  <td className="font-monospace fw-bold small">{inv.invoiceNumber}</td>
                  <td className="font-monospace small">{inv.order?.orderNumber || `#${inv.orderId}`}</td>
                  <td className="small">
                    {Array.isArray(inv.details)
                      ? inv.details.map((d: any) => `${d.product?.name || "Item"} × ${d.qty}`).join(", ")
                      : "—"}
                  </td>
                  <td className="fw-bold small">${Number(inv.totalAmount || 0).toFixed(2)}</td>
                  <td>
                    <span className={`badge rounded-pill ${inv.status === "paid" ? "bg-success-subtle text-success" : "bg-warning-subtle text-dark"}`}>
                      {inv.status}
                    </span>
                  </td>
                  <td className="small text-muted">
                    {inv.issuedAt ? new Date(inv.issuedAt).toLocaleDateString() : "—"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    );
  }

  const deliveryEmployees = employees.filter(
    (emp) =>
      String(emp.status || "").toLowerCase() === "active" &&
      String(emp.position || "").toLowerCase().includes("delivery")
  );

  return (
    <div className="card border-0 shadow-sm rounded-4 p-4 bg-white">
      <h5 className="fw-bold text-dark mb-1">Orders Management ({orders.length})</h5>
      <small className="text-muted mb-3 d-block">Update order status, payment status, and assign delivery staff</small>

      <div className="table-responsive">
        <table className="table table-hover align-middle mb-0">
          <thead className="table-light">
            <tr>
              <th>Order #</th>
              <th>Customer</th>
              <th>Total</th>
              <th>Delivery</th>
              <th>Payment</th>
              <th>Order Status</th>
              <th className="text-end">Actions</th>
            </tr>
          </thead>
          <tbody>
            {orders.map((ord) => {
              const assignedExtra =
                ord.employee_id && !deliveryEmployees.some((d) => Number(d.id) === Number(ord.employee_id))
                  ? employees.find((e) => Number(e.id) === Number(ord.employee_id))
                  : null;
              const driverOptions = assignedExtra ? [assignedExtra, ...deliveryEmployees] : deliveryEmployees;
              return (
              <tr key={ord.id}>
                <td>
                  <div className="font-monospace fw-bold small">{ord.order_number}</div>
                  <div className="text-muted" style={{ fontSize: "12px" }}>
                    {new Date(ord.created_at).toLocaleDateString()}
                  </div>
                </td>
                <td className="small">
                  <div className="fw-semibold">{ord.customer_name || ord.user?.name || "Customer"}</div>
                  <div className="text-muted">{ord.phone || "—"}</div>
                </td>
                <td className="fw-bold text-primary small">${Number(ord.total_amount || 0).toFixed(2)}</td>
                <td>
                  <select
                    className="form-select form-select-sm"
                    style={{ minWidth: "135px" }}
                    value={ord.employee_id ? String(ord.employee_id) : ""}
                    onChange={(e) =>
                      handleOrderPatch(ord.id, {
                        employee_id: e.target.value ? Number(e.target.value) : null,
                      })
                    }
                  >
                    <option value="">Unassigned</option>
                    {driverOptions.map((emp) => (
                      <option key={emp.id} value={String(emp.id)}>
                        {emp.name}
                      </option>
                    ))}
                  </select>
                </td>
                <td>
                  <select
                    className="form-select form-select-sm"
                    style={{ width: "115px" }}
                    value={ord.payment_status || "pending"}
                    onChange={(e) => handleOrderPatch(ord.id, { payment_status: e.target.value })}
                  >
                    <option value="pending">pending</option>
                    <option value="paid">paid</option>
                    <option value="failed">failed</option>
                  </select>
                </td>
                <td>
                  <select
                    className="form-select form-select-sm"
                    style={{ width: "130px" }}
                    value={ord.order_status || "pending"}
                    onChange={(e) => handleOrderPatch(ord.id, { order_status: e.target.value })}
                  >
                    <option value="pending">pending</option>
                    <option value="processing">processing</option>
                    <option value="shipped">shipped</option>
                    <option value="delivered">delivered</option>
                    <option value="cancelled">cancelled</option>
                  </select>
                </td>
                <td className="text-end">
                  <div className="d-inline-flex gap-1">
                    <button
                      type="button"
                      className="btn btn-sm btn-outline-primary rounded-2"
                      onClick={() => setSelectedOrder(ord)}
                      title="Order Details"
                    >
                      <Eye size={14} />
                    </button>
                    <button
                      type="button"
                      className="btn btn-sm btn-outline-danger rounded-2"
                      onClick={() => handleDeleteOrder(ord)}
                      title="Delete Order"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </td>
              </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Order Details Modal */}
      {selectedOrder && (
        <div
          className="modal fade show d-block"
          style={{ backgroundColor: "rgba(15, 23, 42, 0.65)", zIndex: 1055 }}
          onClick={() => setSelectedOrder(null)}
        >
          <div className="modal-dialog modal-dialog-centered" onClick={(e) => e.stopPropagation()}>
            <div className="modal-content rounded-4 border-0 shadow-lg">
              <div className="modal-header border-0 pb-0">
                <h5 className="modal-title fw-bold">Order {selectedOrder.order_number}</h5>
                <button type="button" className="btn btn-light btn-sm rounded-circle" onClick={() => setSelectedOrder(null)}>
                  <X size={18} />
                </button>
              </div>
              <div className="modal-body d-flex flex-column gap-2 small">
                <div><strong>Customer:</strong> {selectedOrder.customer_name} ({selectedOrder.phone})</div>
                <div><strong>Address:</strong> {selectedOrder.shipping_address || "—"}</div>
                <div><strong>Notes:</strong> {selectedOrder.notes || "—"}</div>
                <hr className="my-2" />
                <div className="fw-bold">Items:</div>
                {Array.isArray(selectedOrder.items) &&
                  selectedOrder.items.map((it: any) => (
                    <div key={it.id} className="d-flex justify-content-between py-1 border-bottom">
                      <span>{it.product_name || it.product?.name} × {it.qty}</span>
                      <span className="fw-semibold">${Number(it.subtotal || 0).toFixed(2)}</span>
                    </div>
                  ))}
                <div className="d-flex justify-content-between fw-bold fs-6 pt-2">
                  <span>Total</span>
                  <span className="text-primary">${Number(selectedOrder.total_amount || 0).toFixed(2)}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
