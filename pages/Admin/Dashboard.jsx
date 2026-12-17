import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  Users,
  UserPlus,
  BookOpen,
  ClipboardList,
  Award,
  CalendarDays,
  TrendingUp,
  Trophy,
  Clock,
  ChevronRight,
  RefreshCw,
  Search,
  PlusCircle,
  BarChart3,
} from "lucide-react";
import api from "../../src/services/api";
import "./Dashboard.css";

/* ---------------- helpers ---------------- */

const isNumber = (value) => typeof value === "number" && !Number.isNaN(value);

const formatNumber = (value) => (isNumber(value) ? value.toLocaleString("en-IN") : "0");

const percent = (part, whole) =>
  isNumber(part) && isNumber(whole) && whole > 0 ? Math.round((part / whole) * 100) : 0;

const formatDate = (value) => {
  if (!value) return "-";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "-";
  return date.toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" });
};

const today = () =>
  new Date().toLocaleDateString("en-GB", {
    weekday: "long",
    day: "2-digit",
    month: "long",
    year: "numeric",
  });

const greeting = () => {
  const hour = new Date().getHours();
  if (hour < 12) return "Good morning";
  if (hour < 17) return "Good afternoon";
  return "Good evening";
};

const COURSE_STATUS = [
  { key: "Published", color: "#1f5c57" },
  { key: "Draft", color: "#d39a2c" },
  { key: "Completed", color: "#2f6fb5" },
  { key: "Archived", color: "#a3adb5" },
];

const statusClass = (status) =>
  `ad-badge ad-badge-${String(status || "").toLowerCase() || "none"}`;

const QUICK_LINKS = [
  { to: "/admin/add-course", label: "Add Course", text: "Create a course and upload students", icon: PlusCircle },
  { to: "/admin/search-course", label: "Search Course", text: "Find a course and open its details", icon: Search },
  { to: "/admin/add-trainer", label: "Add Trainer", text: "Add a trainer profile", icon: UserPlus },
  { to: "/admin/evaluation-report", label: "Evaluation Report", text: "Feedback and certificates per trainer", icon: BarChart3 },
];

/* ---------------- small parts ---------------- */

function ProgressRing({ value }) {
  const radius = 44;
  const circumference = 2 * Math.PI * radius;
  const filled = (Math.min(value, 100) / 100) * circumference;

  return (
    <svg className="ad-ring" viewBox="0 0 100 100" aria-hidden="true">
      <circle className="ad-ring-track" cx="50" cy="50" r={radius} />
      <circle
        className="ad-ring-fill"
        cx="50"
        cy="50"
        r={radius}
        strokeDasharray={`${filled} ${circumference}`}
      />
    </svg>
  );
}

function EnrollmentChart({ months }) {
  const max = Math.max(1, ...months.map((m) => m.count || 0));

  return (
    <div className="ad-chart" role="img" aria-label="Enrollments in the last 6 months">
      {months.map((m) => {
        const height = Math.round(((m.count || 0) / max) * 100);
        return (
          <div className="ad-chart-col" key={m.month || m.label}>
            <span className="ad-chart-value">{formatNumber(m.count || 0)}</span>
            <div className="ad-chart-bar-wrap">
              <div
                className={`ad-chart-bar ${m.count ? "" : "ad-chart-bar-empty"}`}
                style={{ height: `${m.count ? Math.max(height, 4) : 4}%` }}
                title={`${m.label}: ${m.count || 0}`}
              />
            </div>
            <span className="ad-chart-label">{String(m.label || "").split(" ")[0]}</span>
          </div>
        );
      })}
    </div>
  );
}

/* ---------------- page ---------------- */

export default function Dashboard() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const user = (() => {
    try {
      return JSON.parse(localStorage.getItem("user")) || {};
    } catch {
      return {};
    }
  })();

  useEffect(() => {
    fetchDashboard();
  }, []);

  const fetchDashboard = async () => {
    try {
      setLoading(true);
      setError("");

      const response = await api.get("/admin/courses/dashboard");

      setData(response.data.data || response.data);
    } catch (err) {
      console.error(err);

      setError(err?.response?.data?.message || "Failed to load dashboard.");
    } finally {
      setLoading(false);
    }
  };

  const summary = data?.summary || {};
  const courses = data?.courses || {};
  const byStatus = courses.byStatus || {};
  const byType = courses.byType || {};
  const byLevel = courses.byLevel || {};
  const months = data?.trends?.enrollmentsLast6Months || [];
  const topCourses = data?.topCourses || [];
  const recentCourses = data?.recent?.courses || [];

  // A student who finished a course (survey done) can download the certificate
  const certificates = summary.completedStudents ?? summary.totalCertificates ?? 0;
  const enrollments = summary.totalEnrollments ?? 0;
  const completionRate = percent(certificates, enrollments);
  const inProgress = Math.max(enrollments - certificates, 0);
  const totalCourses = summary.totalCourses ?? courses.total ?? 0;
  const enrolledThisMonth = months.length ? months[months.length - 1].count || 0 : 0;

  const STATS = [
    { label: "Students", value: summary.totalStudents, hint: "Added from Excel sheets", icon: Users, tone: "teal" },
    { label: "Trainers", value: summary.totalTrainers, hint: "Trainer profiles", icon: UserPlus, tone: "purple" },
    { label: "Courses", value: totalCourses, hint: `${formatNumber(summary.activeCourses ?? byStatus.Published ?? 0)} published`, icon: BookOpen, tone: "amber" },
    { label: "Enrollments", value: enrollments, hint: `${formatNumber(enrolledThisMonth)} this month`, icon: ClipboardList, tone: "blue" },
    { label: "Certificates", value: certificates, hint: "Students who completed", icon: Award, tone: "green" },
  ];

  /* ---------- states ---------- */

  if (error) {
    return (
      <div className="ad-page">
        <div className="ad-card ad-state">
          <p className="ad-state-error">{error}</p>
          <button type="button" className="ad-btn" onClick={fetchDashboard}>
            <RefreshCw size={15} />
            Try again
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="ad-page">
      {/* HEADER */}
      <div className="ad-head">
        <div>
          <h1 className="ad-title">
            {greeting()}
            {user.name ? `, ${user.name}` : ""}
          </h1>
          <p className="ad-subtitle">
            Overview of your students, courses, enrollments and certificates.
          </p>
        </div>
        <div className="ad-head-right">
          <span className="ad-date">
            <CalendarDays size={14} />
            {today()}
          </span>
          <button
            type="button"
            className="ad-icon-btn"
            onClick={fetchDashboard}
            disabled={loading}
            title="Refresh"
            aria-label="Refresh"
          >
            <RefreshCw size={16} className={loading ? "ad-spin" : ""} />
          </button>
        </div>
      </div>

      {/* NUMBERS */}
      <div className="ad-stats">
        {STATS.map(({ label, value, hint, icon: Icon, tone }, i) => (
          <div
            key={label}
            className={`ad-card ad-stat ad-tone-${tone}`}
            style={{ animationDelay: `${i * 50}ms` }}
          >
            <div className="ad-stat-top">
              <span className="ad-stat-label">{label}</span>
              <span className="ad-stat-icon">
                <Icon size={18} />
              </span>
            </div>
            {loading ? (
              <i className="ad-skeleton ad-skeleton-lg" />
            ) : (
              <strong className="ad-stat-value">{formatNumber(value)}</strong>
            )}
            <span className="ad-stat-hint">{loading ? " " : hint}</span>
          </div>
        ))}
      </div>

      {/* CHART + COMPLETION */}
      <div className="ad-grid ad-grid-wide">
        <section className="ad-card ad-panel">
          <div className="ad-panel-head">
            <h2 className="ad-panel-title">
              <TrendingUp size={17} />
              Enrollments
            </h2>
            <span className="ad-panel-note">Last 6 months</span>
          </div>
          {loading ? (
            <i className="ad-skeleton" style={{ height: 180, width: "100%" }} />
          ) : months.length === 0 ? (
            <p className="ad-empty">No enrollments yet.</p>
          ) : (
            <EnrollmentChart months={months} />
          )}
        </section>

        <section className="ad-card ad-panel">
          <div className="ad-panel-head">
            <h2 className="ad-panel-title">
              <Award size={17} />
              Course completion
            </h2>
          </div>

          <div className="ad-completion">
            <div className="ad-ring-wrap">
              <ProgressRing value={loading ? 0 : completionRate} />
              <div className="ad-ring-label">
                <strong>{loading ? "…" : `${completionRate}%`}</strong>
                <span>completed</span>
              </div>
            </div>

            <ul className="ad-completion-list">
              <li>
                <i style={{ background: "#2f9e62" }} />
                <span>Completed</span>
                <strong>{formatNumber(certificates)}</strong>
              </li>
              <li>
                <i style={{ background: "#d39a2c" }} />
                <span>In progress</span>
                <strong>{formatNumber(inProgress)}</strong>
              </li>
              <li>
                <i style={{ background: "#1f5c57" }} />
                <span>Total enrollments</span>
                <strong>{formatNumber(enrollments)}</strong>
              </li>
            </ul>
          </div>
        </section>
      </div>

      {/* COURSES */}
      <section className="ad-card ad-panel">
        <div className="ad-panel-head">
          <h2 className="ad-panel-title">
            <BookOpen size={17} />
            Courses
          </h2>
          <span className="ad-panel-note">{loading ? "" : `${formatNumber(totalCourses)} total`}</span>
        </div>

        {loading ? (
          <i className="ad-skeleton" style={{ height: 14, width: "100%" }} />
        ) : totalCourses === 0 ? (
          <p className="ad-empty">No courses yet. Create one with Add Course.</p>
        ) : (
          <div className="ad-course-mix">
            <div>
              <p className="ad-mix-label">By status</p>
              <div className="ad-bar">
                {COURSE_STATUS.map(({ key, color }) =>
                  byStatus[key] ? (
                    <span
                      key={key}
                      style={{ width: `${(byStatus[key] / totalCourses) * 100}%`, background: color }}
                      title={`${key}: ${byStatus[key]}`}
                    />
                  ) : null
                )}
              </div>
              <ul className="ad-legend">
                {COURSE_STATUS.map(({ key, color }) => (
                  <li key={key}>
                    <i style={{ background: color }} />
                    {key}
                    <strong>{formatNumber(byStatus[key] || 0)}</strong>
                  </li>
                ))}
              </ul>
            </div>

            <div>
              <p className="ad-mix-label">By type</p>
              <div className="ad-pills">
                {Object.entries(byType).map(([key, count]) => (
                  <span className="ad-pill" key={key}>
                    {key}
                    <strong>{formatNumber(count)}</strong>
                  </span>
                ))}
              </div>
            </div>

            <div>
              <p className="ad-mix-label">By level</p>
              <div className="ad-pills">
                {Object.entries(byLevel).map(([key, count]) => (
                  <span className="ad-pill" key={key}>
                    {key}
                    <strong>{formatNumber(count)}</strong>
                  </span>
                ))}
              </div>
            </div>
          </div>
        )}
      </section>

      {/* TOP + RECENT */}
      <div className="ad-grid">
        <section className="ad-card ad-panel ad-panel-flush">
          <div className="ad-panel-head ad-panel-pad">
            <h2 className="ad-panel-title">
              <Trophy size={17} />
              Top courses
            </h2>
            <span className="ad-panel-note">By enrollments</span>
          </div>

          <div className="ad-table-wrap">
            <table className="ad-table">
              <thead>
                <tr>
                  <th>Course</th>
                  <th className="ad-num">Enrolled</th>
                  <th className="ad-num">Completed</th>
                  <th>Completion</th>
                </tr>
              </thead>
              <tbody>
                {!loading && topCourses.length === 0 && (
                  <tr>
                    <td colSpan="4" className="ad-empty-cell">No enrollments yet.</td>
                  </tr>
                )}
                {topCourses.map((course) => {
                  const done = course.certificatesReady ?? course.completed ?? 0;
                  const rate = percent(done, course.enrolled);
                  return (
                    <tr key={course.courseId}>
                      <td>
                        <div className="ad-strong">{course.title || "-"}</div>
                        <div className="ad-sub">{course.courseId}</div>
                      </td>
                      <td className="ad-num">{formatNumber(course.enrolled)}</td>
                      <td className="ad-num">{formatNumber(done)}</td>
                      <td>
                        <div className="ad-mini">
                          <div className="ad-track">
                            <span style={{ width: `${rate}%` }} />
                          </div>
                          <small>{rate}%</small>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>

        <section className="ad-card ad-panel ad-panel-flush">
          <div className="ad-panel-head ad-panel-pad">
            <h2 className="ad-panel-title">
              <Clock size={17} />
              Recently added courses
            </h2>
            <Link to="/admin/search-course" className="ad-text-link">
              View all
              <ChevronRight size={15} />
            </Link>
          </div>

          <ul className="ad-recent">
            {!loading && recentCourses.length === 0 && (
              <li className="ad-empty-cell">No courses yet.</li>
            )}
            {recentCourses.map((course) => (
              <li key={course.courseId}>
                <Link to={`/admin/courses/${course.courseId}`} className="ad-recent-item">
                  <span className="ad-recent-icon">
                    <BookOpen size={16} />
                  </span>
                  <span className="ad-recent-text">
                    <strong>{course.title || "-"}</strong>
                    <small>
                      {course.courseId} · {formatDate(course.startDate)} – {formatDate(course.endDate)}
                    </small>
                  </span>
                  <span className={statusClass(course.status)}>{course.status || "-"}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      </div>

      {/* QUICK LINKS */}
      <div className="ad-links">
        {QUICK_LINKS.map(({ to, label, text, icon: Icon }) => (
          <Link key={to} to={to} className="ad-card ad-link">
            <span className="ad-link-icon">
              <Icon size={19} />
            </span>
            <span className="ad-link-text">
              <strong>{label}</strong>
              <small>{text}</small>
            </span>
            <ChevronRight size={17} />
          </Link>
        ))}
      </div>
    </div>
  );
}