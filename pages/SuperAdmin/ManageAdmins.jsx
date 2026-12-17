import { useEffect, useMemo, useState } from "react";
import { Plus, X, ShieldCheck } from "lucide-react";
import {
  superAdminApi,
  getId,
  formatDate,
  errorMessage,
} from "../../src/services/superAdminApi";
import "./SuperAdmin.css";

const EMPTY_FORM = { name: "", email: "", phone: "", password: "" };

const isActive = (admin) =>
  admin.isActive !== undefined
    ? Boolean(admin.isActive)
    : String(admin.status || "active").toLowerCase() === "active";

export default function ManageAdmins() {
  const [admins, setAdmins] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");

  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState("");
  const [success, setSuccess] = useState("");

  const [busyId, setBusyId] = useState("");

  const loadAdmins = async () => {
    try {
      setLoading(true);
      setLoadError("");
      setAdmins(await superAdminApi.getAdmins());
    } catch (err) {
      console.error(err);
      setLoadError(errorMessage(err, "Admins could not be loaded"));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAdmins();
  }, []);

  const visibleAdmins = useMemo(() => {
    const q = search.trim().toLowerCase();
    return admins.filter((admin) => {
      const matchesText =
        !q ||
        [admin.name, admin.email, admin.phone, getId(admin, "adminId")]
          .filter(Boolean)
          .join(" ")
          .toLowerCase()
          .includes(q);
      const matchesStatus =
        !statusFilter ||
        (statusFilter === "active" ? isActive(admin) : !isActive(admin));
      return matchesText && matchesStatus;
    });
  }, [admins, search, statusFilter]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const validate = () => {
    if (!form.name.trim()) return "Full name is required.";
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim()))
      return "Please enter a valid email address.";
    if (form.phone.trim() && !/^[0-9+\-\s()]{7,20}$/.test(form.phone.trim()))
      return "Phone must be 7 to 20 characters (digits, +, -, spaces, brackets).";
    if (form.password.length < 8) return "Password must be at least 8 characters.";
    return "";
  };

  const handleCreate = async (e) => {
    e.preventDefault();
    setFormError("");
    setSuccess("");

    const problem = validate();
    if (problem) {
      setFormError(problem);
      return;
    }

    const payload = {
      name: form.name.trim(),
      email: form.email.trim(),
      password: form.password,
    };
    if (form.phone.trim()) payload.phone = form.phone.trim();

    try {
      setSaving(true);
      await superAdminApi.createAdmin(payload);
      setSuccess(`Admin account created for ${payload.email}.`);
      setForm(EMPTY_FORM);
      setShowForm(false);
      loadAdmins();
    } catch (err) {
      console.error(err);
      const data = err?.response?.data;
      setFormError(
        Array.isArray(data?.errors)
          ? data.errors.map((x) => x.message || x).join(" | ")
          : errorMessage(err, "The admin could not be created")
      );
    } finally {
      setSaving(false);
    }
  };

  const toggleStatus = async (admin) => {
    const id = getId(admin, "adminId");
    const active = isActive(admin);
    const action = active ? "deactivate" : "activate";

    if (!window.confirm(`Do you want to ${action} ${admin.name || admin.email}?`)) return;

    try {
      setBusyId(id);
      setSuccess("");
      await superAdminApi.setAdminStatus(id, !active);
      setAdmins((prev) =>
        prev.map((a) =>
          getId(a, "adminId") === id
            ? { ...a, isActive: !active, status: !active ? "active" : "inactive" }
            : a
        )
      );
      setSuccess(`${admin.name || admin.email} is now ${active ? "inactive" : "active"}.`);
    } catch (err) {
      console.error(err);
      setLoadError(errorMessage(err, `The admin could not be ${action}d`));
    } finally {
      setBusyId("");
    }
  };

  return (
    <div className="sa-page">
      <div className="sa-header">
        <div>
          <h2 className="sa-title">Manage Admins</h2>
          <p className="sa-subtitle">
            {loading
              ? "Loading admins..."
              : `${admins.length} admin account${admins.length === 1 ? "" : "s"}`}
          </p>
        </div>

        <div className="sa-header-actions">
          <button
            type="button"
            className={`sa-btn ${showForm ? "sa-btn-outline" : ""}`}
            onClick={() => {
              setShowForm((v) => !v);
              setFormError("");
            }}
          >
            {showForm ? <X size={16} /> : <Plus size={16} />}
            {showForm ? "Close" : "Add Admin"}
          </button>
        </div>
      </div>

      {success && <div className="sa-alert sa-alert-success">{success}</div>}

      {/* ADD ADMIN FORM */}
      {showForm && (
        <div className="sa-card sa-card-pad sa-collapse">
          <p className="sa-card-title">New admin account</p>

          {formError && <div className="sa-alert sa-alert-error">{formError}</div>}

          <form onSubmit={handleCreate}>
            <div className="sa-form">
              <label className="sa-field">
                <span>Full name</span>
                <input
                  className="sa-input"
                  name="name"
                  value={form.name}
                  onChange={handleChange}
                  placeholder="e.g. Priya Sharma"
                />
              </label>

              <label className="sa-field">
                <span>Email</span>
                <input
                  className="sa-input"
                  type="email"
                  name="email"
                  value={form.email}
                  onChange={handleChange}
                  placeholder="admin@example.com"
                />
              </label>

              <label className="sa-field">
                <span>Phone (optional)</span>
                <input
                  className="sa-input"
                  name="phone"
                  value={form.phone}
                  onChange={handleChange}
                  placeholder="+91 98765 43210"
                />
              </label>

              <label className="sa-field">
                <span>Password</span>
                <input
                  className="sa-input"
                  type="password"
                  name="password"
                  value={form.password}
                  onChange={handleChange}
                  placeholder="At least 8 characters"
                  autoComplete="new-password"
                />
              </label>
            </div>

            <div className="sa-form-actions">
              <button
                type="button"
                className="sa-btn sa-btn-outline"
                onClick={() => {
                  setShowForm(false);
                  setForm(EMPTY_FORM);
                  setFormError("");
                }}
              >
                Cancel
              </button>
              <button type="submit" className="sa-btn" disabled={saving}>
                {saving ? "Creating..." : "Create Admin"}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* ADMINS TABLE */}
      <div className="sa-card">
        <div className="sa-toolbar">
          <input
            className="sa-search"
            placeholder="Search by name, email, phone or ID..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <select
            className="sa-select"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            <option value="">All statuses</option>
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
          </select>
        </div>

        {loadError ? (
          <div className="sa-state">
            <p style={{ color: "#b42318" }}>{loadError}</p>
            <button type="button" className="sa-btn sa-btn-sm" onClick={loadAdmins}>
              Try again
            </button>
          </div>
        ) : (
          <div className="sa-table-wrap">
            <table className="sa-table">
              <thead>
                <tr>
                  <th>Admin</th>
                  <th>Email</th>
                  <th>Phone</th>
                  <th>Status</th>
                  <th>Created</th>
                  <th className="sa-right">Action</th>
                </tr>
              </thead>
              <tbody>
                {loading &&
                  Array.from({ length: 4 }).map((_, i) => (
                    <tr key={`s-${i}`}>
                      {Array.from({ length: 6 }).map((__, j) => (
                        <td key={j}>
                          <i className="sa-skeleton" />
                        </td>
                      ))}
                    </tr>
                  ))}

                {!loading && visibleAdmins.length === 0 && (
                  <tr>
                    <td colSpan="6">
                      <div className="sa-state">
                        <ShieldCheck size={28} />
                        <p>
                          {admins.length === 0
                            ? "No admin accounts yet. Use “Add Admin” to create one."
                            : "No admins match these filters."}
                        </p>
                      </div>
                    </td>
                  </tr>
                )}

                {!loading &&
                  visibleAdmins.map((admin, index) => {
                    const id = getId(admin, "adminId");
                    const active = isActive(admin);

                    return (
                      <tr
                        key={id || admin.email}
                        className="sa-row"
                        style={{ animationDelay: `${Math.min(index, 12) * 40}ms` }}
                      >
                        <td>
                          <div className="sa-strong">{admin.name || "-"}</div>
                          {admin.adminId && <div className="sa-sub">{admin.adminId}</div>}
                        </td>
                        <td>{admin.email || "-"}</td>
                        <td className="sa-nowrap">{admin.phone || "-"}</td>
                        <td>
                          <span className={`sa-badge ${active ? "sa-badge-green" : "sa-badge-red"}`}>
                            {active ? "Active" : "Inactive"}
                          </span>
                        </td>
                        <td className="sa-nowrap">{formatDate(admin.createdAt)}</td>
                        <td className="sa-right">
                          <button
                            type="button"
                            className={`sa-btn sa-btn-sm ${active ? "sa-btn-danger" : "sa-btn-outline"}`}
                            onClick={() => toggleStatus(admin)}
                            disabled={busyId === id}
                          >
                            {busyId === id ? "Saving..." : active ? "Deactivate" : "Activate"}
                          </button>
                        </td>
                      </tr>
                    );
                  })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}