// pages/Admin/StudentsList.jsx
//
// Students List: pick a trainer (by name / Trainer ID) and see EVERY student the admin
// uploaded (Excel) into that trainer's courses: name, USN, course, institute and the
// certificate status ("Certificate issued" with the issue date, or "In progress").
//
// Backend: GET /admin/trainers  and  GET /admin/trainers/:trainerId/students
//
// The Super Admin uses the same page for one admin (SuperAdminStudentsList.jsx) by
// passing loadTrainers / studentsPath / header props; the admin page passes nothing.

import { useEffect, useMemo, useState } from "react";
import api from "../../src/services/api";
import "./EvaluationReport.css"; // same look (and Inter font) as the Evaluation Report
import "./StudentsList.css";

const ALL = "__all__";

const show = (value) =>
  value === undefined || value === null || value === "" ? "-" : value;

// "2026-12-20T00:00:00.000Z" -> "20 Dec 2026"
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

const STATUS_CLASS = {
  "Certificate issued": "sl-badge sl-badge-done",
  "In progress": "sl-badge sl-badge-progress",
  Dropped: "sl-badge sl-badge-dropped",
};

const defaultLoadTrainers = async () => {
  const res = await api.get("/admin/trainers");
  return res?.data?.data || [];
};

const defaultStudentsPath = (trainerId) => `/admin/trainers/${trainerId}/students`;

export default function StudentsList({
  loadTrainers = defaultLoadTrainers,
  studentsPath = defaultStudentsPath,
  header = null, // the Super Admin page shows its own title + admin picker here
}) {
  const [trainers, setTrainers] = useState([]);
  const [trainersLoading, setTrainersLoading] = useState(true);
  const [trainersError, setTrainersError] = useState("");

  const [trainerId, setTrainerId] = useState("");
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const [search, setSearch] = useState("");
  const [courseFilter, setCourseFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");

  // ---------- trainers for the dropdown ----------
  useEffect(() => {
    const fetchTrainers = async () => {
      try {
        const list = [...((await loadTrainers()) || [])].sort((a, b) =>
          String(a.name || "").localeCompare(String(b.name || ""))
        );
        setTrainers(list);
      } catch (err) {
        console.error(err);
        setTrainersError(err?.response?.data?.message || "Unable to load trainers.");
      } finally {
        setTrainersLoading(false);
      }
    };
    fetchTrainers();
  }, []);

  // ---------- students with certificates for the chosen trainer ----------
  useEffect(() => {
    if (!trainerId) {
      setRows([]);
      return undefined;
    }

    let cancelled = false;
    const chosen = trainerId === ALL ? trainers : trainers.filter((t) => t.trainerId === trainerId);

    const load = async () => {
      setLoading(true);
      setError("");
      setRows([]);
      setSearch("");
      setCourseFilter("");
      setStatusFilter("");

      const results = await Promise.allSettled(
        chosen.map((t) => api.get(studentsPath(t.trainerId)))
      );
      if (cancelled) return;

      const list = [];
      let failed = 0;

      results.forEach((result, i) => {
        if (result.status !== "fulfilled") {
          failed += 1;
          return;
        }
        const data = result.value?.data?.data;
        const trainerName = data?.trainer?.name || chosen[i].name;

        (data?.students || []).forEach((s) => {
          list.push({
            key: `${s.courseId}-${s.studentId}`,
            studentId: s.studentId,
            name: s.name,
            email: s.email,
            usn: s.usn,
            courseId: s.courseId,
            courseTitle: s.courseTitle,
            institute: s.institute,
            trainerId: chosen[i].trainerId,
            trainerName,
            status: s.certificateStatus,
            issued: s.certificateIssued,
            issuedOn: s.issuedOn,
          });
        });
      });

      // course by course, then by student name
      list.sort(
        (a, b) =>
          String(a.courseTitle || "").localeCompare(String(b.courseTitle || "")) ||
          String(a.name || "").localeCompare(String(b.name || ""))
      );

      setRows(list);
      if (failed > 0) {
        setError(
          failed === results.length
            ? "The students list could not be loaded. Please try again."
            : `Some trainers could not be loaded (${failed}). The list may be incomplete.`
        );
      }
      setLoading(false);
    };

    load();
    return () => {
      cancelled = true;
    };
  }, [trainerId, trainers]);

  // ---------- filters ----------
  const courseOptions = useMemo(() => {
    const seen = new Map();
    rows.forEach((r) => {
      if (!seen.has(r.courseId)) seen.set(r.courseId, `${r.courseTitle || "-"} (${r.courseId})`);
    });
    return [...seen.entries()];
  }, [rows]);

  const visibleRows = useMemo(() => {
    const q = search.trim().toLowerCase();
    return rows.filter(
      (r) =>
        (!courseFilter || r.courseId === courseFilter) &&
        (!statusFilter || r.status === statusFilter) &&
        (!q ||
          [r.name, r.email, r.usn, r.courseTitle, r.courseId, r.institute, r.trainerName]
            .filter(Boolean)
            .join(" ")
            .toLowerCase()
            .includes(q))
    );
  }, [rows, search, courseFilter, statusFilter]);

  const showTrainerColumn = trainerId === ALL;
  const columnCount = showTrainerColumn ? 8 : 7;
  const issuedCount = visibleRows.filter((r) => r.issued).length;
  const inProgressCount = visibleRows.length - issuedCount;

  // ---------- download as Excel-friendly CSV ----------
  const downloadCsv = () => {
    const header = ["Student Name", "Email", "USN", "Course", "Course ID", "Institute", "Trainer", "Certificate Status", "Certificate Issued On"];
    const escape = (v) => `"${String(v ?? "").replace(/"/g, '""')}"`;
    const lines = [
      header.map(escape).join(","),
      ...visibleRows.map((r) =>
        [r.name, r.email, r.usn, r.courseTitle, r.courseId, r.institute, r.trainerName, r.status, r.issued ? formatDate(r.issuedOn) : ""]
          .map(escape)
          .join(",")
      ),
    ];
    const blob = new Blob(["\ufeff" + lines.join("\r\n")], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    const who =
      trainerId === ALL
        ? "All-trainers"
        : (trainers.find((t) => t.trainerId === trainerId)?.name || trainerId).replace(/[^\w-]+/g, "-");
    link.href = url;
    link.download = `Students-${who}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  // ---------- page ----------
  return (
    <div className="eval-page">
      <div className="eval-content">
        {header || (
          <>
            <h1 className="eval-title">Students List</h1>
            <p className="eval-subtitle">
              Choose a trainer to see every student uploaded to that trainer's
              courses and whether their certificate is issued or still in progress
            </p>
          </>
        )}

        <div className="eval-search-form sl-picker">
          <select
            className="eval-select eval-trainer-select"
            value={trainerId}
            onChange={(e) => setTrainerId(e.target.value)}
            disabled={trainersLoading || trainers.length === 0}
            aria-label="Trainer"
          >
            <option value="">
              {trainersLoading
                ? "Loading trainers..."
                : trainers.length === 0
                ? "No trainers yet - add one on the Add Trainer page"
                : `Select a trainer (${trainers.length})`}
            </option>
            {trainers.length > 1 && <option value={ALL}>All trainers</option>}
            {trainers.map((trainer) => (
              <option key={trainer.trainerId} value={trainer.trainerId}>
                {show(trainer.name)} ({trainer.trainerId})
              </option>
            ))}
          </select>
        </div>

        {trainersError && <p className="eval-error">{trainersError}</p>}

        {trainerId && (
          <>
            {/* SUMMARY */}
            <div className="eval-stats">
              <div className="eval-stat">
                <span>Students</span>
                <strong>{loading ? "…" : visibleRows.length}</strong>
              </div>
              <div className="eval-stat">
                <span>Certificates issued</span>
                <strong>{loading ? "…" : issuedCount}</strong>
              </div>
              <div className="eval-stat">
                <span>In progress</span>
                <strong>{loading ? "…" : inProgressCount}</strong>
              </div>
              <div className="eval-stat">
                <span>Trainer</span>
                <strong className="sl-stat-text">
                  {trainerId === ALL
                    ? "All trainers"
                    : show(trainers.find((t) => t.trainerId === trainerId)?.name)}
                </strong>
              </div>
            </div>

            <div className="eval-card">
              <div className="sl-toolbar">
                <input
                  type="text"
                  className="eval-search"
                  placeholder="Search by student, email, USN, course or institute"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />

                <select
                  className="eval-select sl-course-select"
                  value={courseFilter}
                  onChange={(e) => setCourseFilter(e.target.value)}
                  disabled={courseOptions.length === 0}
                >
                  <option value="">All courses</option>
                  {courseOptions.map(([id, label]) => (
                    <option key={id} value={id}>
                      {label}
                    </option>
                  ))}
                </select>

                <select
                  className="eval-select sl-status-select"
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                  disabled={rows.length === 0}
                >
                  <option value="">All statuses</option>
                  <option value="Certificate issued">Certificate issued</option>
                  <option value="In progress">In progress</option>
                  <option value="Dropped">Dropped</option>
                </select>

                <button
                  type="button"
                  className="eval-btn"
                  onClick={downloadCsv}
                  disabled={loading || visibleRows.length === 0}
                >
                  Download list
                </button>
              </div>

              {error && <p className="eval-error">{error}</p>}

              <div className="eval-table-wrap">
                <table className="eval-table sl-table">
                  <thead>
                    <tr>
                      <th>#</th>
                      <th>Student</th>
                      <th>USN</th>
                      <th>Course</th>
                      <th>Institute</th>
                      {showTrainerColumn && <th>Trainer</th>}
                      <th>Certificate</th>
                      <th>Issued On</th>
                    </tr>
                  </thead>
                  <tbody>
                    {loading && (
                      <tr>
                        <td colSpan={columnCount} className="eval-empty">
                          Loading students...
                        </td>
                      </tr>
                    )}

                    {!loading && visibleRows.length === 0 && (
                      <tr>
                        <td colSpan={columnCount} className="eval-empty">
                          {rows.length === 0
                            ? "No students uploaded to this trainer's courses yet."
                            : "No students match these filters."}
                        </td>
                      </tr>
                    )}

                    {!loading &&
                      visibleRows.map((r, index) => (
                        <tr key={r.key}>
                          <td>{index + 1}</td>
                          <td>
                            {show(r.name)}
                            <br />
                            <small>{r.email || r.studentId}</small>
                          </td>
                          <td>{show(r.usn)}</td>
                          <td>
                            {show(r.courseTitle)}
                            <br />
                            <small>{r.courseId}</small>
                          </td>
                          <td>{show(r.institute)}</td>
                          {showTrainerColumn && (
                            <td>
                              {show(r.trainerName)}
                              <br />
                              <small>{r.trainerId}</small>
                            </td>
                          )}
                          <td>
                            <span className={STATUS_CLASS[r.status] || "sl-badge"}>
                              {r.issued ? "✓ " : ""}
                              {show(r.status)}
                            </span>
                          </td>
                          <td>{r.issued ? formatDate(r.issuedOn) : "-"}</td>
                        </tr>
                      ))}
                  </tbody>
                </table>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}