import React, { useState } from "react";
import { Plus, Pencil, Trash2, Star, PackagePlus, X } from "lucide-react";
import { AdminService } from "../../services/adminService";

interface AdminStockReviewsTabProps {
  mode: "purchases" | "reviews";
  purchases: any[];
  suppliers: any[];
  products: any[];
  reviews: any[];
  onRefresh: () => Promise<void>;
  onNotify: (msg: string, type?: "success" | "danger") => void;
}

export const AdminStockReviewsTab: React.FC<AdminStockReviewsTabProps> = ({
  mode,
  purchases,
  suppliers,
  products,
  reviews,
  onRefresh,
  onNotify,
}) => {
  const [supplierId, setSupplierId] = useState(suppliers[0]?.id ? String(suppliers[0].id) : "");
  const [productId, setProductId] = useState(products[0]?.id ? String(products[0].id) : "");
  const [qty, setQty] = useState("5");
  const [unitCost, setUnitCost] = useState("100");
  const [saving, setSaving] = useState(false);
  const [editingPo, setEditingPo] = useState<any | null>(null);
  const [editForm, setEditForm] = useState({ supplier_id: "", qty: "1", unit_cost: "0" });
  const [savingEdit, setSavingEdit] = useState(false);

  const openEditPurchase = (po: any) => {
    const firstItem = po.items?.[0];
    setEditingPo(po);
    setEditForm({
      supplier_id: String(po.supplierId || suppliers[0]?.id || ""),
      qty: String(firstItem?.qty ?? 1),
      unit_cost: String(Number(firstItem?.unitCost ?? po.totalCost ?? 0)),
    });
  };

  const handleUpdatePurchase = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingPo) return;
    setSavingEdit(true);
    try {
      await AdminService.purchases.update(editingPo.id, {
        supplier_id: Number(editForm.supplier_id),
        qty: Number(editForm.qty),
        unit_cost: Number(editForm.unit_cost),
      });
      setEditingPo(null);
      onNotify("Purchase updated & stock synced!");
      await onRefresh();
    } catch (err: any) {
      onNotify(err?.response?.data?.message || "Failed to update purchase", "danger");
    } finally {
      setSavingEdit(false);
    }
  };

  const handleStockIn = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supplierId || !productId) return;
    setSaving(true);
    try {
      await AdminService.purchases.create({
        supplier_id: Number(supplierId),
        status: "received",
        items: [
          {
            product_id: Number(productId),
            qty: Number(qty),
            unit_cost: Number(unitCost),
          },
        ],
      });
      onNotify("Stock-in purchase recorded & product stock updated!");
      await onRefresh();
    } catch (err: any) {
      onNotify(err?.response?.data?.message || "Failed to record purchase", "danger");
    } finally {
      setSaving(false);
    }
  };

  const handleDeletePurchase = async (id: number) => {
    if (!window.confirm("Delete this purchase record?")) return;
    try {
      await AdminService.purchases.remove(id);
      onNotify("Purchase deleted.");
      await onRefresh();
    } catch (err: any) {
      onNotify(err?.response?.data?.message || "Failed to delete purchase", "danger");
    }
  };

  const handleDeleteReview = async (id: number) => {
    if (!window.confirm("Delete this customer review?")) return;
    try {
      await AdminService.reviews.remove(id);
      onNotify("Review deleted.");
      await onRefresh();
    } catch (err: any) {
      onNotify(err?.response?.data?.message || "Failed to delete review", "danger");
    }
  };

  if (mode === "reviews") {
    return (
      <div className="card border-0 shadow-sm rounded-4 p-4 bg-white">
        <h5 className="fw-bold text-dark mb-1">Customer Reviews ({reviews.length})</h5>
        <small className="text-muted mb-3 d-block">Moderate ratings and feedback across all products</small>

        <div className="table-responsive">
          <table className="table table-hover align-middle mb-0">
            <thead className="table-light">
              <tr>
                <th>Product</th>
                <th>Customer</th>
                <th>Rating</th>
                <th>Comment</th>
                <th>Date</th>
                <th className="text-end">Action</th>
              </tr>
            </thead>
            <tbody>
              {reviews.length === 0 ? (
                <tr>
                  <td colSpan={6} className="text-center text-muted py-4">No reviews yet.</td>
                </tr>
              ) : (
                reviews.map((rev) => (
                  <tr key={rev.id}>
                    <td className="fw-semibold small">{rev.product?.name || `#${rev.productId}`}</td>
                    <td className="small">{rev.user?.name || "Customer"}</td>
                    <td>
                      <span className="badge bg-warning-subtle text-dark d-inline-flex align-items-center gap-1">
                        <Star size={12} fill="#f59e0b" color="#f59e0b" /> {rev.rating}/5
                      </span>
                    </td>
                    <td className="small text-secondary">{rev.comment || "—"}</td>
                    <td className="small text-muted">{new Date(rev.createdAt).toLocaleDateString()}</td>
                    <td className="text-end">
                      <button
                        type="button"
                        className="btn btn-sm btn-outline-danger rounded-2"
                        onClick={() => handleDeleteReview(rev.id)}
                      >
                        <Trash2 size={14} />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    );
  }

  return (
    <div className="d-flex flex-column gap-4">
      <div className="card border-0 shadow-sm rounded-4 p-4 bg-white">
        <h5 className="fw-bold text-dark mb-3 d-flex align-items-center gap-2">
          <PackagePlus size={20} className="text-primary" /> New Stock-In Purchase
        </h5>
        <form onSubmit={handleStockIn} className="row g-3 align-items-end">
          <div className="col-md-3">
            <label className="form-label small fw-semibold">Supplier</label>
            <select
              className="form-select"
              required
              value={supplierId || (suppliers[0]?.id ? String(suppliers[0].id) : "")}
              onChange={(e) => setSupplierId(e.target.value)}
            >
              {suppliers.map((s) => (
                <option key={s.id} value={String(s.id)}>{s.company_name || s.name}</option>
              ))}
            </select>
          </div>
          <div className="col-md-4">
            <label className="form-label small fw-semibold">Product</label>
            <select
              className="form-select"
              required
              value={productId || (products[0]?.id ? String(products[0].id) : "")}
              onChange={(e) => setProductId(e.target.value)}
            >
              {products.map((p) => (
                <option key={p.id} value={String(p.id)}>
                  {p.name} (Stock: {p.stock})
                </option>
              ))}
            </select>
          </div>
          <div className="col-md-2">
            <label className="form-label small fw-semibold">Qty</label>
            <input
              type="number"
              min="1"
              className="form-control"
              required
              value={qty}
              onChange={(e) => setQty(e.target.value)}
            />
          </div>
          <div className="col-md-2">
            <label className="form-label small fw-semibold">Unit Cost ($)</label>
            <input
              type="number"
              step="0.01"
              min="0"
              className="form-control"
              required
              value={unitCost}
              onChange={(e) => setUnitCost(e.target.value)}
            />
          </div>
          <div className="col-md-1">
            <button type="submit" className="btn btn-primary w-100 rounded-3" disabled={saving} title="Add Stock">
              <Plus size={18} />
            </button>
          </div>
        </form>
      </div>

      <div className="card border-0 shadow-sm rounded-4 p-4 bg-white">
        <h5 className="fw-bold text-dark mb-3">Stock-In History ({purchases.length})</h5>
        <div className="table-responsive">
          <table className="table table-hover align-middle mb-0">
            <thead className="table-light">
              <tr>
                <th>PO Number</th>
                <th>Supplier</th>
                <th>Items</th>
                <th>Total Cost</th>
                <th>Status</th>
                <th>Date</th>
                <th className="text-end">Action</th>
              </tr>
            </thead>
            <tbody>
              {purchases.map((po) => (
                <tr key={po.id}>
                  <td className="font-monospace fw-bold small">{po.purchaseNumber}</td>
                  <td className="small">{po.supplier?.companyName || "—"}</td>
                  <td className="small">
                    {Array.isArray(po.items)
                      ? po.items.map((it: any) => `${it.product?.name || "Item"} × ${it.qty}`).join(", ")
                      : "—"}
                  </td>
                  <td className="fw-bold small">${Number(po.totalCost || 0).toFixed(2)}</td>
                  <td><span className="badge bg-success-subtle text-success rounded-pill">{po.status}</span></td>
                  <td className="small text-muted">{new Date(po.purchaseDate).toLocaleDateString()}</td>
                  <td className="text-end">
                    <div className="d-inline-flex gap-1">
                      <button
                        type="button"
                        className="btn btn-sm btn-outline-primary rounded-2"
                        onClick={() => openEditPurchase(po)}
                        title="Edit purchase"
                      >
                        <Pencil size={14} />
                      </button>
                      <button
                        type="button"
                        className="btn btn-sm btn-outline-danger rounded-2"
                        onClick={() => handleDeletePurchase(po.id)}
                        title="Delete purchase"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {editingPo && (
        <div
          className="modal fade show d-block"
          style={{ backgroundColor: "rgba(15, 23, 42, 0.65)", zIndex: 1055 }}
          onClick={() => setEditingPo(null)}
        >
          <div className="modal-dialog modal-dialog-centered" onClick={(e) => e.stopPropagation()}>
            <div className="modal-content rounded-4 border-0 shadow-lg">
              <div className="modal-header border-0 pb-0">
                <h5 className="modal-title fw-bold">Edit {editingPo.purchaseNumber}</h5>
                <button type="button" className="btn btn-light btn-sm rounded-circle" onClick={() => setEditingPo(null)}>
                  <X size={18} />
                </button>
              </div>
              <form onSubmit={handleUpdatePurchase}>
                <div className="modal-body d-flex flex-column gap-3">
                  <div>
                    <label className="form-label small fw-semibold">Supplier</label>
                    <select
                      className="form-select"
                      value={editForm.supplier_id}
                      onChange={(e) => setEditForm({ ...editForm, supplier_id: e.target.value })}
                    >
                      {suppliers.map((s) => (
                        <option key={s.id} value={String(s.id)}>{s.company_name || s.name}</option>
                      ))}
                    </select>
                  </div>
                  <div className="row g-2">
                    <div className="col-6">
                      <label className="form-label small fw-semibold">Qty</label>
                      <input
                        type="number"
                        min="1"
                        className="form-control"
                        required
                        value={editForm.qty}
                        onChange={(e) => setEditForm({ ...editForm, qty: e.target.value })}
                      />
                    </div>
                    <div className="col-6">
                      <label className="form-label small fw-semibold">Unit Cost ($)</label>
                      <input
                        type="number"
                        step="0.01"
                        min="0"
                        className="form-control"
                        required
                        value={editForm.unit_cost}
                        onChange={(e) => setEditForm({ ...editForm, unit_cost: e.target.value })}
                      />
                    </div>
                  </div>
                </div>
                <div className="modal-footer border-0">
                  <button type="button" className="btn btn-light rounded-3" onClick={() => setEditingPo(null)}>Cancel</button>
                  <button type="submit" className="btn btn-primary rounded-3 fw-semibold px-4" disabled={savingEdit}>
                    {savingEdit ? "Saving..." : "Update Purchase"}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
