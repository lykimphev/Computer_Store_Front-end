import React, { useState, useEffect, useCallback } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  LayoutDashboard,
  Package,
  PackagePlus,
  ShoppingCart,
  CreditCard,
  Wallet,
  FileText,
  Layers,
  Tag,
  Truck,
  IdCard,
  Star,
  Users,
  Shield,
  ExternalLink,
  LogOut,
  ShieldAlert,
  Menu,
} from "lucide-react";
import { AuthService } from "../services/authService";
import { AdminService } from "../services/adminService";
import { AdminDashboardTab } from "./admin/AdminDashboardTab";
import { AdminProductsTab } from "./admin/AdminProductsTab";
import { AdminOrdersTab } from "./admin/AdminOrdersTab";
import { AdminCrudSection } from "./admin/AdminCrudSection";
import { AdminStockReviewsTab } from "./admin/AdminStockReviewsTab";
import { AdminUsersTab } from "./admin/AdminUsersTab";

type AdminTabId =
  | "dashboard"
  | "products"
  | "purchases"
  | "orders"
  | "payments"
  | "payment_methods"
  | "invoices"
  | "categories"
  | "brands"
  | "suppliers"
  | "employees"
  | "reviews"
  | "users"
  | "roles";

const MENU_ITEMS: Array<{ id: AdminTabId; label: string; icon: React.ReactNode }> = [
  { id: "dashboard", label: "Dashboard", icon: <LayoutDashboard size={18} /> },
  { id: "products", label: "Products", icon: <Package size={18} /> },
  { id: "purchases", label: "Stock-In", icon: <PackagePlus size={18} /> },
  { id: "orders", label: "Orders", icon: <ShoppingCart size={18} /> },
  { id: "payments", label: "Payments", icon: <CreditCard size={18} /> },
  { id: "payment_methods", label: "Payment Methods", icon: <Wallet size={18} /> },
  { id: "invoices", label: "Invoices", icon: <FileText size={18} /> },
  { id: "categories", label: "Categories", icon: <Layers size={18} /> },
  { id: "brands", label: "Brands", icon: <Tag size={18} /> },
  { id: "suppliers", label: "Suppliers", icon: <Truck size={18} /> },
  { id: "employees", label: "Employees", icon: <IdCard size={18} /> },
  { id: "reviews", label: "Reviews", icon: <Star size={18} /> },
  { id: "users", label: "Users", icon: <Users size={18} /> },
  { id: "roles", label: "Roles", icon: <Shield size={18} /> },
];

export const AdminPage: React.FC = () => {
  const navigate = useNavigate();
  const currentUser = AuthService.getCurrentUser();
  const isAdmin =
    Boolean(currentUser) &&
    (Number(currentUser?.role_id) === 1 || currentUser?.role?.name?.toLowerCase() === "admin");

  const [activeTab, setActiveTab] = useState<AdminTabId>("dashboard");
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [quickCreateSignal, setQuickCreateSignal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<{ msg: string; type: "success" | "danger" } | null>(null);

  const [data, setData] = useState({
    products: [] as any[],
    orders: [] as any[],
    categories: [] as any[],
    brands: [] as any[],
    suppliers: [] as any[],
    employees: [] as any[],
    payments: [] as any[],
    paymentMethods: [] as any[],
    invoices: [] as any[],
    purchases: [] as any[],
    reviews: [] as any[],
    users: [] as any[],
    roles: [] as any[],
  });

  const notify = useCallback((msg: string, type: "success" | "danger" = "success") => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3500);
  }, []);

  const loadAll = useCallback(async () => {
    if (!isAdmin) return;
    setLoading(true);
    try {
      const results = await Promise.allSettled([
        AdminService.products.list(),
        AdminService.orders.list(),
        AdminService.categories.list(),
        AdminService.brands.list(),
        AdminService.suppliers.list(),
        AdminService.employees.list(),
        AdminService.payments.list(),
        AdminService.paymentMethods.list(),
        AdminService.invoices.list(),
        AdminService.purchases.list(),
        AdminService.reviews.list(),
        AdminService.users.list(),
        AdminService.roles.list(),
      ]);

      const pick = (idx: number) => {
        const res = results[idx];
        return res.status === "fulfilled" && Array.isArray(res.value) ? res.value : [];
      };

      setData({
        products: pick(0),
        orders: pick(1),
        categories: pick(2),
        brands: pick(3),
        suppliers: pick(4),
        employees: pick(5),
        payments: pick(6),
        paymentMethods: pick(7),
        invoices: pick(8),
        purchases: pick(9),
        reviews: pick(10),
        users: pick(11),
        roles: pick(12),
      });
    } finally {
      setLoading(false);
    }
  }, [isAdmin]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  if (!isAdmin) {
    return (
      <div className="min-vh-100 bg-light d-flex align-items-center justify-content-center p-4">
        <div className="card border-0 shadow-sm rounded-4 p-4 p-md-5 text-center" style={{ maxWidth: "460px" }}>
          <div className="bg-danger-subtle text-danger rounded-circle p-3 d-inline-flex mx-auto mb-3">
            <ShieldAlert size={36} />
          </div>
          <h4 className="fw-bold text-dark">Admin Access Required</h4>
          <p className="text-muted small mb-4">
            Please log in with your administrator account (<code>admin@gmail.com</code>) to access the KP Store Admin Panel.
          </p>
          <div className="d-flex gap-2 justify-content-center">
            <Link to="/login" className="btn btn-primary rounded-3 px-4 fw-semibold">
              Go to Login
            </Link>
            <Link to="/" className="btn btn-outline-secondary rounded-3 px-4">
              Back to Store
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const renderActivePanel = () => {
    switch (activeTab) {
      case "dashboard":
        return (
          <AdminDashboardTab
            products={data.products}
            orders={data.orders}
            users={data.users}
            onNavigateTab={(t) => setActiveTab(t as AdminTabId)}
            onQuickAddProduct={() => {
              setActiveTab("products");
              setQuickCreateSignal((n) => n + 1);
            }}
          />
        );
      case "products":
        return (
          <AdminProductsTab
            products={data.products}
            categories={data.categories}
            brands={data.brands}
            suppliers={data.suppliers}
            openCreateSignal={quickCreateSignal}
            onRefresh={loadAll}
            onNotify={notify}
          />
        );
      case "orders":
      case "payments":
      case "invoices":
        return (
          <AdminOrdersTab
            mode={activeTab}
            orders={data.orders}
            employees={data.employees}
            payments={data.payments}
            invoices={data.invoices}
            onRefresh={loadAll}
            onNotify={notify}
          />
        );
      case "purchases":
      case "reviews":
        return (
          <AdminStockReviewsTab
            mode={activeTab}
            purchases={data.purchases}
            suppliers={data.suppliers}
            products={data.products}
            reviews={data.reviews}
            onRefresh={loadAll}
            onNotify={notify}
          />
        );
      case "users":
        return <AdminUsersTab users={data.users} roles={data.roles} onRefresh={loadAll} onNotify={notify} />;
      case "categories":
        return (
          <AdminCrudSection
            title="Categories"
            items={data.categories}
            columns={[
              { key: "id", label: "ID" },
              { key: "name", label: "Name" },
              { key: "slug", label: "Slug" },
              { key: "icon", label: "Icon" },
              {
                key: "isActive",
                label: "Active",
                render: (r) => (
                  <span className={`badge rounded-pill ${r.isActive ? "bg-success-subtle text-success" : "bg-secondary-subtle text-secondary"}`}>
                    {r.isActive ? "Active" : "Hidden"}
                  </span>
                ),
              },
            ]}
            fields={[
              { key: "name", label: "Category Name", required: true },
              { key: "slug", label: "Slug", required: true, placeholder: "e.g. laptops" },
              { key: "icon", label: "Icon", placeholder: "e.g. laptop" },
              { key: "description", label: "Description" },
              { key: "is_active", label: "Active", type: "checkbox", defaultValue: true },
            ]}
            onCreate={AdminService.categories.create}
            onUpdate={AdminService.categories.update}
            onDelete={AdminService.categories.remove}
            onRefresh={loadAll}
            onNotify={notify}
          />
        );
      case "brands":
        return (
          <AdminCrudSection
            title="Brands"
            items={data.brands}
            columns={[
              { key: "id", label: "ID" },
              { key: "name", label: "Brand Name" },
              { key: "slug", label: "Slug" },
              {
                key: "isActive",
                label: "Status",
                render: (r) => (
                  <span className={`badge rounded-pill ${r.isActive ? "bg-success-subtle text-success" : "bg-secondary-subtle text-secondary"}`}>
                    {r.isActive ? "Active" : "Hidden"}
                  </span>
                ),
              },
            ]}
            fields={[
              { key: "name", label: "Brand Name", required: true },
              { key: "slug", label: "Slug", required: true, placeholder: "e.g. asus_rog" },
              { key: "description", label: "Description" },
              { key: "is_active", label: "Active", type: "checkbox", defaultValue: true },
            ]}
            onCreate={AdminService.brands.create}
            onUpdate={AdminService.brands.update}
            onDelete={AdminService.brands.remove}
            onRefresh={loadAll}
            onNotify={notify}
          />
        );
      case "suppliers":
        return (
          <AdminCrudSection
            title="Suppliers"
            items={data.suppliers}
            columns={[
              { key: "company_name", label: "Company" },
              { key: "contact_person", label: "Contact" },
              { key: "phone", label: "Phone" },
              { key: "email", label: "Email" },
            ]}
            fields={[
              { key: "company_name", label: "Company Name", required: true },
              { key: "contact_person", label: "Contact Person" },
              { key: "phone", label: "Phone" },
              { key: "email", label: "Email", type: "email" },
              { key: "address", label: "Address" },
              { key: "is_active", label: "Active", type: "checkbox", defaultValue: true },
            ]}
            onCreate={AdminService.suppliers.create}
            onUpdate={AdminService.suppliers.update}
            onDelete={AdminService.suppliers.remove}
            onRefresh={loadAll}
            onNotify={notify}
          />
        );
      case "employees":
        return (
          <AdminCrudSection
            title="Employees"
            subtitle="Manage delivery staff & team members"
            items={data.employees}
            columns={[
              { key: "employee_code", label: "Code" },
              { key: "name", label: "Name" },
              { key: "phone", label: "Phone" },
              { key: "position", label: "Position" },
              { key: "status", label: "Status" },
            ]}
            fields={[
              { key: "name", label: "Full Name", required: true },
              { key: "khmer_name", label: "Khmer Name" },
              { key: "phone", label: "Phone", required: true },
              { key: "email", label: "Email", type: "email" },
              { key: "position", label: "Position", defaultValue: "Delivery" },
              { key: "base_salary", label: "Base Salary ($)", type: "number", defaultValue: "250" },
              {
                key: "status",
                label: "Status",
                type: "select",
                defaultValue: "active",
                options: [
                  { value: "active", label: "active" },
                  { value: "inactive", label: "inactive" },
                ],
              },
            ]}
            onCreate={AdminService.employees.create}
            onUpdate={AdminService.employees.update}
            onDelete={AdminService.employees.remove}
            onRefresh={loadAll}
            onNotify={notify}
          />
        );
      case "payment_methods":
        return (
          <AdminCrudSection
            title="Payment Methods"
            items={data.paymentMethods}
            columns={[
              { key: "name", label: "Name" },
              { key: "code", label: "Code" },
              { key: "description", label: "Description" },
              {
                key: "isActive",
                label: "Active",
                render: (r) => (
                  <span className={`badge rounded-pill ${r.isActive ? "bg-success-subtle text-success" : "bg-secondary-subtle text-secondary"}`}>
                    {r.isActive ? "Active" : "Disabled"}
                  </span>
                ),
              },
            ]}
            fields={[
              { key: "name", label: "Method Name", required: true },
              { key: "code", label: "Code (khqr, card, cash)", required: true },
              { key: "description", label: "Description" },
              { key: "is_active", label: "Active", type: "checkbox", defaultValue: true },
            ]}
            onCreate={AdminService.paymentMethods.create}
            onUpdate={AdminService.paymentMethods.update}
            onDelete={AdminService.paymentMethods.remove}
            onRefresh={loadAll}
            onNotify={notify}
          />
        );
      case "roles":
        return (
          <AdminCrudSection
            title="Roles"
            items={data.roles}
            columns={[
              { key: "id", label: "ID" },
              { key: "name", label: "Role Name" },
              { key: "slug", label: "Slug" },
              { key: "description", label: "Description" },
            ]}
            fields={[
              { key: "name", label: "Role Name", required: true },
              { key: "slug", label: "Slug" },
              { key: "description", label: "Description" },
            ]}
            onCreate={AdminService.roles.create}
            onUpdate={AdminService.roles.update}
            onDelete={AdminService.roles.remove}
            onRefresh={loadAll}
            onNotify={notify}
          />
        );
    }
  };

  return (
    <div className="d-flex min-vh-100" style={{ backgroundColor: "#f1f5f9" }}>
      {/* Dark Slate Sidebar matching Laravel Admin aesthetic */}
      <aside
        className={`text-white flex-shrink-0 d-flex flex-column p-3 ${sidebarOpen ? "d-flex" : "d-none d-lg-flex"}`}
        style={{
          width: "260px",
          background: "linear-gradient(180deg, #0f172a 0%, #1e293b 100%)",
          position: sidebarOpen ? "fixed" : "sticky",
          top: 0,
          left: 0,
          height: "100vh",
          zIndex: 1050,
          overflowY: "auto",
        }}
      >
        <div className="d-flex align-items-center gap-2 px-2 py-3 mb-2 border-bottom border-secondary border-opacity-25">
          <img loading="lazy" decoding="async" src="/Image/Logo.png" alt="Logo" className="rounded bg-white p-1" style={{ width: "32px", height: "32px", objectFit: "contain" }} />
          <span className="fw-bold fs-5 text-info">KP Store Admin</span>
        </div>

        <div className="d-flex flex-column gap-1 flex-grow-1">
          {MENU_ITEMS.map((item) => {
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setActiveTab(item.id);
                  setSidebarOpen(false);
                }}
                className={`btn text-start d-flex align-items-center gap-2 px-3 py-2 rounded-3 border-0 fw-semibold ${
                  active ? "btn-primary text-white shadow-sm" : "text-secondary bg-transparent"
                }`}
                style={active ? { background: "linear-gradient(135deg, #2563eb 0%, #1d4ed8 100%)" } : { color: "#cbd5e1" }}
              >
                {item.icon}
                <span className="small">{item.label}</span>
              </button>
            );
          })}
        </div>

        <div className="pt-3 mt-3 border-top border-secondary border-opacity-25 d-flex flex-column gap-1">
          <Link to="/" className="btn btn-sm btn-outline-info rounded-3 d-flex align-items-center justify-content-center gap-2">
            <ExternalLink size={15} /> Open Storefront
          </Link>
          <button
            type="button"
            onClick={() => {
              AuthService.logout();
              navigate("/login");
            }}
            className="btn btn-sm btn-outline-light rounded-3 d-flex align-items-center justify-content-center gap-2 mt-1"
          >
            <LogOut size={15} /> Logout
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-grow-1 d-flex flex-column" style={{ minWidth: 0 }}>
        {/* Top Navbar */}
        <header className="bg-white border-bottom px-4 py-3 d-flex align-items-center justify-content-between sticky-top shadow-sm">
          <div className="d-flex align-items-center gap-3">
            <button
              type="button"
              className="btn btn-light btn-sm d-lg-none"
              onClick={() => setSidebarOpen((s) => !s)}
            >
              <Menu size={20} />
            </button>
            <h5 className="fw-bold m-0 text-dark">
              {MENU_ITEMS.find((m) => m.id === activeTab)?.label || "Dashboard"}
            </h5>
          </div>
          <div className="d-flex align-items-center gap-2">
            <button type="button" onClick={loadAll} className="btn btn-sm btn-light rounded-pill px-3 fw-semibold">
              {loading ? "Loading..." : "Refresh"}
            </button>
            <span className="badge bg-primary-subtle text-primary px-3 py-2 rounded-pill fw-semibold">
              {currentUser?.fullName || "Admin"}
            </span>
          </div>
        </header>

        <main className="p-3 p-md-4">
          {toast && (
            <div className={`alert alert-${toast.type} rounded-4 shadow-sm mb-3 fw-semibold`}>
              {toast.msg}
            </div>
          )}
          {renderActivePanel()}
        </main>
      </div>
    </div>
  );
};

export default AdminPage;
