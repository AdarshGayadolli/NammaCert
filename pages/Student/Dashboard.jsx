import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  BookOpen,
  CheckCircle2,
  ClipboardList,
  Award,
  CalendarDays,
  ChevronRight,
  RefreshCw,
  User,
  GraduationCap,
} from "lucide-react";
import api from "../../src/services/api";
import "./Dashboard.css";

/* ---------------- helpers ---------------- */

const listFrom = (body) => {
  const data = body?.data ?? body;
  if (Array.isArray(data)) return data;
  if (Array.isArray(data?.courses)) return data.courses;
  if (Array.isArray(data?.completedCourses)) return data.completedCourses;
  return [];
};

const show = (value) =>
  value === undefined || value === null || value === "" ? "-" : value;

const formatDate = (value) => {
  if (!value) return "-";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "-";
  return date.toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" });
};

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

const initials = (name) =>
  String(name || "?")
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase();

// Where a course stands for the student
const courseState = (course, completedIds) => {
  if (completedIds.has(course.courseId)) {
    return { label: "Certificate ready", tone: "done" };
  }
  const now = Date.now();
  const start = course.startDate ? new Date(course.startDate).getTime() : null;
  const end = course.endDate ? new Date(course.endDate).getTime() : null;
  if (start && now < start) return { label: "Upcoming", tone: "upcoming" };
  if (end && now > end + 24 * 60 * 60 * 1000) return { label: "Feedback pending", tone: "pending" };
  return { label: "Ongoing", tone: "ongoing" };
};

/* ---------------- small parts ---------------- */

function ProgressRing({ value }) {
  const radius = 44;
  const circumference = 2 * Math.PI * radius;
  const filled = (Math.min(value, 100) / 100) * circumference;

  return (
    <svg className="stu-ring" viewBox="0 0 100 100" aria-hidden="true">
      <circle className="stu-ring-track" cx="50" cy="50" r={radius} />
      <circle
        className="stu-ring-fill"
        cx="50"
        cy="50"
        r={radius}
        strokeDasharray={`${filled} ${circumference}`}
      />
    </svg>
  );
}

/* ---------------- page ---------------- */

export default function StudentDashboard() {
  const [dashboard, setDashboard] = useState({});
  const [profile, setProfile] = useState({});
  const [courses, setCourses] = useState([]);
  const [completed, setCompleted] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const storedUser = (() => {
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
    setLoading(true);
    setError("");

    const [dashRes, profileRes, coursesRes, completedRes] = await Promise.allSettled([
      api.get("/student/dashboard"),
      api.get("/student/profile"),
      api.get("/student/courses"),
      api.get("/student/courses/completed"),
    ]);

    if (dashRes.status === "fulfilled") {
      setDashboard(dashRes.value?.data?.data || dashRes.value?.data || {});
    }
    if (profileRes.status === "fulfilled") {
      setProfile(profileRes.value?.data?.data || profileRes.value?.data || {});
    }
    if (coursesRes.status === "fulfilled") {
      setCourses(listFrom(coursesRes.value?.data));
    }
    if (completedRes.status === "fulfilled") {
      setCompleted(listFrom(completedRes.value?.data));
    }

    if ([dashRes, profileRes, coursesRes, completedRes].every((r) => r.status === "rejected")) {
      setError(
        dashRes.reason?.response?.data?.message || "Failed to load dashboard."
      );
    }

    setLoading(false);
  };

  /* ---------- numbers ---------- */
  const completedIds = new Set(completed.map((c) => c.courseId));
  const enrolled = dashboard.myCourses ?? courses.length;
  const completedCount = dashboard.completedCourses ?? completed.length;
  // A finished course (feedback given) can be downloaded as a certificate
  const certificates = completedCount;
  const pending = Math.max(enrolled - completedCount, 0);
  const progress = enrolled > 0 ? Math.round((completedCount / enrolled) * 100) : 0;

  const name = profile.name || storedUser.name || "";

  // The latest course details (institute / department) as typed by the admin
  const latest = completed[0] || {};
  const institute = profile.college || latest.instituteName;
  const department = profile.department || latest.studentDepartment;

  const STATS = [
    { label: "Enrolled courses", value: enrolled, hint: "Assigned to you", icon: BookOpen, tone: "teal" },
    { label: "Completed", value: completedCount, hint: "Feedback submitted", icon: CheckCircle2, tone: "green" },
    { label: "In progress", value: pending, hint: "Finish and give feedback", icon: ClipboardList, tone: "amber" },
    { label: "Certificates", value: certificates, hint: "Ready to download", icon: Award, tone: "purple" },
  ];

  const sortedCourses = [...courses].sort(
    (a, b) => new Date(b.startDate || 0) - new Date(a.startDate || 0)
  );

  if (error) {
    return (
      <div className="stu-page">
        <div className="stu-card stu-state">
          <p className="stu-state-error">{error}</p>
          <button type="button" className="stu-btn" onClick={fetchDashboard}>
            <RefreshCw size={15} />
            Try again
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="stu-page">
      {/* WELCOME */}
      <section className="stu-hero">
        <div className="stu-hero-text">
          <p className="stu-hero-date">
            <CalendarDays size={14} />
            {today()}
          </p>
          <h1 className="stu-hero-title">
            {greeting()}
            {name ? (
              <>
                , <span>{name}</span>
              </>
            ) : null}
          </h1>
          <p className="stu-hero-sub">
            Here is your learning overview. Finish a course and submit its
            feedback to download your certificate.
          </p>
          <div className="stu-hero-actions">
            <Link to="/student/my-course" className="stu-hero-btn stu-hero-btn-primary">
              <BookOpen size={16} />
              My Courses
            </Link>
            <Link to="/student/finished-course" className="stu-hero-btn">
              <Award size={16} />
              My Certificates
            </Link>
          </div>
        </div>

        <div className="stu-hero-card">
          <div className="stu-ring-wrap">
            <ProgressRing value={loading ? 0 : progress} />
            <div className="stu-ring-label">
              <strong>{loading ? "…" : `${progress}%`}</strong>
              <span>completed</span>
            </div>
          </div>
          <div className="stu-hero-card-text">
            <span>Your progress</span>
            <strong>{loading ? "…" : `${completedCount} of ${enrolled}`}</strong>
            <small>courses completed</small>
          </div>
        </div>
      </section>

      {/* NUMBERS */}
      <div className="stu-stats">
        {STATS.map(({ label, value, hint, icon: Icon, tone }, i) => (
          <div
            key={label}
            className={`stu-card stu-stat stu-tone-${tone}`}
            style={{ animationDelay: `${i * 50}ms` }}
          >
            <div className="stu-stat-top">
              <span className="stu-stat-label">{label}</span>
              <span className="stu-stat-icon">
                <Icon size={18} />
              </span>
            </div>
            {loading ? (
              <i className="stu-skeleton stu-skeleton-lg" />
            ) : (
              <strong className="stu-stat-value">{value ?? 0}</strong>
            )}
            <span className="stu-stat-hint">{hint}</span>
          </div>
        ))}
      </div>

      <div className="stu-grid">
        {/* COURSES */}
        <section className="stu-card stu-panel stu-panel-flush">
          <div className="stu-panel-head">
            <h2 className="stu-panel-title">
              <GraduationCap size={17} />
              My courses
            </h2>
            <Link to="/student/my-course" className="stu-text-link">
              View all
              <ChevronRight size={15} />
            </Link>
          </div>

          <ul className="stu-courses">
            {loading &&
              Array.from({ length: 3 }).map((_, i) => (
                <li key={`s-${i}`} className="stu-course">
                  <i className="stu-skeleton" style={{ width: "60%" }} />
                </li>
              ))}

            {!loading && sortedCourses.length === 0 && (
              <li className="stu-empty">
                No courses assigned yet. Your institute will add you to a course.
              </li>
            )}

            {!loading &&
              sortedCourses.slice(0, 6).map((course) => {
                const state = courseState(course, completedIds);
                return (
                  <li key={course.courseId} className="stu-course">
                    <span className="stu-course-icon">
                      <BookOpen size={16} />
                    </span>
                    <span className="stu-course-text">
                      <strong>{show(course.title)}</strong>
                      <small>
                        {course.trainer ? `${course.trainer} · ` : ""}
                        {formatDate(course.startDate)} – {formatDate(course.endDate)}
                      </small>
                    </span>
                    {state.tone === "done" ? (
                      <Link to="/student/finished-course" className={`stu-pill stu-pill-${state.tone}`}>
                        {state.label}
                      </Link>
                    ) : state.tone === "pending" ? (
                      <Link to="/student/my-course" className={`stu-pill stu-pill-${state.tone}`}>
                        {state.label}
                      </Link>
                    ) : (
                      <span className={`stu-pill stu-pill-${state.tone}`}>{state.label}</span>
                    )}
                  </li>
                );
              })}
          </ul>
        </section>

        {/* PROFILE */}
        <section className="stu-card stu-panel">
          <div className="stu-panel-head stu-panel-head-plain">
            <h2 className="stu-panel-title">
              <User size={17} />
              My profile
            </h2>
          </div>

          <div className="stu-profile">
            <div className="stu-avatar">{initials(name)}</div>
            <div>
              <strong>{show(name)}</strong>
              <span>{show(profile.studentId)}</span>
            </div>
          </div>

          <dl className="stu-details">
            <div>
              <dt>Email</dt>
              <dd>{show(profile.email || storedUser.email)}</dd>
            </div>
            <div>
              <dt>Phone</dt>
              <dd>{show(profile.phone)}</dd>
            </div>
            <div>
              <dt>USN</dt>
              <dd>{show(profile.usn)}</dd>
            </div>
            <div>
              <dt>Department</dt>
              <dd>{show(department)}</dd>
            </div>
            <div className="stu-details-wide">
              <dt>Institute</dt>
              <dd>{show(institute)}</dd>
            </div>
          </dl>
        </section>
      </div>
    </div>
  );
}