import React, { useEffect, useMemo, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { Search, X, ArrowRight, BookOpen } from "lucide-react";
import api from "../../src/services/api";
import "./SearchCourse.css";

// { value: 1, unit: "Months" } -> "1 Month"   |   { value: 48, unit: "Hours" } -> "48 Hours"
const formatDuration = (duration) => {
  if (!duration || !duration.value) return "-";
  const unit = String(duration.unit || "").trim();
  const label = Number(duration.value) === 1 ? unit.replace(/s$/i, "") : unit;
  return `${duration.value} ${label}`.trim();
};

// "2026-12-07T00:00:00.000Z" -> "07 Dec 2026"
const formatDate = (value) => {
  if (!value) return "-";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "-";
  return date.toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

const levelClass = (level) => {
  const value = String(level || "").toLowerCase();
  if (value.startsWith("beg")) return "sc-badge sc-level-beginner";
  if (value.startsWith("int")) return "sc-badge sc-level-intermediate";
  if (value.startsWith("adv")) return "sc-badge sc-level-advanced";
  return "sc-badge";
};

export default function SearchCourse() {
  const [courses, setCourses] = useState([]);
  const [trainerNames, setTrainerNames] = useState({});
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const navigate = useNavigate();
  const location = useLocation();

  // Works in both panels: /admin/... and /super-admin/...
  const panelBase = location.pathname.startsWith("/super-admin")
    ? "/super-admin"
    : "/admin";

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      setLoading(true);
      setError("");

      // Courses and trainers together, so the table can show the trainer's name.
      // If the trainer list fails, the table still works and shows the Trainer ID.
      const [coursesRes, trainersRes] = await Promise.allSettled([
        api.get("/admin/courses"),
        api.get("/admin/trainers"),
      ]);

      if (coursesRes.status === "rejected") {
        throw coursesRes.reason;
      }

      setCourses(coursesRes.value?.data?.data || []);

      if (trainersRes.status === "fulfilled") {
        const names = {};
        (trainersRes.value?.data?.data || []).forEach((trainer) => {
          names[trainer.trainerId] = trainer.name;
        });
        setTrainerNames(names);
      }
    } catch (err) {
      console.error("Error fetching courses:", err);
      setError(err?.response?.data?.message || "Unable to load courses.");
    } finally {
      setLoading(false);
    }
  };

  const filteredCourses = useMemo(() => {
    const query = search.trim().toLowerCase();
    if (!query) return courses;

    return courses.filter((course) =>
      [
        course.title,
        course.courseId,
        course.courseType,
        course.instituteName,
        course.productName,
        course.level,
        course.trainerName,
        trainerNames[course.trainerId],
        course.trainerId,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase()
        .includes(query)
    );
  }, [courses, search, trainerNames]);

  const handleViewCourse = (courseId) => {
    navigate(`${panelBase}/courses/${courseId}`);
  };

  return (
    <div className="sc-page">
      {/* HEADER */}
      <div className="sc-header">
        <div>
          <h2 className="sc-title">Search Courses</h2>
          <p className="sc-subtitle">
            {loading
              ? "Loading courses..."
              : search.trim()
              ? `${filteredCourses.length} of ${courses.length} courses match`
              : `${courses.length} courses in total`}
          </p>
        </div>

        <div className="sc-search">
          <Search size={16} className="sc-search-icon" />
          <input
            type="text"
            placeholder="Search by course ID, title, institute, trainer..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          {search && (
            <button
              type="button"
              className="sc-search-clear"
              onClick={() => setSearch("")}
              aria-label="Clear search"
            >
              <X size={14} />
            </button>
          )}
        </div>
      </div>

      {/* TABLE */}
      <div className="sc-card">
        {error ? (
          <div className="sc-state sc-state-error">
            <p>{error}</p>
            <button type="button" className="sc-retry" onClick={loadData}>
              Try again
            </button>
          </div>
        ) : (
          <div className="sc-table-wrap">
            <table className="sc-table">
              <thead>
                <tr>
                  <th>Course</th>
                  <th>Type</th>
                  <th>Institute / Product</th>
                  <th>Trainer</th>
                  <th>Level</th>
                  <th>Duration</th>
                  <th>Start Date</th>
                  <th>End Date</th>
                  <th className="sc-col-action">Action</th>
                </tr>
              </thead>

              <tbody>
                {loading &&
                  Array.from({ length: 6 }).map((_, i) => (
                    <tr key={`skeleton-${i}`} className="sc-skeleton-row">
                      {Array.from({ length: 9 }).map((__, j) => (
                        <td key={j}>
                          <span className="sc-skeleton" />
                        </td>
                      ))}
                    </tr>
                  ))}

                {!loading && filteredCourses.length === 0 && (
                  <tr>
                    <td colSpan="9">
                      <div className="sc-state">
                        <BookOpen size={28} />
                        <p>
                          {courses.length === 0
                            ? "No courses created yet."
                            : `No courses match "${search.trim()}".`}
                        </p>
                      </div>
                    </td>
                  </tr>
                )}

                {!loading &&
                  filteredCourses.map((course, index) => {
                    const trainerName =
                      course.trainerName || trainerNames[course.trainerId];

                    return (
                      <tr
                        key={course.courseId}
                        className="sc-row"
                        // first rows appear one after another; the rest come in together
                        style={{ animationDelay: `${Math.min(index, 12) * 40}ms` }}
                      >
                        <td>
                          <div className="sc-course-title">{course.title || "-"}</div>
                          <div className="sc-course-id">{course.courseId}</div>
                        </td>

                        <td>
                          <span
                            className={`sc-badge ${
                              course.courseType === "Retail"
                                ? "sc-type-retail"
                                : "sc-type-academic"
                            }`}
                          >
                            {course.courseType || "-"}
                          </span>
                        </td>

                        <td>{course.instituteName || course.productName || "-"}</td>

                        <td>
                          <div className="sc-trainer-name">
                            {trainerName || course.trainerId || "-"}
                          </div>
                          {trainerName && (
                            <div className="sc-course-id">{course.trainerId}</div>
                          )}
                        </td>

                        <td>
                          <span className={levelClass(course.level)}>
                            {course.level || "-"}
                          </span>
                        </td>

                        <td className="sc-nowrap">{formatDuration(course.duration)}</td>

                        <td className="sc-nowrap">{formatDate(course.startDate)}</td>

                        <td className="sc-nowrap">{formatDate(course.endDate)}</td>

                        <td className="sc-col-action">
                          <button
                            type="button"
                            className="sc-view-btn"
                            onClick={() => handleViewCourse(course.courseId)}
                          >
                            View
                            <ArrowRight size={14} />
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