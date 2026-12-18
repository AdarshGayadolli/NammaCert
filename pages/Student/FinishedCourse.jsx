import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { Award, ArrowLeft, CalendarDays, User, Building2, Download, RefreshCw, Search } from "lucide-react";
import api from "../../src/services/api";
import Toaster, { toast } from "../../components/Student/Toast";
import "./StudentPages.css";
import Certificate from "../../components/Student/Certificate";
// import Civil_Certificate from "../../components/Student/Civil_Certificate";
// import Mechanical_Certificate from "../../components/Student/Mechanical_Certificate";
import { normalizeDepartment } from "../../src/utils/certificateData";

// Picks the certificate design from the department the admin chose for THIS course
// (falls back to the student's Excel department for older courses with none).
// IT / ME / CV are expanded into the full department name.
// Civil -> Civil design, Mechanical -> Mechanical design,
// anything else (Information Technology etc.) -> the original design.
// Only one certificate design is used now (same images for every department).
// The Civil / Mechanical versions are kept but switched off.
const getCertificateComponent = (course) => {
  // const department = normalizeDepartment(
  //   course.courseDepartment || course.studentDepartment || course.department
  // );
  // if (/civil/i.test(department)) return Civil_Certificate;
  // if (/mechanical/i.test(department)) return Mechanical_Certificate;
  return Certificate;
};

export default function FinishedCourse() {
  const [loading, setLoading] = useState(true);
  const [courses, setCourses] = useState([]);
  const [error, setError] = useState("");
  const [selectedCourse, setSelectedCourse] = useState(null);
  const [search, setSearch] = useState("");

  useEffect(() => {
    fetchCompletedCourses();
  }, []);

  const fetchCompletedCourses = async () => {
    try {
      setLoading(true);
      setError("");

      const response = await api.get("/student/courses/completed");
      const data = response.data.data || response.data;

      setCourses(
        (Array.isArray(data) ? data : data.courses || data.completedCourses || []) || []
      );
    } catch (err) {
      console.error("Failed to fetch completed courses:", err);
      setError(err?.response?.data?.message || "Unable to load completed courses.");
    } finally {
      setLoading(false);
    }
  };

  // Opens the certificate (it opens the print / save-as-PDF window)
  const handleDownloadCertificate = (course) => {
    setSelectedCourse(course);
    toast.info("Opening your certificate. Choose \"Save as PDF\" in the print window to download it.");
  };

  const formatDate = (value) => {
    if (!value) return "-";
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return "-";
    return date.toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" });
  };

  const visible = useMemo(() => {
    const q = search.trim().toLowerCase();
    return courses.filter(
      (course) =>
        !q ||
        [course.title, course.courseTitle, course.courseId, course.instituteName, course.trainer]
          .filter(Boolean)
          .join(" ")
          .toLowerCase()
          .includes(q)
    );
  }, [courses, search]);

  if (selectedCourse) {
    const CertificateView = getCertificateComponent(selectedCourse);

    return (
      <div>
        <Toaster />
        <button
          type="button"
          onClick={() => setSelectedCourse(null)}
          className="no-print sp-back"
        >
          <ArrowLeft size={16} />
          Back to Finished Courses
        </button>

        <CertificateView course={selectedCourse} />
      </div>
    );
  }

  return (
    <div className="sp-page">
      <Toaster />

      <div className="sp-head">
        <div>
          <h1 className="sp-title">Finished Courses</h1>
          <p className="sp-subtitle">
            Courses you completed. Download the certificate for each course.
          </p>
        </div>
        <button
          type="button"
          className="sp-icon-btn"
          onClick={fetchCompletedCourses}
          disabled={loading}
          title="Refresh"
          aria-label="Refresh"
        >
          <RefreshCw size={16} className={loading ? "sp-spin" : ""} />
        </button>
      </div>

      {!loading && !error && courses.length > 0 && (
        <div className="sp-toolbar">
          <span className="sp-count">
            <Award size={16} />
            {courses.length} certificate{courses.length === 1 ? "" : "s"} ready
          </span>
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

      {!loading && error && (
        <div className="sp-card sp-state">
          <p className="sp-state-error">{error}</p>
          <button type="button" className="sp-btn" onClick={fetchCompletedCourses}>
            <RefreshCw size={15} />
            Try again
          </button>
        </div>
      )}

      {!loading && !error && courses.length === 0 && (
        <div className="sp-card sp-state">
          <Award size={30} />
          <p>You haven't completed any courses yet.</p>
          <p className="sp-state-hint">
            Give feedback for a finished course in My Courses to get its certificate.
          </p>
          <Link to="/student/my-course" className="sp-btn">
            Go to My Courses
          </Link>
        </div>
      )}

      {!loading && !error && courses.length > 0 && visible.length === 0 && (
        <div className="sp-card sp-state">
          <p>No courses match "{search.trim()}".</p>
        </div>
      )}

      {!loading && !error && visible.length > 0 && (
        <div className="sp-grid">
          {visible.map((course, index) => {
            const title = course.title || course.courseTitle || course.name || "Untitled Course";
            const instructor =
              course.instructor?.name || course.instructorName || course.trainer || course.instructor || null;
            // The certificate prints "Issued on" = the course end date
            const issuedOn = course.endDate || course.completionDate || course.completedAt || null;

            return (
              <article
                key={course.courseId || course._id || index}
                className="sp-card sp-course sp-course-done"
                style={{ animationDelay: `${Math.min(index, 8) * 50}ms` }}
              >
                <div className="sp-course-top">
                  <span className="sp-badge sp-badge-done">
                    <Award size={13} />
                    Certificate ready
                  </span>
                  <span className="sp-course-id">{course.courseId}</span>
                </div>

                <h3 className="sp-course-title">{title}</h3>

                <ul className="sp-meta">
                  {instructor && typeof instructor === "string" && (
                    <li>
                      <User size={14} />
                      {instructor}
                    </li>
                  )}
                  {course.instituteName && (
                    <li>
                      <Building2 size={14} />
                      {course.instituteName}
                    </li>
                  )}
                  <li>
                    <CalendarDays size={14} />
                    Issued on {formatDate(issuedOn)}
                  </li>
                </ul>

                <div className="sp-course-action">
                  <button
                    type="button"
                    className="sp-btn"
                    onClick={() => handleDownloadCertificate(course)}
                  >
                    <Download size={15} />
                    Download Certificate
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}