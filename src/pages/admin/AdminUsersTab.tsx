import React, { useState } from "react";
import { Plus, Pencil, Trash2, Power, X } from "lucide-react";
import { AdminService } from "../../services/adminService";

interface AdminUsersTabProps {
  users: any[];
  roles: any[];
  onRefresh: () => Promise<void>;
  onNotify: (msg: string, type?: "success" | "danger") => void;
}

export const AdminUsersTab: React.FC<AdminUsersTabProps> = ({ users, roles, onRefresh, onNotify }) => {
  const [showModal, setShowModal] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [form, setForm] = useState({
    name: "",
    email: "",
    password: "",
    phone: "",
    address: "",
    role_id: "3",
    status: true,
  });
  const [saving, setSaving] = useState(false);

  const openCreate = () => {
    setEditingId(null);
    setForm({ name: "", email: "", password: "", phone: "", address: "", role_id: "3", status: true });
    setShowModal(true);
  };

  const openEdit = (u: any) => {
    setEditingId(u.id);
    setForm({
      name: u.name || "",
      email: u.email || "",
      password: "",
      phone: u.phone || "",
      address: u.address || "",
      role_id: String(u.role_id || u.role?.id || 3),
      status: u.status !== false,
    });
    setShowModal(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload: Record<string, any> = {
        name: form.name.trim(),
        email: form.email.trim(),
        phone: form.phone.trim() || undefined,
        address: form.address.trim() || undefined,
        role_id: Number(form.role_id),
        status: form.status,
      };
      if (form.password.trim()) {
        payload.password = form.password.trim();
      }
      if (editingId) {
        await AdminService.users.update(editingId, payload);
        onNotify("User updated successfully!");
      } else {
        await AdminService.users.create(payload);
        onNotify("User created successfully!");
      }
      setShowModal(false);
      await onRefresh();
    } catch (err: any) {
      onNotify(err?.response?.data?.message || "Failed to save user", "danger");
    } finally {
      setSaving(false);
    }
  };

  const handleToggle = async (u: any) => {
    try {
      await AdminService.users.toggleStatus(u.id);
      onNotify(`User "${u.name}" status updated.`);
      await onRefresh();
    } catch (err: any) {
      onNotify(err?.response?.data?.message || "Cannot toggle status", "danger");
    }
  };

  const handleDelete = async (u: any) => {
    if (!window.confirm(`Delete user "${u.email}"?`)) return;
    try {
      await AdminService.users.remove(u.id);
      onNotify("User deleted.");
      await onRefresh();
    } catch (err: any) {
      onNotify(err?.response?.data?.message || "Failed to delete user", "danger");
    }
  };

  return (
    <div className="card border-0 shadow-sm rounded-4 p-4 bg-white">
      <div className="d-flex justify-content-between align-items-center mb-3">
        <div>
          <h5 className="fw-bold text-dark mb-0">Users Management ({users.length})</h5>
          <small className="text-muted">Manage customer, staff, and admin accounts</small>
        </div>
        <button type="button" onClick={openCreate} className="btn btn-primary btn-sm rounded-3 fw-semibold d-flex align-items-center gap-1 px-3 py-2">
          <Plus size={16} /> Add User
        </button>
      </div>

      <div className="table-responsive">
        <table className="table table-hover align-middle mb-0">
          <thead className="table-light">
            <tr>
              <th>Name</th>
              <th>Email</th>
              <th>Phone</th>
              <th>Role</th>
              <th>Status</th>
              <th className="text-end">Actions</th>
            </tr>
          </thead>
          <tbody>
            {users.map((u) => (
              <tr key={u.id}>
                <td className="fw-semibold">{u.name}</td>
                <td className="small">{u.email}</td>
                <td className="small text-muted">{u.phone || "—"}</td>
                <td>
                  <span className="badge bg-primary-subtle text-primary rounded-pill">
                    {u.role?.name || `Role #${u.role_id}`}
                  </span>
                </td>
                <td>
                  <span className={`badge rounded-pill ${u.status ? "bg-success-subtle text-success" : "bg-danger-subtle text-danger"}`}>
                    {u.status ? "Active" : "Disabled"}
                  </span>
                </td>
                <td className="text-end">
                  <div className="d-inline-flex gap-1">
                    <button
                      type="button"
                      className="btn btn-sm btn-outline-warning rounded-2"
                      onClick={() => handleToggle(u)}
                      title="Toggle Active/Disabled"
                    >
                      <Power size={14} />
                    </button>
                    <button type="button" className="btn btn-sm btn-outline-primary rounded-2" onClick={() => openEdit(u)}>
                      <Pencil size={14} />
                    </button>
                    <button type="button" className="btn btn-sm btn-outline-danger rounded-2" onClick={() => handleDelete(u)}>
                      <Trash2 size={14} />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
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
                <h5 className="modal-title fw-bold">{editingId ? "Edit User" : "Add User"}</h5>
                <button type="button" className="btn btn-light btn-sm rounded-circle" onClick={() => setShowModal(false)}>
                  <X size={18} />
                </button>
              </div>
              <form onSubmit={handleSave}>
                <div className="modal-body d-flex flex-column gap-3">
                  <div>
                    <label className="form-label small fw-semibold">Full Name *</label>
                    <input type="text" className="form-control" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
                  </div>
                  <div>
                    <label className="form-label small fw-semibold">Email *</label>
                    <input type="email" className="form-control" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
                  </div>
                  <div>
                    <label className="form-label small fw-semibold">
                      Password {editingId ? "(leave blank to keep current)" : "*"}
                    </label>
                    <input
                      type="password"
                      className="form-control"
                      required={!editingId}
                      value={form.password}
                      onChange={(e) => setForm({ ...form, password: e.target.value })}
                    />
                  </div>
                  <div className="row g-2">
                    <div className="col-6">
                      <label className="form-label small fw-semibold">Role</label>
                      <select className="form-select" value={form.role_id} onChange={(e) => setForm({ ...form, role_id: e.target.value })}>
                        {roles.map((r) => (
                          <option key={r.id} value={String(r.id)}>{r.name}</option>
                        ))}
                      </select>
                    </div>
                    <div className="col-6">
                      <label className="form-label small fw-semibold">Phone</label>
                      <input type="text" className="form-control" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
                    </div>
                  </div>
                  <div>
                    <label className="form-label small fw-semibold">Address</label>
                    <input type="text" className="form-control" value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} />
                  </div>
                </div>
                <div className="modal-footer border-0">
                  <button type="button" className="btn btn-light rounded-3" onClick={() => setShowModal(false)}>Cancel</button>
                  <button type="submit" className="btn btn-primary rounded-3 fw-semibold px-4" disabled={saving}>
                    {saving ? "Saving..." : "Save User"}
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
