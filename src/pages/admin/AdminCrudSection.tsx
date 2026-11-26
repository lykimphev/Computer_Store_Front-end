import React, { useState } from "react";
import { Plus, Pencil, Trash2, X } from "lucide-react";

export interface CrudField {
  key: string;
  label: string;
  type?: "text" | "email" | "number" | "select" | "checkbox" | "date";
  required?: boolean;
  placeholder?: string;
  options?: Array<{ value: string; label: string }>;
  defaultValue?: any;
}

export interface CrudColumn {
  key: string;
  label: string;
  render?: (row: any) => React.ReactNode;
}

interface AdminCrudSectionProps {
  title: string;
  subtitle?: string;
  items: any[];
  columns: CrudColumn[];
  fields: CrudField[];
  onCreate: (payload: Record<string, any>) => Promise<any>;
  onUpdate: (id: number | string, payload: Record<string, any>) => Promise<any>;
  onDelete: (id: number | string) => Promise<any>;
  onRefresh: () => Promise<void>;
  onNotify: (msg: string, type?: "success" | "danger") => void;
}

/**
 * Reusable field-driven CRUD panel shared across Categories, Brands, Suppliers,
 * Employees, Roles, and Payment Methods to avoid duplicated modal/table code.
 */
export const AdminCrudSection: React.FC<AdminCrudSectionProps> = ({
  title,
  subtitle,
  items,
  columns,
  fields,
  onCreate,
  onUpdate,
  onDelete,
  onRefresh,
  onNotify,
}) => {
  const [showModal, setShowModal] = useState(false);
  const [editingId, setEditingId] = useState<number | string | null>(null);
  const [form, setForm] = useState<Record<string, any>>({});
  const [saving, setSaving] = useState(false);

  const openCreate = () => {
    const initial: Record<string, any> = {};
    for (const f of fields) {
      initial[f.key] = f.defaultValue ?? (f.type === "checkbox" ? true : "");
    }
    setEditingId(null);
    setForm(initial);
    setShowModal(true);
  };

  const openEdit = (row: any) => {
    const initial: Record<string, any> = {};
    for (const f of fields) {
      let val = row[f.key];
      if (f.type === "date" && typeof val === "string" && val.includes("T")) {
        val = val.split("T")[0];
      }
      initial[f.key] = val ?? (f.type === "checkbox" ? false : "");
    }
    setEditingId(row.id);
    setForm(initial);
    setShowModal(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload: Record<string, any> = {};
      for (const f of fields) {
        if (f.type === "number") {
          payload[f.key] = form[f.key] !== "" ? Number(form[f.key]) : undefined;
        } else if (f.type === "checkbox") {
          payload[f.key] = Boolean(form[f.key]);
        } else {
          payload[f.key] = form[f.key] === "" ? undefined : form[f.key];
        }
      }

      if (editingId !== null) {
        await onUpdate(editingId, payload);
        onNotify(`${title} updated successfully!`);
      } else {
        await onCreate(payload);
        onNotify(`${title} created successfully!`);
      }
      setShowModal(false);
      await onRefresh();
    } catch (err: any) {
      onNotify(err?.response?.data?.message || err?.message || `Failed to save ${title}`, "danger");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (row: any) => {
    if (!window.confirm(`Delete item #${row.id}?`)) return;
    try {
      await onDelete(row.id);
      onNotify("Deleted successfully.");
      await onRefresh();
    } catch (err: any) {
      onNotify(err?.response?.data?.message || "Failed to delete", "danger");
    }
  };

  return (
    <div className="card border-0 shadow-sm rounded-4 p-4 bg-white">
      <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
        <div>
          <h5 className="fw-bold text-dark mb-0">{title} ({items.length})</h5>
          {subtitle && <small className="text-muted">{subtitle}</small>}
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="btn btn-primary btn-sm rounded-3 fw-semibold d-flex align-items-center gap-1 px-3 py-2"
        >
          <Plus size={16} /> Add {title.replace(/s$/, "")}
        </button>
      </div>

      <div className="table-responsive">
        <table className="table table-hover align-middle mb-0">
          <thead className="table-light">
            <tr>
              {columns.map((col) => (
                <th key={col.key}>{col.label}</th>
              ))}
              <th className="text-end">Actions</th>
            </tr>
          </thead>
          <tbody>
            {items.length === 0 ? (
              <tr>
                <td colSpan={columns.length + 1} className="text-center text-muted py-4">
                  No records found.
                </td>
              </tr>
            ) : (
              items.map((row) => (
                <tr key={row.id}>
                  {columns.map((col) => (
                    <td key={col.key}>{col.render ? col.render(row) : row[col.key] ?? "—"}</td>
                  ))}
                  <td className="text-end">
                    <div className="d-inline-flex gap-1">
                      <button
                        type="button"
                        className="btn btn-sm btn-outline-primary rounded-2"
                        onClick={() => openEdit(row)}
                      >
                        <Pencil size={14} />
                      </button>
                      <button
                        type="button"
                        className="btn btn-sm btn-outline-danger rounded-2"
                        onClick={() => handleDelete(row)}
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {showModal && (
        <div
          className="modal fade show d-block"
          style={{ backgroundColor: "rgba(15, 23, 42, 0.65)", zIndex: 1055 }}
          onClick={() => setShowModal(false)}
        >
          <div className="modal-dialog modal-dialog-centered" onClick={(e) => e.stopPropagation()}>
            <div className="modal-content rounded-4 border-0 shadow-lg">
              <div className="modal-header border-0 pb-0">
                <h5 className="modal-title fw-bold">
                  {editingId !== null ? `Edit ${title}` : `Add ${title}`}
                </h5>
                <button type="button" className="btn btn-light btn-sm rounded-circle" onClick={() => setShowModal(false)}>
                  <X size={18} />
                </button>
              </div>
              <form onSubmit={handleSubmit}>
                <div className="modal-body d-flex flex-column gap-3">
                  {fields.map((f) => (
                    <div key={f.key}>
                      {f.type === "checkbox" ? (
                        <label className="form-check-label d-flex align-items-center gap-2">
                          <input
                            type="checkbox"
                            className="form-check-input"
                            checked={Boolean(form[f.key])}
                            onChange={(e) => setForm({ ...form, [f.key]: e.target.checked })}
                          />
                          {f.label}
                        </label>
                      ) : f.type === "select" ? (
                        <>
                          <label className="form-label small fw-semibold">{f.label}</label>
                          <select
                            className="form-select"
                            required={f.required}
                            value={String(form[f.key] ?? "")}
                            onChange={(e) => setForm({ ...form, [f.key]: e.target.value })}
                          >
                            {f.options?.map((opt) => (
                              <option key={opt.value} value={opt.value}>{opt.label}</option>
                            ))}
                          </select>
                        </>
                      ) : (
                        <>
                          <label className="form-label small fw-semibold">
                            {f.label} {f.required ? "*" : ""}
                          </label>
                          <input
                            type={f.type || "text"}
                            className="form-control"
                            required={f.required}
                            placeholder={f.placeholder}
                            value={form[f.key] ?? ""}
                            onChange={(e) => setForm({ ...form, [f.key]: e.target.value })}
                          />
                        </>
                      )}
                    </div>
                  ))}
                </div>
                <div className="modal-footer border-0">
                  <button type="button" className="btn btn-light rounded-3" onClick={() => setShowModal(false)}>
                    Cancel
                  </button>
                  <button type="submit" className="btn btn-primary rounded-3 fw-semibold px-4" disabled={saving}>
                    {saving ? "Saving..." : "Save"}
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
