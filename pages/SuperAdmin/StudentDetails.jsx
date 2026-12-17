import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, BookOpen, CheckCircle2, ClipboardCheck, Award } from "lucide-react";
import {
  superAdminApi,
  formatDate,
  errorMessage,
} from "../../src/services/superAdminApi";
import { normalizeDepartment } from "../../src/utils/certificateData";
import "./SuperAdmin.css";

const show = (value) =>
  value === undefined || value === null || value === "" ? "-" : value;

const initials = (name) =>
  String(name || "?")
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase();

const formatDuration = (duration) => {
  if (!duration || !duration.value) return "-";
  const unit = String(duration.unit || "").trim();
  const label = Number(duration.value) === 1 ? unit.replace(/s$/i, "") : unit;
  return `${duration.value} ${label}`.trim();
};

const statusBadge = (status) => {
  const value = String(status || "").toLowerCase();
  if (value.includes("complete")) return "sa-badge sa-badge-green";
  if (value.includes("progress") || value.includes("active") || value.includes("ongoing"))
    return "sa-badge sa-badge-blue";
  if (value.includes("upcoming") || value.includes("pending")) return "sa-badge sa-badge-amber";
  return "sa-badge";
};

export default function StudentDetails() {
  const { studentId } = useParams();
  const navigate = useNavigate();

  const [student, setStudent] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = async () => {
    try {
      setLoading(true);
      setError("");
      const data = await superAdminApi.getStudent(studentId);
      setStudent(data.student ? { ...data.student, courses: data.courses } : data);
    } catch (err) {
      console.error(err);
      setError(errorMessage(err, "Student details could not be loaded"));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, [studentId]);

  const courses = Array.isArray(student?.courses) ? student.courses : [];
  const completed = courses.filter((c) =>
    String(c.status || "").toLowerCase().includes("complete")
  ).length;
  const surveysDone = courses.filter((c) => c.surveyCompleted).length;
  const certificates = courses.filter(
    (c) => c.certificateIssued || c.certificateNumber || c.certificationNumber
  ).length;

  return (
    <div className="sa-page">
      <button
        type="button"
        className="sa-back"
        onClick={() => navigate("/super-admin/students")}
      >
        <ArrowLeft size={15} />
        Back to Admin Reports
      </button>

      {loading && (
        <div className="sa-card sa-card-pad">
          <i className="sa-skeleton sa-skeleton-lg" />
          <br />
          <i className="sa-skeleton" />
        </div>
      )}

      {!loading && error && (
        <div className="sa-card">
          <div className="sa-state">
            <p style={{ color: "#b42318" }}>{error}</p>
            <button type="button" className="sa-btn sa-btn-sm" onClick={load}>
              Try again
            </button>
          </div>
        </div>
      )}

      {!loading && !error && student && (
        <>
          {/* PROFILE */}
          <div className="sa-card sa-card-pad">
            <div className="sa-profile">
              <div className="sa-avatar">{initials(student.name)}</div>
              <div>
                <h3>{show(student.name)}</h3>
                <p>{show(student.studentId || studentId)}</p>
              </div>
            </div>

            <div className="sa-details">
              <div><span>Email</span>{show(student.email)}</div>
              <div><span>Phone</span>{show(student.phone)}</div>
              <div><span>USN</span>{show(student.usn)}</div>
              <div>
                <span>Institution</span>
                {show(student.instituteName || student.college || student.collegeName)}
              </div>
              <div><span>Department</span>{show(normalizeDepartment(student.department))}</div>
              <div><span>Joined</span>{formatDate(student.createdAt)}</div>
            </div>
          </div>

          {/* SUMMARY */}
          <div className="sa-stats">
            <div className="sa-stat">
              <div className="sa-stat-icon"><BookOpen size={20} /></div>
              <div><span>Courses</span><strong>{courses.length}</strong></div>
            </div>
            <div className="sa-stat sa-tone-green" style={{ animationDelay: "60ms" }}>
              <div className="sa-stat-icon"><CheckCircle2 size={20} /></div>
              <div><span>Completed</span><strong>{completed}</strong></div>
            </div>
            <div className="sa-stat sa-tone-blue" style={{ animationDelay: "120ms" }}>
              <div className="sa-stat-icon"><ClipboardCheck size={20} /></div>
              <div><span>Surveys done</span><strong>{surveysDone}</strong></div>
            </div>
            <div className="sa-stat sa-tone-purple" style={{ animationDelay: "180ms" }}>
              <div className="sa-stat-icon"><Award size={20} /></div>
              <div><span>Certificates</span><strong>{certificates}</strong></div>
            </div>
          </div>

          {/* COURSES */}
          <div className="sa-card">
            <div className="sa-card-pad" style={{ paddingBottom: 0 }}>
              <p className="sa-card-title" style={{ marginBottom: 0 }}>
                Enrolled courses
              </p>
            </div>

            <div className="sa-table-wrap">
              <table className="sa-table">
                <thead>
                  <tr>
                    <th>Course</th>
                    <th>Type</th>
                    <th>Duration</th>
                    <th>Start Date</th>
                    <th>End Date</th>
                    <th>Status</th>
                    <th>Survey</th>
                    <th>Certificate</th>
                  </tr>
                </thead>
                <tbody>
                  {courses.length === 0 && (
                    <tr>
                      <td colSpan="8">
                        <div className="sa-state">
                          <BookOpen size={28} />
                          <p>This student is not enrolled in any course.</p>
                        </div>
                      </td>
                    </tr>
                  )}

                  {courses.map((course, index) => {
                    const hasCert =
                      course.certificateIssued ||
                      course.certificateNumber ||
                      course.certificationNumber;

                    return (
                      <tr
                        key={course.courseId || index}
                        className="sa-row"
                        style={{ animationDelay: `${Math.min(index, 12) * 40}ms` }}
                      >
                        <td>
                          <div className="sa-strong">{show(course.title)}</div>
                          <div className="sa-sub">{course.courseId}</div>
                        </td>
                        <td>{show(course.courseType)}</td>
                        <td className="sa-nowrap">{formatDuration(course.duration)}</td>
                        <td className="sa-nowrap">{formatDate(course.startDate)}</td>
                        <td className="sa-nowrap">{formatDate(course.endDate)}</td>
                        <td>
                          <span className={statusBadge(course.status)}>
                            {show(course.status)}
                          </span>
                        </td>
                        <td>
                          <span
                            className={`sa-badge ${
                              course.surveyCompleted ? "sa-badge-green" : "sa-badge-amber"
                            }`}
                          >
                            {course.surveyCompleted ? "Done" : "Pending"}
                          </span>
                        </td>
                        <td>
                          <span className={`sa-badge ${hasCert ? "sa-badge-green" : ""}`}>
                            {hasCert ? "Issued" : "Not yet"}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  );
}