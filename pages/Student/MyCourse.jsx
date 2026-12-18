import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  BookOpen,
  CalendarDays,
  Clock,
  User,
  MessageSquareText,
  CheckCircle2,
  Award,
  RefreshCw,
  Search,
} from "lucide-react";
import api from "../../src/services/api";
import SurveyModal from "../../components/Student/SurveyModal";
import Toaster from "../../components/Student/Toast";
import "./StudentPages.css";

const listFrom = (body) => {
  const data = body?.data ?? body;
  if (Array.isArray(data)) return data;
  if (Array.isArray(data?.courses)) return data.courses;
  if (Array.isArray(data?.data?.courses)) return data.data.courses;
  return [];
};

const formatDate = (value) => {
  if (!value) return "-";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "-";
  return date.toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" });
};

const formatDuration = (duration) => {
  if (!duration) return null;
  if (typeof duration === "string") return duration;
  if (!duration.value) return null;
  return `${duration.value} ${duration.unit || ""}`.trim();
};

// Where a course stands for the student
const courseState = (course) => {
  if (course.surveyCompleted) return { key: "done", label: "Completed" };
  const now = Date.now();
  const start = course.startDate ? new Date(course.startDate).getTime() : null;
  if (start && now < start) return { key: "upcoming", label: "Upcoming" };
  return { key: "open", label: "Feedback pending" };
};

const FILTERS = [
  { key: "", label: "All" },
  { key: "open", label: "Feedback pending" },
  { key: "upcoming", label: "Upcoming" },
  { key: "done", label: "Completed" },
];

export default function MyCourse() {
  const [courses, setCourses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [filter, setFilter] = useState("");
  const [search, setSearch] = useState("");

  const [showSurvey, setShowSurvey] = useState(false);
  const [selectedCourseId, setSelectedCourseId] = useState("");
  const [selectedCourse, setSelectedCourse] = useState(null);

  useEffect(() => {
    fetchCourses();
  }, []);

  const fetchCourses = async () => {
    try {
      setLoading(true);
      setError("");

      // My courses + the courses already completed (feedback given), so the
      // "Give Feedback" button is not shown again after a page refresh
      const [response, completedRes] = await Promise.all([
        api.get("/student/courses"),
        api.get("/student/courses/completed").catch(() => null),
      ]);

      const completedIds = new Set(listFrom(completedRes?.data).map((c) => c.courseId));
      const completedById = new Map(listFrom(completedRes?.data).map((c) => [c.courseId, c]));

      const updatedData = listFrom(response.data).map((course) => ({
        ...course,
        // extra details (institute, duration) from the completed list when available
        ...(completedById.get(course.courseId)
          ? {
              instituteName: completedById.get(course.courseId).instituteName,
              duration: completedById.get(course.courseId).duration,
            }
          : {}),
        surveyCompleted: course.surveyCompleted || completedIds.has(course.courseId),
      }));

      setCourses(updatedData);
    } catch (err) {
      console.error(err);
      setError(err?.response?.data?.message || "Failed to fetch courses.");
    } finally {
      setLoading(false);
    }
  };

  const handleSurvey = (course) => {
    if (course.surveyCompleted) return;

    setSelectedCourse(course);
    setSelectedCourseId(course.courseId);
    setShowSurvey(true);
  };

  const handleSurveyCompleted = () => {
    setCourses((prev) =>
      prev.map((course) =>
        course.courseId === selectedCourseId ? { ...course, surveyCompleted: true } : course
      )
    );
    setShowSurvey(false);
  };

  const counts = useMemo(() => {
    const c = { "": courses.length, open: 0, upcoming: 0, done: 0 };
    courses.forEach((course) => {
      c[courseState(course).key] += 1;
    });
    return c;
  }, [courses]);

  const visible = useMemo(() => {
    const q = search.trim().toLowerCase();
    return [...courses]
      .filter((course) => !filter || courseState(course).key === filter)
      .filter(
        (course) =>
          !q ||
          [course.title, course.courseId, course.trainer, course.instituteName]
            .filter(Boolean)
            .join(" ")
            .toLowerCase()
            .includes(q)
      )
      .sort((a, b) => new Date(b.startDate || 0) - new Date(a.startDate || 0));
  }, [courses, filter, search]);

  return (
    <div className="sp-page">
      <Toaster />

      <div className="sp-head">
        <div>
          <h1 className="sp-title">My Courses</h1>
          <p className="sp-subtitle">
            Courses assigned to you. Give feedback when a course is finished to get your certificate.
          </p>
        </div>
        <button
          type="button"
          className="sp-icon-btn"
          onClick={fetchCourses}
          disabled={loading}
          title="Refresh"
          aria-label="Refresh"
        >
          <RefreshCw size={16} className={loading ? "sp-spin" : ""} />
        </button>
      </div>

      {/* FILTERS */}
      <div className="sp-toolbar">
        <div className="sp-tabs" role="tablist">
          {FILTERS.map((f) => (
            <button
              key={f.key}
              type="button"
              role="tab"
              aria-selected={filter === f.key}
              className={`sp-tab ${filter === f.key ? "sp-tab-active" : ""}`}
              onClick={() => setFilter(f.key)}
            >
              {f.label}
              <span className="sp-tab-count">{loading ? "" : counts[f.key]}</span>
            </button>
          ))}
        </div>

        <label className="sp-search">
          <Search size={16} />
          <input
            type="text"
            placeholder="Search courses"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </label>
      </div>

      {error && (
        <div className="sp-card sp-state">
          <p className="sp-state-error">{error}</p>
          <button type="button" className="sp-btn" onClick={fetchCourses}>
            <RefreshCw size={15} />
            Try again
          </button>
        </div>
      )}

      {loading && (
        <div className="sp-grid">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="sp-card sp-course">
              <i className="sp-skeleton" style={{ width: "40%" }} />
              <i className="sp-skeleton sp-skeleton-lg" />
              <i className="sp-skeleton" style={{ width: "70%" }} />
            </div>
          ))}
        </div>
      )}

      {!loading && !error && courses.length === 0 && (
        <div className="sp-card sp-state">
          <BookOpen size={30} />
          <p>No courses assigned yet. Your institute will add you to a course.</p>
        </div>
      )}

      {!loading && !error && courses.length > 0 && visible.length === 0 && (
        <div className="sp-card sp-state">
          <p>No courses match this filter.</p>
        </div>
      )}

      {!loading && !error && visible.length > 0 && (
        <div className="sp-grid">
          {visible.map((course, index) => {
            const state = courseState(course);
            const duration = formatDuration(course.duration);

            return (
              <article
                key={course.courseId || index}
                className={`sp-card sp-course sp-course-${state.key}`}
                style={{ animationDelay: `${Math.min(index, 8) * 50}ms` }}
              >
                <div className="sp-course-top">
                  <span className={`sp-badge sp-badge-${state.key}`}>
                    {state.key === "done" && <CheckCircle2 size={13} />}
                    {state.label}
                  </span>
                  <span className="sp-course-id">{course.courseId}</span>
                </div>

                <h3 className="sp-course-title">{course.title || "-"}</h3>

                <ul className="sp-meta">
                  {course.trainer && (
                    <li>
                      <User size={14} />
                      {course.trainer}
                    </li>
                  )}
                  <li>
                    <CalendarDays size={14} />
                    {formatDate(course.startDate)} – {formatDate(course.endDate)}
                  </li>
                  {duration && (
                    <li>
                      <Clock size={14} />
                      {duration}
                    </li>
                  )}
                </ul>

                <div className="sp-course-action">
                  {state.key === "done" ? (
                    <Link to="/student/finished-course" className="sp-btn sp-btn-light">
                      <Award size={15} />
                      View certificate
                    </Link>
                  ) : (
                    <button type="button" className="sp-btn" onClick={() => handleSurvey(course)}>
                      <MessageSquareText size={15} />
                      Give Feedback
                    </button>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}

      <SurveyModal
        open={showSurvey}
        courseId={selectedCourseId}
        course={selectedCourse}
        onClose={() => setShowSurvey(false)}
        onSurveyCompleted={handleSurveyCompleted}
      />
    </div>
  );
}