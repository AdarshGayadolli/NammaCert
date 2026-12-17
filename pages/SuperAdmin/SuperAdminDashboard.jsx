import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  ShieldCheck,
  Users,
  BookOpen,
  UserPlus,
  Award,
  ClipboardList,
  ChevronRight,
  // Search,
  // PlusCircle,
  // BarChart3,
  Building2,
  TrendingUp,
  CalendarDays,
} from "lucide-react";
import api from "../../src/services/api";
import { superAdminApi } from "../../src/services/superAdminApi";
import "./SuperAdmin.css";
import "./SuperAdminDashboard.css";

// The dashboard API sends "completedCourses" (students who finished a course).
// A student who finishes gets a certificate, so that number is shown as Certificates.
const certificatesOf = (summary) =>
  summary.totalCertificates ?? summary.completedCourses ?? summary.certificatesGenerated;

const STATS = [
  { key: "totalAdmins", label: "Admins", icon: ShieldCheck, tone: "" },
  { key: "totalStudents", label: "Students", icon: Users, tone: "sa-tone-blue" },
  { key: "totalCourses", label: "Courses", icon: BookOpen, tone: "sa-tone-amber" },
  { key: "totalTrainers", label: "Trainers", icon: UserPlus, tone: "sa-tone-purple" },
  { key: "totalEnrollments", label: "Enrollments", icon: ClipboardList, tone: "sa-tone-slate" },
  { key: "totalCertificates", label: "Certificates", icon: Award, tone: "sa-tone-green" },
];

const LINKS = [
  { to: "/super-admin/admins", label: "Manage Admins", icon: ShieldCheck },
  { to: "/super-admin/students", label: "Admin Reports", icon: Users },
  // Course pages are not needed in the Super Admin panel
  // { to: "/super-admin/search-course", label: "Search Course", icon: Search },
  // { to: "/super-admin/add-course", label: "Add Course", icon: PlusCircle },
  // { to: "/super-admin/add-trainer", label: "Add Trainer", icon: UserPlus },
  // { to: "/super-admin/evaluation-report", label: "Evaluation Report", icon: BarChart3 },
];

const LINK_TEXT = {
  "/super-admin/admins": "Create admin logins, activate or deactivate them",
  "/super-admin/students": "One admin's trainers, students, feedback and certificates",
};

const COURSE_STATUS = [
  { key: "Published", color: "#1f5c57" },
  { key: "Draft", color: "#b7791f" },
  { key: "Completed", color: "#1f4f8a" },
  { key: "Archived", color: "#9aa5ae" },
];

const isNumber = (value) => typeof value === "number" && !Number.isNaN(value);

const formatNumber = (value) =>
  isNumber(value) ? value.toLocaleString("en-IN") : "-";

const percent = (part, whole) =>
  isNumber(part) && isNumber(whole) && whole > 0
    ? Math.round((part / whole) * 100)
    : null;

const greeting = () => {
  const hour = new Date().getHours();
  if (hour < 12) return "Good morning";
  if (hour < 17) return "Good afternoon";
  return "Good evening";
};

const today = () =>
  new Date().toLocaleDateString("en-GB", {
    weekday: "long",
    day: "2-digit",
    month: "long",
    year: "numeric",
  });

// Small circle that fills up to the completion percentage
function ProgressRing({ value }) {
  const radius = 42;
  const circumference = 2 * Math.PI * radius;
  const filled = value === null ? 0 : (Math.min(value, 100) / 100) * circumference;

  return (
    <svg className="sd-ring" viewBox="0 0 100 100" aria-hidden="true">
      <circle className="sd-ring-track" cx="50" cy="50" r={radius} />
      <circle
        className="sd-ring-fill"
        cx="50"
        cy="50"
        r={radius}
        strokeDasharray={`${filled} ${circumference}`}
      />
    </svg>
  );
}

export default function SuperAdminDashboard() {
  const [summary, setSummary] = useState({});
  const [courseStatus, setCourseStatus] = useState(null);
  const [workspaces, setWorkspaces] = useState([]);
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState("");

  const user = (() => {
    try {
      return JSON.parse(localStorage.getItem("user")) || {};
    } catch {
      return {};
    }
  })();

  useEffect(() => {
    const load = async () => {
      try {
        const data = await superAdminApi.getDashboard();
        setSummary(data.summary || data);
        setCourseStatus(data.courses?.byStatus || null);
        setWorkspaces(Array.isArray(data.organizations) ? data.organizations : []);
      } catch (err) {
        // Super Admin API not ready yet: show the admin dashboard numbers instead
        try {
          const res = await api.get("/admin/courses/dashboard");
          const data = res?.data?.data || res?.data || {};
          setSummary(data.summary || data);
          setNotice(
            "Showing course totals from the admin dashboard. Admin and trainer totals will appear once the Super Admin dashboard API is available."
          );
        } catch {
          setNotice("Dashboard figures could not be loaded right now.");
        }
      } finally {
        setLoading(false);
      }
    };

    load();
  }, []);

  const values = { ...summary, totalCertificates: certificatesOf(summary) };

  const enrollments = values.totalEnrollments;
  const completed = values.completedCourses ?? values.totalCertificates;
  const completionRate = percent(completed, enrollments);
  const pending = isNumber(enrollments) && isNumber(completed) ? Math.max(enrollments - completed, 0) : null;

  const statusTotal = courseStatus
    ? COURSE_STATUS.reduce((sum, s) => sum + (courseStatus[s.key] || 0), 0)
    : 0;

  const hints = {
    totalAdmins: isNumber(values.activeOrganizations)
      ? `${formatNumber(values.activeOrganizations)} active workspace${values.activeOrganizations === 1 ? "" : "s"}`
      : "Admin logins",
    totalStudents: "Across all admins",
    totalCourses: courseStatus ? `${formatNumber(courseStatus.Published || 0)} published` : "All courses",
    totalTrainers: "Trainer profiles",
    totalEnrollments: pending === null ? "Students in courses" : `${formatNumber(pending)} still in progress`,
    totalCertificates: "Students who completed",
  };

  const name = user.name || "Super Admin";

  return (
    <div className="sa-page sd-page">
      {/* HERO */}
      <section className="sd-hero">
        <div className="sd-hero-text">
          <p className="sd-hero-date">
            <CalendarDays size={14} />
            {today()}
          </p>
          <h2 className="sd-hero-title">
            {greeting()}, <span>{name}</span>
          </h2>
          <p className="sd-hero-sub">
            Here is how every admin's workspace is doing: students, courses,
            enrollments and certificates across the whole system.
          </p>

          <div className="sd-hero-actions">
            {LINKS.map(({ to, label, icon: Icon }, i) => (
              <Link
                key={to}
                to={to}
                className={`sd-hero-btn ${i === 0 ? "sd-hero-btn-primary" : ""}`}
              >
                <Icon size={16} />
                {label}
              </Link>
            ))}
          </div>
        </div>

        <div className="sd-hero-card">
          <div className="sd-ring-wrap">
            <ProgressRing value={completionRate} />
            <div className="sd-ring-label">
              <strong>{loading ? "…" : completionRate === null ? "-" : `${completionRate}%`}</strong>
              <span>completed</span>
            </div>
          </div>
          <div className="sd-hero-card-text">
            <span>Course completion</span>
            <strong>
              {loading ? "…" : `${formatNumber(completed)} of ${formatNumber(enrollments)}`}
            </strong>
            <small>enrollments finished with a certificate</small>
          </div>
        </div>
      </section>

      {notice && <div className="sa-alert sa-alert-info">{notice}</div>}

      {/* NUMBERS */}
      <div className="sd-stats">
        {STATS.map(({ key, label, icon: Icon, tone }, i) => (
          <div
            key={key}
            className={`sa-stat sd-stat ${tone}`}
            style={{ animationDelay: `${i * 60}ms` }}
          >
            <div className="sd-stat-top">
              <div className="sa-stat-icon">
                <Icon size={20} />
              </div>
              <span>{label}</span>
            </div>
            {loading ? (
              <i className="sa-skeleton sa-skeleton-lg" />
            ) : (
              <strong>{formatNumber(values[key])}</strong>
            )}
            <small>{loading ? " " : hints[key]}</small>
          </div>
        ))}
      </div>

      {/* COURSES + PROGRESS */}
      <div className="sd-grid">
        <div className="sa-card sa-card-pad sd-panel">
          <div className="sd-panel-head">
            <p className="sd-panel-title">
              <BookOpen size={17} />
              Courses by status
            </p>
            <span className="sd-panel-count">{loading ? "" : `${formatNumber(statusTotal)} total`}</span>
          </div>

          {loading ? (
            <i className="sa-skeleton" style={{ height: 14, width: "100%" }} />
          ) : !courseStatus || statusTotal === 0 ? (
            <p className="sd-empty">No courses yet.</p>
          ) : (
            <>
              <div className="sd-bar" role="img" aria-label="Courses by status">
                {COURSE_STATUS.map(({ key, color }) =>
                  courseStatus[key] ? (
                    <span
                      key={key}
                      style={{
                        width: `${(courseStatus[key] / statusTotal) * 100}%`,
                        background: color,
                      }}
                      title={`${key}: ${courseStatus[key]}`}
                    />
                  ) : null
                )}
              </div>

              <ul className="sd-legend">
                {COURSE_STATUS.map(({ key, color }) => (
                  <li key={key}>
                    <i style={{ background: color }} />
                    <span>{key}</span>
                    <strong>{formatNumber(courseStatus[key] || 0)}</strong>
                    <small>{percent(courseStatus[key] || 0, statusTotal)}%</small>
                  </li>
                ))}
              </ul>
            </>
          )}
        </div>

        <div className="sa-card sa-card-pad sd-panel">
          <div className="sd-panel-head">
            <p className="sd-panel-title">
              <TrendingUp size={17} />
              Learning progress
            </p>
          </div>

          {loading ? (
            <i className="sa-skeleton" style={{ height: 14, width: "100%" }} />
          ) : (
            <div className="sd-progress-list">
              {[
                { label: "Enrollments", value: enrollments, color: "#1f5c57" },
                { label: "Completed (certificate ready)", value: completed, color: "#2f9e62" },
                { label: "Still in progress", value: pending, color: "#d39a2c" },
              ].map(({ label, value, color }) => (
                <div className="sd-progress" key={label}>
                  <div className="sd-progress-row">
                    <span>{label}</span>
                    <strong>{formatNumber(value)}</strong>
                  </div>
                  <div className="sd-progress-track">
                    <span
                      style={{
                        width: `${percent(value, enrollments) ?? 0}%`,
                        background: color,
                      }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* WORKSPACES */}
      <div className="sa-card">
        <div className="sa-card-pad sd-panel-head sd-table-head">
          <p className="sd-panel-title">
            <Building2 size={17} />
            Admin workspaces
          </p>
          <Link to="/super-admin/students" className="sd-text-link">
            Open Admin Reports
            <ChevronRight size={15} />
          </Link>
        </div>

        <div className="sa-table-wrap">
          <table className="sa-table">
            <thead>
              <tr>
                <th>Workspace</th>
                <th>Status</th>
                <th>Trainers</th>
                <th>Students</th>
                <th>Courses</th>
                <th>Enrollments</th>
                <th>Completion</th>
              </tr>
            </thead>
            <tbody>
              {loading &&
                Array.from({ length: 3 }).map((_, i) => (
                  <tr key={`s-${i}`}>
                    {Array.from({ length: 7 }).map((__, j) => (
                      <td key={j}>
                        <i className="sa-skeleton" />
                      </td>
                    ))}
                  </tr>
                ))}

              {!loading && workspaces.length === 0 && (
                <tr>
                  <td colSpan="7">
                    <div className="sa-state">
                      <Building2 size={28} />
                      <p>No admin workspaces yet. Create an admin in Manage Admins.</p>
                    </div>
                  </td>
                </tr>
              )}

              {!loading &&
                workspaces.map((ws, index) => {
                  const rate = percent(ws.completedCourses, ws.enrollments);
                  return (
                    <tr
                      key={ws.organizationId || index}
                      className="sa-row"
                      style={{ animationDelay: `${Math.min(index, 12) * 40}ms` }}
                    >
                      <td>
                        <div className="sd-ws">
                          <span className="sd-ws-avatar">
                            {String(ws.organizationName || "?").charAt(0).toUpperCase()}
                          </span>
                          <div>
                            <div className="sa-strong">{ws.organizationName || "-"}</div>
                            <div className="sa-sub">{ws.organizationId}</div>
                          </div>
                        </div>
                      </td>
                      <td>
                        <span className={`sa-badge ${ws.isActive === false ? "sa-badge-red" : "sa-badge-green"}`}>
                          {ws.isActive === false ? "Disabled" : "Active"}
                        </span>
                      </td>
                      <td>{formatNumber(ws.trainers)}</td>
                      <td>{formatNumber(ws.students)}</td>
                      <td>{formatNumber(ws.courses)}</td>
                      <td>{formatNumber(ws.enrollments)}</td>
                      <td>
                        <div className="sd-mini">
                          <div className="sd-progress-track">
                            <span style={{ width: `${rate ?? 0}%`, background: "#2f9e62" }} />
                          </div>
                          <small>{rate === null ? "-" : `${rate}%`}</small>
                        </div>
                      </td>
                    </tr>
                  );
                })}
            </tbody>
          </table>
        </div>
      </div>

      {/* QUICK LINKS */}
      <div className="sd-links">
        {LINKS.map(({ to, label, icon: Icon }) => (
          <Link key={to} to={to} className="sd-link">
            <span className="sd-link-icon">
              <Icon size={20} />
            </span>
            <span className="sd-link-text">
              <strong>{label}</strong>
              <small>{LINK_TEXT[to]}</small>
            </span>
            <ChevronRight size={18} />
          </Link>
        ))}
      </div>
    </div>
  );
}