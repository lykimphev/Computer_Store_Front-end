import React, { useState, useEffect } from "react";
import { Plus, Pencil, Trash2, Search, Upload, X } from "lucide-react";
import { AdminService, fileToCompressedDataUrl } from "../../services/adminService";
import { formatImageUrl } from "../../services/productService";

interface AdminProductsTabProps {
  products: any[];
  categories: any[];
  brands: any[];
  suppliers: any[];
  openCreateSignal?: number;
  onRefresh: () => Promise<void>;
  onNotify: (msg: string, type?: "success" | "danger") => void;
}

const SUB_CATEGORIES = [
  "laptop", "cpu", "gpu", "motherboard", "ram", "storage",
  "cooler", "powersupply", "case", "monitor", "keyboard",
  "mouse", "headphone", "gaming_chair", "external", "wifi", "usb",
];

const emptyForm = {
  name: "",
  sku: "",
  barcode: "",
  category_id: "",
  sub_category: "laptop",
  brand_id: "",
  supplier_id: "",
  series: "",
  price: "",
  stock: "10",
  warranty: "1 Year",
  image: "",
  description: "",
  is_featured: false,
  is_active: true,
  spec_cpu: "",
  spec_ram: "",
  spec_storage: "",
  spec_screen: "",
  spec_vga: "",
};

export const AdminProductsTab: React.FC<AdminProductsTabProps> = ({
  products,
  categories,
  brands,
  suppliers,
  openCreateSignal,
  onRefresh,
  onNotify,
}) => {
  const [search, setSearch] = useState("");
  const [filterCat, setFilterCat] = useState("all");
  const [showModal, setShowModal] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);

  const openCreateModal = () => {
    setEditingId(null);
    setForm({
      ...emptyForm,
      category_id: categories[0]?.id ? String(categories[0].id) : "",
      sku: `SKU-${Date.now().toString().slice(-6)}`,
    });
    setShowModal(true);
  };

  useEffect(() => {
    if (openCreateSignal && openCreateSignal > 0) {
      openCreateModal();
    }
  }, [openCreateSignal]);

  const openEditModal = (p: any) => {
    setEditingId(p.id);
    setForm({
      name: p.name || "",
      sku: p.sku || "",
      barcode: p.barcode || "",
      category_id: String(p.category_id || p.category?.id || ""),
      sub_category: p.sub_category || "laptop",
      brand_id: p.brand_id ? String(p.brand_id) : "",
      supplier_id: p.supplier_id ? String(p.supplier_id) : "",
      series: p.series || "",
      price: String(p.price ?? ""),
      stock: String(p.stock ?? 0),
      warranty: p.warranty || "1 Year",
      image: p.image || "",
      description: p.description || "",
      is_featured: Boolean(p.is_featured),
      is_active: p.is_active !== false,
      spec_cpu: p.specs?.cpu || "",
      spec_ram: p.specs?.ram || "",
      spec_storage: p.specs?.storage || "",
      spec_screen: p.specs?.screen || "",
      spec_vga: p.specs?.vga || p.specs?.gpu || "",
    });
    setShowModal(true);
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await fileToCompressedDataUrl(file);
      setForm((prev) => ({ ...prev, image: dataUrl }));
    } catch (err: any) {
      onNotify(err?.message || "Failed to read image file", "danger");
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const specs: Record<string, string> = {};
      if (form.spec_cpu.trim()) specs.cpu = form.spec_cpu.trim();
      if (form.spec_ram.trim()) specs.ram = form.spec_ram.trim();
      if (form.spec_storage.trim()) specs.storage = form.spec_storage.trim();
      if (form.spec_screen.trim()) specs.screen = form.spec_screen.trim();
      if (form.spec_vga.trim()) specs.vga = form.spec_vga.trim();

      const payload = {
        name: form.name.trim(),
        sku: form.sku.trim(),
        barcode: form.barcode.trim() || undefined,
        category_id: Number(form.category_id),
        sub_category: form.sub_category,
        brand_id: form.brand_id ? Number(form.brand_id) : null,
        supplier_id: form.supplier_id ? Number(form.supplier_id) : null,
        series: form.series.trim() || undefined,
        price: Number(form.price),
        stock: Number(form.stock || 0),
        warranty: form.warranty.trim() || "1 Year",
        image: form.image.trim() || "Image/Logo.png",
        description: form.description.trim() || undefined,
        is_featured: form.is_featured,
        is_active: form.is_active,
        specs,
      };

      if (editingId) {
        await AdminService.products.update(editingId, payload);
        onNotify("Product updated successfully!");
      } else {
        await AdminService.products.create(payload);
        onNotify("Product created successfully!");
      }
      setShowModal(false);
      await onRefresh();
    } catch (err: any) {
      onNotify(err?.response?.data?.message || err?.message || "Failed to save product", "danger");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (p: any) => {
    if (!window.confirm(`Delete "${p.name}"?`)) return;
    try {
      await AdminService.products.remove(p.id);
      onNotify("Product deleted.");
      await onRefresh();
    } catch (err: any) {
      onNotify(err?.response?.data?.message || "Failed to delete product", "danger");
    }
  };

  const filtered = products.filter((p) => {
    const q = search.toLowerCase();
    const matchesSearch =
      !q ||
      p.name?.toLowerCase().includes(q) ||
      p.sku?.toLowerCase().includes(q) ||
      p.sub_category?.toLowerCase().includes(q);
    const matchesCat = filterCat === "all" || String(p.category_id) === filterCat;
    return matchesSearch && matchesCat;
  });

  return (
    <div className="card border-0 shadow-sm rounded-4 p-4 bg-white">
      <div className="d-flex flex-wrap justify-content-between align-items-center gap-3 mb-4">
        <div>
          <h5 className="fw-bold text-dark mb-0">Products Catalog ({filtered.length})</h5>
          <small className="text-muted">Add, edit prices, upload images, and manage inventory</small>
        </div>
        <button
          type="button"
          onClick={openCreateModal}
          className="btn btn-primary rounded-3 fw-semibold d-flex align-items-center gap-2"
        >
          <Plus size={18} /> Add New Product
        </button>
      </div>

      {/* Filters */}
      <div className="row g-2 mb-3">
        <div className="col-md-7">
          <div className="input-group">
            <span className="input-group-text bg-light border-end-0">
              <Search size={16} className="text-muted" />
            </span>
            <input
              type="text"
              className="form-control border-start-0"
              placeholder="Search by product name, SKU, or sub-category..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
        </div>
        <div className="col-md-5">
          <select
            className="form-select"
            value={filterCat}
            onChange={(e) => setFilterCat(e.target.value)}
          >
            <option value="all">All Categories</option>
            {categories.map((c) => (
              <option key={c.id} value={String(c.id)}>
                {c.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Products Table */}
      <div className="table-responsive">
        <table className="table table-hover align-middle mb-0">
          <thead className="table-light">
            <tr>
              <th>Product</th>
              <th>SKU</th>
              <th>Category</th>
              <th>Price</th>
              <th>Stock</th>
              <th>Status</th>
              <th className="text-end">Actions</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((p) => (
              <tr key={p.id}>
                <td>
                  <div className="d-flex align-items-center gap-3">
                    <img
loading="lazy" decoding="async"                       src={formatImageUrl(p.image)}
                      alt={p.name}
                      className="rounded-3 border bg-light p-1"
                      style={{ width: "44px", height: "44px", objectFit: "contain" }}
                      onError={(e) => {
                        (e.currentTarget as HTMLImageElement).src = "/Image/Logo.png";
                      }}
                    />
                    <div>
                      <div className="fw-semibold text-dark">{p.name}</div>
                      <div className="text-muted small">
                        {p.brand?.name || "—"} {p.is_featured ? "• ⭐ Featured" : ""}
                      </div>
                    </div>
                  </div>
                </td>
                <td className="font-monospace small">{p.sku}</td>
                <td className="small">
                  {p.category?.name || "—"}
                  {p.sub_category && <div className="text-muted">{p.sub_category}</div>}
                </td>
                <td className="fw-bold text-primary">${Number(p.price || 0).toFixed(2)}</td>
                <td>
                  <span
                    className={`badge rounded-pill ${
                      Number(p.stock) <= 0
                        ? "bg-danger"
                        : Number(p.stock) <= 5
                          ? "bg-warning text-dark"
                          : "bg-success-subtle text-success"
                    }`}
                  >
                    {p.stock}
                  </span>
                </td>
                <td>
                  <span className={`badge rounded-pill ${p.is_active ? "bg-success-subtle text-success" : "bg-secondary-subtle text-secondary"}`}>
                    {p.is_active ? "Active" : "Hidden"}
                  </span>
                </td>
                <td className="text-end">
                  <div className="d-inline-flex gap-1">
                    <button
                      type="button"
                      className="btn btn-sm btn-outline-primary rounded-2"
                      onClick={() => openEditModal(p)}
                      title="Edit"
                    >
                      <Pencil size={15} />
                    </button>
                    <button
                      type="button"
                      className="btn btn-sm btn-outline-danger rounded-2"
                      onClick={() => handleDelete(p)}
                      title="Delete"
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Add / Edit Modal */}
      {showModal && (
        <div
          className="modal fade show d-block"
          style={{ backgroundColor: "rgba(15, 23, 42, 0.65)", zIndex: 1055 }}
          onClick={() => setShowModal(false)}
        >
          <div
            className="modal-dialog modal-lg modal-dialog-centered modal-dialog-scrollable"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="modal-content rounded-4 border-0 shadow-lg">
              <div className="modal-header border-0 pb-0">
                <h5 className="modal-title fw-bold">
                  {editingId ? "Edit Product" : "Add New Product"}
                </h5>
                <button type="button" className="btn btn-light btn-sm rounded-circle" onClick={() => setShowModal(false)}>
                  <X size={18} />
                </button>
              </div>

              <form onSubmit={handleSave}>
                <div className="modal-body d-flex flex-column gap-3">
                  <div className="row g-3">
                    <div className="col-md-8">
                      <label className="form-label small fw-semibold">Product Name *</label>
                      <input
                        type="text"
                        className="form-control"
                        required
                        value={form.name}
                        onChange={(e) => setForm({ ...form, name: e.target.value })}
                      />
                    </div>
                    <div className="col-md-4">
                      <label className="form-label small fw-semibold">SKU *</label>
                      <input
                        type="text"
                        className="form-control"
                        required
                        value={form.sku}
                        onChange={(e) => setForm({ ...form, sku: e.target.value })}
                      />
                    </div>

                    <div className="col-md-3">
                      <label className="form-label small fw-semibold">Category *</label>
                      <select
                        className="form-select"
                        required
                        value={form.category_id}
                        onChange={(e) => setForm({ ...form, category_id: e.target.value })}
                      >
                        <option value="">Select...</option>
                        {categories.map((c) => (
                          <option key={c.id} value={String(c.id)}>{c.name}</option>
                        ))}
                      </select>
                    </div>
                    <div className="col-md-3">
                      <label className="form-label small fw-semibold">Sub-Category</label>
                      <select
                        className="form-select"
                        value={form.sub_category}
                        onChange={(e) => setForm({ ...form, sub_category: e.target.value })}
                      >
                        {SUB_CATEGORIES.map((sc) => (
                          <option key={sc} value={sc}>{sc}</option>
                        ))}
                      </select>
                    </div>
                    <div className="col-md-3">
                      <label className="form-label small fw-semibold">Brand</label>
                      <select
                        className="form-select"
                        value={form.brand_id}
                        onChange={(e) => setForm({ ...form, brand_id: e.target.value })}
                      >
                        <option value="">None</option>
                        {brands.map((b) => (
                          <option key={b.id} value={String(b.id)}>{b.name}</option>
                        ))}
                      </select>
                    </div>
                    <div className="col-md-3">
                      <label className="form-label small fw-semibold">Supplier</label>
                      <select
                        className="form-select"
                        value={form.supplier_id}
                        onChange={(e) => setForm({ ...form, supplier_id: e.target.value })}
                      >
                        <option value="">None</option>
                        {suppliers.map((s) => (
                          <option key={s.id} value={String(s.id)}>{s.company_name || s.name}</option>
                        ))}
                      </select>
                    </div>

                    <div className="col-md-3">
                      <label className="form-label small fw-semibold">Price ($) *</label>
                      <input
                        type="number"
                        step="0.01"
                        min="0"
                        className="form-control"
                        required
                        value={form.price}
                        onChange={(e) => setForm({ ...form, price: e.target.value })}
                      />
                    </div>
                    <div className="col-md-3">
                      <label className="form-label small fw-semibold">Stock</label>
                      <input
                        type="number"
                        min="0"
                        className="form-control"
                        value={form.stock}
                        onChange={(e) => setForm({ ...form, stock: e.target.value })}
                      />
                    </div>
                    <div className="col-md-3">
                      <label className="form-label small fw-semibold">Warranty</label>
                      <input
                        type="text"
                        className="form-control"
                        value={form.warranty}
                        onChange={(e) => setForm({ ...form, warranty: e.target.value })}
                      />
                    </div>
                    <div className="col-md-3">
                      <label className="form-label small fw-semibold">Series</label>
                      <input
                        type="text"
                        className="form-control"
                        placeholder="e.g. ROG Strix"
                        value={form.series}
                        onChange={(e) => setForm({ ...form, series: e.target.value })}
                      />
                    </div>

                    {/* Image Input + Upload */}
                    <div className="col-12">
                      <label className="form-label small fw-semibold">Product Image (URL or Upload File)</label>
                      <div className="d-flex flex-wrap align-items-center gap-2">
                        <img
loading="lazy" decoding="async"                           src={formatImageUrl(form.image)}
                          alt="Preview"
                          className="rounded-3 border bg-light p-1"
                          style={{ width: "52px", height: "52px", objectFit: "contain" }}
                          onError={(e) => {
                            (e.currentTarget as HTMLImageElement).src = "/Image/Logo.png";
                          }}
                        />
                        <input
                          type="text"
                          className="form-control flex-grow-1"
                          placeholder="https://... or Image/Laptop/..."
                          value={form.image}
                          onChange={(e) => setForm({ ...form, image: e.target.value })}
                        />
                        <label className="btn btn-outline-primary rounded-3 d-flex align-items-center gap-1 mb-0">
                          <Upload size={16} /> Upload
                          <input type="file" accept="image/*" hidden onChange={handleImageUpload} />
                        </label>
                      </div>
                    </div>

                    {/* Hardware Specs */}
                    <div className="col-12">
                      <div className="p-3 bg-light rounded-3 border">
                        <div className="small fw-bold mb-2">Specifications (Optional)</div>
                        <div className="row g-2">
                          <div className="col-md-4">
                            <input
                              type="text"
                              className="form-control form-control-sm"
                              placeholder="CPU / Main Spec"
                              value={form.spec_cpu}
                              onChange={(e) => setForm({ ...form, spec_cpu: e.target.value })}
                            />
                          </div>
                          <div className="col-md-4">
                            <input
                              type="text"
                              className="form-control form-control-sm"
                              placeholder="RAM / Speed"
                              value={form.spec_ram}
                              onChange={(e) => setForm({ ...form, spec_ram: e.target.value })}
                            />
                          </div>
                          <div className="col-md-4">
                            <input
                              type="text"
                              className="form-control form-control-sm"
                              placeholder="Storage / Capacity"
                              value={form.spec_storage}
                              onChange={(e) => setForm({ ...form, spec_storage: e.target.value })}
                            />
                          </div>
                          <div className="col-md-6">
                            <input
                              type="text"
                              className="form-control form-control-sm"
                              placeholder="Screen / Socket / Standard"
                              value={form.spec_screen}
                              onChange={(e) => setForm({ ...form, spec_screen: e.target.value })}
                            />
                          </div>
                          <div className="col-md-6">
                            <input
                              type="text"
                              className="form-control form-control-sm"
                              placeholder="VGA / GPU"
                              value={form.spec_vga}
                              onChange={(e) => setForm({ ...form, spec_vga: e.target.value })}
                            />
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="col-12">
                      <textarea
                        className="form-control"
                        rows={2}
                        placeholder="Description (optional)"
                        value={form.description}
                        onChange={(e) => setForm({ ...form, description: e.target.value })}
                      />
                    </div>

                    <div className="col-12 d-flex gap-4">
                      <label className="form-check-label d-flex align-items-center gap-2">
                        <input
                          type="checkbox"
                          className="form-check-input"
                          checked={form.is_featured}
                          onChange={(e) => setForm({ ...form, is_featured: e.target.checked })}
                        />
                        Featured Product
                      </label>
                      <label className="form-check-label d-flex align-items-center gap-2">
                        <input
                          type="checkbox"
                          className="form-check-input"
                          checked={form.is_active}
                          onChange={(e) => setForm({ ...form, is_active: e.target.checked })}
                        />
                        Active (Visible in Store)
                      </label>
                    </div>
                  </div>
                </div>

                <div className="modal-footer border-0">
                  <button type="button" className="btn btn-light rounded-3" onClick={() => setShowModal(false)}>
                    Cancel
                  </button>
                  <button type="submit" className="btn btn-primary rounded-3 fw-semibold px-4" disabled={saving}>
                    {saving ? "Saving..." : editingId ? "Update Product" : "Create Product"}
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
