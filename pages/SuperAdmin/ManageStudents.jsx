// pages/SuperAdmin/ManageStudents.jsx
//
// "Admin Reports" (was "Manage Students").
// The Super Admin picks ONE admin and sees only that admin's data:
//   - Trainers & courses : each trainer, the courses they take, students / certificates / feedback per course,
//                          and a "Download certificates" PDF of that trainer's students
//   - Students           : the students that admin added, their courses, trainer and completion
//   - Feedback           : the students' feedback for a trainer (same as the admin's Evaluation Report)
//
// Backend: /superadmin/admins/:adminId/overview, /students, /trainers/:trainerId/feedback, /trainers/:trainerId/certificates

import { useEffect, useMemo, useState } from "react";
import html2canvas from "html2canvas";
import { jsPDF } from "jspdf";
import api from "../../src/services/api";
import Certificate from "../../components/Student/Certificate";
import "./AdminReports.css";

/* ---------------- small helpers ---------------- */

const show = (value) =>
  value === undefined || value === null || value === "" ? "-" : value;

const formatDate = (value) =>
  value
    ? new Date(value).toLocaleDateString("en-GB", {
        day: "2-digit",
        month: "short",
        year: "numeric",
      })
    : "-";

const formatDuration = (duration) =>
  duration && duration.value
    ? `${duration.value} ${duration.unit || ""}`.trim()
    : "-";

const errorText = (err, fallback) =>
  err?.response?.data?.message || fallback;

const TABS = [
  { key: "trainers", label: "Trainers & courses" },
  { key: "students", label: "Students" },
  { key: "feedback", label: "Feedback" },
];

/* ---------------- feedback question block ---------------- */

function QuestionStats({ question }) {
  const entries = Object.entries(question.distribution || {});
  const hasAverage =
    question.averageRating !== null && question.averageRating !== undefined;

  return (
    <div className="ar-question">
      <p className="ar-question-text">{question.text}</p>

      {hasAverage && (
        <p className="ar-rating">
          Average rating: <strong>{question.averageRating}</strong> / 5 (
          {question.responseCount} answers)
        </p>
      )}

      {question.type === "text" ? (
        entries.length === 0 ? (
          <p className="ar-muted">No comments</p>
        ) : (
          <ul className="ar-comments">
            {entries.map(([text, count]) => (
              <li key={text}>
                “{text}”{count > 1 ? ` (x${count})` : ""}
              </li>
            ))}
          </ul>
        )
      ) : (
        entries.length > 0 && (
          <p className="ar-distribution">
            {entries.map(([answer, count]) => `${answer}: ${count}`).join("   |   ")}
          </p>
        )
      )}
    </div>
  );
}

/* ---------------- page ---------------- */

export default function ManageStudents() {
  // admins for the picker
  const [admins, setAdmins] = useState([]);
  const [adminsLoading, setAdminsLoading] = useState(true);
  const [adminsError, setAdminsError] = useState("");
  const [adminId, setAdminId] = useState("");

  // the chosen admin's data
  const [overview, setOverview] = useState(null);
  const [overviewLoading, setOverviewLoading] = useState(false);
  const [overviewError, setOverviewError] = useState("");
  const [tab, setTab] = useState("trainers");

  // students tab
  const [students, setStudents] = useState([]);
  const [studentsTotal, setStudentsTotal] = useState(0);
  const [studentsLoading, setStudentsLoading] = useState(false);
  const [studentsError, setStudentsError] = useState("");
  const [studentSearch, setStudentSearch] = useState("");
  const [appliedSearch, setAppliedSearch] = useState("");
  const [studentTrainer, setStudentTrainer] = useState("");
  const [studentCourse, setStudentCourse] = useState("");
  const [studentPage, setStudentPage] = useState(1);
  const [studentPages, setStudentPages] = useState(1);

  // feedback tab
  const [feedbackTrainer, setFeedbackTrainer] = useState("");
  const [feedbackCourse, setFeedbackCourse] = useState("");
  const [feedback, setFeedback] = useState(null);
  const [feedbackLoading, setFeedbackLoading] = useState(false);
  const [feedbackError, setFeedbackError] = useState("");

  // certificates PDF
  const [printItems, setPrintItems] = useState([]);
  const [printTrainer, setPrintTrainer] = useState(null);
  const [progress, setProgress] = useState(null);
  const [downloadMessage, setDownloadMessage] = useState("");
  const [downloadError, setDownloadError] = useState("");

  /* ---------- load admins once ---------- */
  useEffect(() => {
    const loadAdmins = async () => {
      try {
        const res = await api.get("/superadmin/admins", { params: { limit: 100 } });
        const list = res?.data?.data || [];
        setAdmins(list);
        if (list.length > 0) setAdminId(list[0].adminId);
      } catch (err) {
        console.error(err);
        setAdminsError(errorText(err, "Unable to load admins."));
      } finally {
        setAdminsLoading(false);
      }
    };
    loadAdmins();
  }, []);

  /* ---------- load the chosen admin's overview ---------- */
  useEffect(() => {
    if (!adminId) return undefined;
    let cancelled = false;

    setOverview(null);
    setOverviewError("");
    setOverviewLoading(true);
    setStudentSearch("");
    setAppliedSearch("");
    setStudentTrainer("");
    setStudentCourse("");
    setStudentPage(1);
    setFeedbackTrainer("");
    setFeedbackCourse("");
    setFeedback(null);
    setDownloadMessage("");
    setDownloadError("");

    api
      .get(`/superadmin/admins/${adminId}/overview`)
      .then((res) => {
        if (cancelled) return;
        const data = res?.data?.data || null;
        setOverview(data);
        if (data?.trainers?.length) setFeedbackTrainer(data.trainers[0].trainerId);
      })
      .catch((err) => {
        if (!cancelled) setOverviewError(errorText(err, "Unable to load this admin's data."));
      })
      .finally(() => {
        if (!cancelled) setOverviewLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [adminId]);

  /* ---------- students list ---------- */
  useEffect(() => {
    if (!adminId || tab !== "students") return undefined;
    let cancelled = false;

    setStudentsLoading(true);
    setStudentsError("");

    api
      .get(`/superadmin/admins/${adminId}/students`, {
        params: {
          page: studentPage,
          limit: 20,
          search: appliedSearch || undefined,
          trainerId: studentTrainer || undefined,
          courseId: studentCourse || undefined,
        },
      })
      .then((res) => {
        if (cancelled) return;
        setStudents(res?.data?.data || []);
        setStudentsTotal(res?.data?.pagination?.total || 0);
        setStudentPages(res?.data?.pagination?.totalPages || 1);
      })
      .catch((err) => {
        if (!cancelled) setStudentsError(errorText(err, "Unable to load students."));
      })
      .finally(() => {
        if (!cancelled) setStudentsLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [adminId, tab, appliedSearch, studentTrainer, studentCourse, studentPage]);

  /* ---------- feedback for one trainer ---------- */
  useEffect(() => {
    if (!adminId || tab !== "feedback" || !feedbackTrainer) return undefined;
    let cancelled = false;

    setFeedbackLoading(true);
    setFeedbackError("");
    setFeedback(null);

    api
      .get(`/superadmin/admins/${adminId}/trainers/${feedbackTrainer}/feedback`, {
        params: { courseId: feedbackCourse || undefined },
      })
      .then((res) => {
        if (!cancelled) setFeedback(res?.data?.data || null);
      })
      .catch((err) => {
        if (!cancelled) setFeedbackError(errorText(err, "Unable to load feedback."));
      })
      .finally(() => {
        if (!cancelled) setFeedbackLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [adminId, tab, feedbackTrainer, feedbackCourse]);

  /* ---------- certificates PDF for one trainer ---------- */
  const handleDownloadCertificates = async (trainer) => {
    setDownloadMessage("");
    setDownloadError("");
    setPrintTrainer(trainer);

    try {
      const res = await api.get(
        `/superadmin/admins/${adminId}/trainers/${trainer.trainerId}/certificates`
      );
      const data = res?.data?.data;
      const items = [];

      (data?.courses || []).forEach((course) => {
        (course.students || []).forEach((student) => {
          items.push({
            key: `${course.courseId}-${student.studentId || student.usn || student.name}`,
            course: {
              courseId: course.courseId,
              title: course.title,
              instituteName: course.instituteName,
              duration: course.duration,
              startDate: course.startDate,
              endDate: course.endDate,
              courseDepartment: course.department,
              studentDepartment: student.department, // printed as typed in the Excel sheet
              partnerLogo: course.partnerLogo,
              studentName: student.name || "-",
              usn: student.usn,
            },
          });
        });
      });

      if (items.length === 0) {
        setPrintTrainer(null);
        setDownloadError(`${trainer.name || "This trainer"} has no students with a certificate yet.`);
        return;
      }

      setPrintItems(items);
    } catch (err) {
      console.error(err);
      setPrintTrainer(null);
      setDownloadError(errorText(err, "Certificates could not be loaded."));
    }
  };

  // Once the certificates are drawn off-screen: picture of each one -> one PDF
  useEffect(() => {
    if (printItems.length === 0) return undefined;
    let cancelled = false;

    const run = async () => {
      try {
        const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

        for (let i = 0; i < 60; i += 1) {
          const pages = Array.from(document.querySelectorAll(".ar-bulk-certs > *"));
          const ready =
            pages.length === printItems.length &&
            pages.every((page) => page.querySelector('[class*="cert-container"]'));
          if (ready) break;
          await wait(100);
        }

        const images = Array.from(document.querySelectorAll(".ar-bulk-certs img"));
        await Promise.all(
          images.map((img) =>
            img.complete
              ? null
              : new Promise((resolve) => {
                  img.onload = resolve;
                  img.onerror = resolve;
                })
          )
        );
        if (document.fonts && document.fonts.ready) await document.fonts.ready;

        const pages = Array.from(document.querySelectorAll(".ar-bulk-certs > *"));
        const pdf = new jsPDF({ orientation: "landscape", unit: "mm", format: "a4" });
        let added = 0;

        for (let i = 0; i < pages.length; i += 1) {
          if (cancelled) return;
          const target = pages[i].querySelector('[class*="cert-container"]');
          if (!target) continue;

          const canvas = await html2canvas(target, {
            scale: 2,
            useCORS: true,
            backgroundColor: "#ffffff",
            logging: false,
          });

          if (added > 0) pdf.addPage();
          pdf.addImage(canvas.toDataURL("image/jpeg", 0.92), "JPEG", 0, 0, 297, 210, undefined, "FAST");
          added += 1;
          setProgress({ done: i + 1, total: pages.length });
        }

        if (cancelled) return;
        const fileName = `Certificates-${printTrainer?.name || printTrainer?.trainerId || "trainer"}`
          .replace(/[^\w\- ]+/g, "")
          .trim();
        pdf.save(`${fileName || "Certificates"}.pdf`);
        setDownloadMessage(`Downloaded ${added} certificate${added === 1 ? "" : "s"} for ${printTrainer?.name || "the trainer"}.`);
      } catch (err) {
        console.error(err);
        if (!cancelled) setDownloadError("The PDF could not be created. Please try again.");
      } finally {
        if (!cancelled) {
          setPrintItems([]);
          setPrintTrainer(null);
          setProgress(null);
        }
      }
    };

    run();
    return () => {
      cancelled = true;
    };
  }, [printItems]);

  /* ---------- derived values ---------- */
  const selectedAdmin = admins.find((a) => a.adminId === adminId) || overview?.admin || null;
  const trainers = overview?.trainers || [];
  const allCourses = useMemo(
    () => [
      ...trainers.flatMap((t) => t.courses.map((c) => ({ ...c, trainerId: t.trainerId }))),
      ...(overview?.otherCourses || []),
    ],
    [overview]
  );
  const studentCourseOptions = studentTrainer
    ? allCourses.filter((c) => c.trainerId === studentTrainer)
    : allCourses;
  const feedbackCourseOptions = (trainers.find((t) => t.trainerId === feedbackTrainer)?.courses) || [];
  const isPrinting = printItems.length > 0 || Boolean(printTrainer);

  const openFeedback = (trainerId) => {
    setFeedbackTrainer(trainerId);
    setFeedbackCourse("");
    setTab("feedback");
  };

  const openStudents = (trainerId, courseId = "") => {
    setStudentTrainer(trainerId);
    setStudentCourse(courseId);
    setStudentPage(1);
    setTab("students");
  };

  /* ---------- render ---------- */
  return (
    <div className="ar-page">
      <div className="ar-head">
        <div>
          <h1 className="ar-title">Admin Reports</h1>
          <p className="ar-subtitle">
            Choose an admin to see their trainers, the courses each trainer takes,
            their students, feedback and certificates.
          </p>
        </div>

        <label className="ar-admin-picker">
          <span>Admin</span>
          <select
            className="ar-select"
            value={adminId}
            onChange={(e) => setAdminId(e.target.value)}
            disabled={adminsLoading || admins.length === 0}
          >
            {adminsLoading && <option value="">Loading admins...</option>}
            {!adminsLoading && admins.length === 0 && <option value="">No admins yet</option>}
            {admins.map((admin) => (
              <option key={admin.adminId} value={admin.adminId}>
                {show(admin.name)}
                {admin.organizationName ? ` — ${admin.organizationName}` : ""}
                {admin.isActive === false ? " (disabled)" : ""}
              </option>
            ))}
          </select>
        </label>
      </div>

      {adminsError && <p className="ar-error">{adminsError}</p>}
      {!adminsLoading && !adminsError && admins.length === 0 && (
        <div className="ar-card ar-empty">
          No admins yet. Create one in <strong>Manage Admins</strong> first.
        </div>
      )}

      {selectedAdmin && (
        <div className="ar-card ar-admin-card">
          <div className="ar-admin-avatar">{(selectedAdmin.name || "?").charAt(0).toUpperCase()}</div>
          <div className="ar-admin-info">
            <strong>{show(selectedAdmin.name)}</strong>
            <span>{show(selectedAdmin.email)}</span>
          </div>
          <div className="ar-admin-meta">
            <span>Workspace</span>
            {show(selectedAdmin.organizationName)}
          </div>
          <div className="ar-admin-meta">
            <span>Admin ID</span>
            {show(selectedAdmin.adminId)}
          </div>
          <span className={`ar-badge ${selectedAdmin.isActive === false ? "ar-badge-off" : "ar-badge-on"}`}>
            {selectedAdmin.isActive === false ? "Disabled" : "Active"}
          </span>
        </div>
      )}

      {overviewLoading && <p className="ar-muted">Loading this admin's data...</p>}
      {overviewError && <p className="ar-error">{overviewError}</p>}

      {overview && !overviewLoading && (
        <>
          {/* SUMMARY */}
          <div className="ar-stats">
            <div className="ar-stat"><span>Trainers</span><strong>{overview.summary.trainers}</strong></div>
            <div className="ar-stat"><span>Courses</span><strong>{overview.summary.courses}</strong></div>
            <div className="ar-stat"><span>Students</span><strong>{overview.summary.students}</strong></div>
            <div className="ar-stat"><span>Certificates</span><strong>{overview.summary.certificates}</strong></div>
            <div className="ar-stat"><span>Feedback</span><strong>{overview.summary.feedbackResponses}</strong></div>
          </div>

          {/* TABS */}
          <div className="ar-tabs" role="tablist">
            {TABS.map((t) => (
              <button
                key={t.key}
                type="button"
                role="tab"
                aria-selected={tab === t.key}
                className={`ar-tab ${tab === t.key ? "ar-tab-active" : ""}`}
                onClick={() => setTab(t.key)}
              >
                {t.label}
              </button>
            ))}
          </div>

          {downloadMessage && <p className="ar-success">{downloadMessage}</p>}
          {downloadError && <p className="ar-error">{downloadError}</p>}

          {/* ---------- TRAINERS & COURSES ---------- */}
          {tab === "trainers" && (
            <>
              {trainers.length === 0 && (
                <div className="ar-card ar-empty">This admin has not added any trainers yet.</div>
              )}

              {trainers.map((trainer) => (
                <div className="ar-card" key={trainer.trainerId}>
                  <div className="ar-trainer-head">
                    <div>
                      <h2 className="ar-trainer-name">{show(trainer.name)}</h2>
                      <p className="ar-trainer-sub">
                        {trainer.trainerId}
                        {trainer.specialization ? ` · ${trainer.specialization}` : ""}
                        {trainer.email ? ` · ${trainer.email}` : ""}
                        {trainer.phone ? ` · ${trainer.phone}` : ""}
                      </p>
                    </div>

                    <div className="ar-trainer-actions">
                      <button
                        type="button"
                        className="ar-btn-light"
                        onClick={() => openStudents(trainer.trainerId)}
                      >
                        Students ({trainer.totalStudents})
                      </button>
                      <button
                        type="button"
                        className="ar-btn-light"
                        onClick={() => openFeedback(trainer.trainerId)}
                      >
                        Feedback ({trainer.totalFeedback})
                      </button>
                      <button
                        type="button"
                        className="ar-btn"
                        disabled={isPrinting || trainer.totalCertificates === 0}
                        onClick={() => handleDownloadCertificates(trainer)}
                        title={
                          trainer.totalCertificates === 0
                            ? "No student has completed this trainer's courses yet"
                            : "One PDF with a certificate for every student who completed"
                        }
                      >
                        {printTrainer?.trainerId === trainer.trainerId
                          ? progress
                            ? `Preparing PDF... ${progress.done}/${progress.total}`
                            : "Preparing PDF..."
                          : `Download certificates (${trainer.totalCertificates})`}
                      </button>
                    </div>
                  </div>

                  {trainer.courses.length === 0 ? (
                    <p className="ar-muted ar-pad">This trainer has no courses yet.</p>
                  ) : (
                    <div className="ar-table-wrap">
                      <table className="ar-table">
                        <thead>
                          <tr>
                            <th>Course</th>
                            <th>Institution / Product</th>
                            <th>Start</th>
                            <th>End</th>
                            <th>Duration</th>
                            <th>Status</th>
                            <th>Students</th>
                            <th>Certificates</th>
                            <th>Feedback</th>
                          </tr>
                        </thead>
                        <tbody>
                          {trainer.courses.map((course) => (
                            <tr key={course.courseId}>
                              <td>
                                <button
                                  type="button"
                                  className="ar-link"
                                  onClick={() => openStudents(trainer.trainerId, course.courseId)}
                                >
                                  {show(course.title)}
                                </button>
                                <small>{course.courseId}</small>
                              </td>
                              <td>{show(course.instituteName || course.productName)}</td>
                              <td>{formatDate(course.startDate)}</td>
                              <td>{formatDate(course.endDate)}</td>
                              <td>{formatDuration(course.duration)}</td>
                              <td><span className="ar-status">{show(course.status)}</span></td>
                              <td>{course.enrolledStudents}</td>
                              <td>{course.completedStudents}</td>
                              <td>{course.feedbackResponses}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              ))}

              {overview.otherCourses?.length > 0 && (
                <div className="ar-card">
                  <h2 className="ar-trainer-name">Other courses</h2>
                  <p className="ar-trainer-sub">Courses whose trainer is not in this admin's trainer list.</p>
                  <div className="ar-table-wrap">
                    <table className="ar-table">
                      <thead>
                        <tr>
                          <th>Course</th>
                          <th>Trainer ID</th>
                          <th>Start</th>
                          <th>End</th>
                          <th>Students</th>
                          <th>Certificates</th>
                          <th>Feedback</th>
                        </tr>
                      </thead>
                      <tbody>
                        {overview.otherCourses.map((course) => (
                          <tr key={course.courseId}>
                            <td>{show(course.title)}<small>{course.courseId}</small></td>
                            <td>{show(course.trainerId)}</td>
                            <td>{formatDate(course.startDate)}</td>
                            <td>{formatDate(course.endDate)}</td>
                            <td>{course.enrolledStudents}</td>
                            <td>{course.completedStudents}</td>
                            <td>{course.feedbackResponses}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </>
          )}

          {/* ---------- STUDENTS ---------- */}
          {tab === "students" && (
            <div className="ar-card">
              <div className="ar-filters">
                <form
                  className="ar-search"
                  onSubmit={(e) => {
                    e.preventDefault();
                    setStudentPage(1);
                    setAppliedSearch(studentSearch.trim());
                  }}
                >
                  <input
                    type="text"
                    className="ar-input"
                    placeholder="Search by name, email, USN, department or ID..."
                    value={studentSearch}
                    onChange={(e) => {
                      setStudentSearch(e.target.value);
                      if (!e.target.value.trim()) {
                        setStudentPage(1);
                        setAppliedSearch("");
                      }
                    }}
                  />
                  <button type="submit" className="ar-btn">Search</button>
                </form>

                <select
                  className="ar-select"
                  value={studentTrainer}
                  onChange={(e) => {
                    setStudentTrainer(e.target.value);
                    setStudentCourse("");
                    setStudentPage(1);
                  }}
                >
                  <option value="">All trainers</option>
                  {trainers.map((t) => (
                    <option key={t.trainerId} value={t.trainerId}>{show(t.name)}</option>
                  ))}
                </select>

                <select
                  className="ar-select"
                  value={studentCourse}
                  onChange={(e) => {
                    setStudentCourse(e.target.value);
                    setStudentPage(1);
                  }}
                >
                  <option value="">All courses</option>
                  {studentCourseOptions.map((c) => (
                    <option key={c.courseId} value={c.courseId}>{c.title} ({c.courseId})</option>
                  ))}
                </select>
              </div>

              <p className="ar-muted ar-pad">
                {studentsLoading ? "Loading students..." : `${studentsTotal} student${studentsTotal === 1 ? "" : "s"}`}
              </p>
              {studentsError && <p className="ar-error ar-pad">{studentsError}</p>}

              <div className="ar-table-wrap">
                <table className="ar-table">
                  <thead>
                    <tr>
                      <th>Student</th>
                      <th>Email</th>
                      <th>USN</th>
                      <th>Department</th>
                      <th>Courses (trainer)</th>
                      <th>Joined</th>
                    </tr>
                  </thead>
                  <tbody>
                    {!studentsLoading && students.length === 0 ? (
                      <tr>
                        <td colSpan="6" className="ar-empty">
                          {appliedSearch || studentTrainer || studentCourse
                            ? "No students match these filters."
                            : "This admin has not added any students yet."}
                        </td>
                      </tr>
                    ) : (
                      students.map((student) => (
                        <tr key={student.studentId}>
                          <td>
                            <strong>{show(student.name)}</strong>
                            <small>{student.studentId}</small>
                          </td>
                          <td>{show(student.email)}</td>
                          <td>{show(student.usn)}</td>
                          <td>{show(student.department)}</td>
                          <td>
                            {student.courses.length === 0 ? (
                              "-"
                            ) : (
                              <div className="ar-chips">
                                {student.courses.map((c) => (
                                  <span
                                    key={c.courseId}
                                    className={`ar-chip ${c.completed ? "ar-chip-done" : ""}`}
                                    title={c.completed ? "Completed — has a certificate" : "Not completed yet"}
                                  >
                                    {c.completed ? "✓ " : ""}
                                    {show(c.title)}
                                    {c.trainerName ? ` · ${c.trainerName}` : ""}
                                  </span>
                                ))}
                              </div>
                            )}
                          </td>
                          <td>{formatDate(student.createdAt)}</td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>

              {studentPages > 1 && (
                <div className="ar-pager">
                  <button
                    type="button"
                    className="ar-btn-light"
                    disabled={studentPage <= 1 || studentsLoading}
                    onClick={() => setStudentPage((p) => p - 1)}
                  >
                    Previous
                  </button>
                  <span>Page {studentPage} of {studentPages}</span>
                  <button
                    type="button"
                    className="ar-btn-light"
                    disabled={studentPage >= studentPages || studentsLoading}
                    onClick={() => setStudentPage((p) => p + 1)}
                  >
                    Next
                  </button>
                </div>
              )}
            </div>
          )}

          {/* ---------- FEEDBACK ---------- */}
          {tab === "feedback" && (
            <div className="ar-card">
              {trainers.length === 0 ? (
                <p className="ar-empty">This admin has no trainers, so there is no feedback yet.</p>
              ) : (
                <>
                  <div className="ar-filters">
                    <select
                      className="ar-select"
                      value={feedbackTrainer}
                      onChange={(e) => {
                        setFeedbackTrainer(e.target.value);
                        setFeedbackCourse("");
                      }}
                    >
                      {trainers.map((t) => (
                        <option key={t.trainerId} value={t.trainerId}>{show(t.name)} ({t.trainerId})</option>
                      ))}
                    </select>

                    <select
                      className="ar-select"
                      value={feedbackCourse}
                      onChange={(e) => setFeedbackCourse(e.target.value)}
                    >
                      <option value="">All courses</option>
                      {feedbackCourseOptions.map((c) => (
                        <option key={c.courseId} value={c.courseId}>{c.title} ({c.courseId})</option>
                      ))}
                    </select>
                  </div>

                  {feedbackLoading && <p className="ar-muted ar-pad">Loading feedback...</p>}
                  {feedbackError && <p className="ar-error ar-pad">{feedbackError}</p>}

                  {feedback && !feedbackLoading && (
                    <div className="ar-pad">
                      <div className="ar-stats ar-stats-small">
                        <div className="ar-stat"><span>Responses</span><strong>{feedback.summary.totalResponses}</strong></div>
                        <div className="ar-stat">
                          <span>Average rating</span>
                          <strong>{feedback.summary.averageRating === null ? "-" : `${feedback.summary.averageRating} / 5`}</strong>
                        </div>
                        <div className="ar-stat"><span>Courses with feedback</span><strong>{feedback.summary.coursesWithResponses}</strong></div>
                      </div>

                      {feedback.courseReports.length === 0 && <p className="ar-muted">No feedback yet.</p>}

                      {feedback.courseReports.map((report) => (
                        <div className="ar-feedback-course" key={report.course.courseId}>
                          <h3>
                            {show(report.course.title)}{" "}
                            <small>({report.course.courseId}) - {report.responseCount} response(s)</small>
                          </h3>
                          {report.responseCount === 0 ? (
                            <p className="ar-muted">No feedback yet for this course.</p>
                          ) : (
                            report.questions.map((question) => (
                              <QuestionStats key={question.questionId} question={question} />
                            ))
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </>
              )}
            </div>
          )}
        </>
      )}

      {/* Certificates for the PDF: drawn off-screen, photographed, then removed */}
      {printItems.length > 0 && (
        <div className="ar-bulk-certs" aria-hidden="true">
          {printItems.map(({ key, course }) => (
            <Certificate key={key} course={course} autoPrint={false} />
          ))}
        </div>
      )}
    </div>
  );
}