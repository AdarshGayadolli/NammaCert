import { useEffect, useState } from "react";
import html2canvas from "html2canvas";
import { jsPDF } from "jspdf";
import api from "../../src/services/api";
import Certificate from "../../components/Student/Certificate";
// import Civil_Certificate from "../../components/Student/Civil_Certificate";
// import Mechanical_Certificate from "../../components/Student/Mechanical_Certificate";
import { normalizeDepartment } from "../../src/utils/certificateData";
import "./EvaluationReport.css";

const show = (value) =>
  value === undefined || value === null || value === "" ? "-" : value;

// "2026-12-01T00:00:00.000Z" -> "01 Dec 2026" (same format as Search Courses)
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

// { value: 40, unit: "Hours" } -> "40 Hours"
const formatHours = (duration) =>
  duration && duration.value
    ? `${duration.value} ${duration.unit || ""}`.trim()
    : "-";

// Same rule as the student's Finished Courses page: the design follows the course department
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

// Average of the rating questions of one course (weighted by number of answers)
const courseAverage = (report) => {
  let total = 0;
  let count = 0;

  (report?.questions || []).forEach((question) => {
    if (question.averageRating !== null && question.averageRating !== undefined) {
      total += question.averageRating * question.responseCount;
      count += question.responseCount;
    }
  });

  return count ? Math.round((total / count) * 100) / 100 : null;
};

const errorText = (result, fallback) =>
  result?.reason?.response?.data?.message || fallback;

function QuestionStats({ question }) {
  const entries = Object.entries(question.distribution || {});
  const hasAverage =
    question.averageRating !== null && question.averageRating !== undefined;

  return (
    <div className="eval-question">
      <p className="eval-question-text">{question.text}</p>

      {hasAverage && (
        <p className="eval-rating">
          Average rating: <strong>{question.averageRating}</strong> / 5 (
          {question.responseCount} answers)
        </p>
      )}

      {question.type === "text" ? (
        entries.length === 0 ? (
          <p className="eval-muted">No comments</p>
        ) : (
          <ul className="eval-comments">
            {entries.map(([text, count]) => (
              <li key={text}>
                “{text}”{count > 1 ? ` (x${count})` : ""}
              </li>
            ))}
          </ul>
        )
      ) : (
        entries.length > 0 && (
          <p className="eval-distribution">
            {entries.map(([answer, count]) => `${answer}: ${count}`).join("   |   ")}
          </p>
        )
      )}
    </div>
  );
}

export default function EvaluationReport() {
  const [trainers, setTrainers] = useState([]);
  const [trainersLoading, setTrainersLoading] = useState(true);
  const [trainersError, setTrainersError] = useState("");

  const [searchText, setSearchText] = useState("");
  const [message, setMessage] = useState("");
  const [matches, setMatches] = useState([]);

  const [selected, setSelected] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [feedback, setFeedback] = useState(null);
  const [feedbackError, setFeedbackError] = useState("");
  const [courses, setCourses] = useState([]);
  const [coursesError, setCoursesError] = useState("");
  const [certData, setCertData] = useState(null);
  const [certError, setCertError] = useState("");

  const [printItems, setPrintItems] = useState([]);
  const [progress, setProgress] = useState(null);
  const [downloadMessage, setDownloadMessage] = useState("");
  const [downloadError, setDownloadError] = useState("");

  // Filters for the certificates PDF ("" = all)
  const [filterCourse, setFilterCourse] = useState("");
  const [filterDepartment, setFilterDepartment] = useState("");
  const [filterInstitution, setFilterInstitution] = useState("");

  // Filters for the "Courses handled" table and the "Feedback from students" list ("" = all)
  const [coursesFilterCourse, setCoursesFilterCourse] = useState("");
  const [coursesFilterInstitution, setCoursesFilterInstitution] = useState("");
  const [feedbackFilterCourse, setFeedbackFilterCourse] = useState("");

  // ---------- load the trainer list once ----------
  useEffect(() => {
    const loadTrainers = async () => {
      try {
        const res = await api.get("/admin/trainers");
        setTrainers(res?.data?.data || []);
      } catch (err) {
        console.error(err);
        setTrainersError(
          err?.response?.data?.message || "Unable to load trainers."
        );
      } finally {
        setTrainersLoading(false);
      }
    };

    loadTrainers();
  }, []);

  // ---------- search by trainer name or Trainer ID ----------
  const handleSearch = (e) => {
    e.preventDefault();

    const text = searchText.trim();
    const q = text.toLowerCase();

    setSelected(null);
    setMatches([]);
    setMessage("");

    if (!q) {
      setMessage("Enter a trainer name or Trainer ID.");
      return;
    }

    const exactId = trainers.filter(
      (trainer) => String(trainer.trainerId || "").toLowerCase() === q
    );

    const list = exactId.length
      ? exactId
      : trainers.filter((trainer) =>
          `${trainer.name || ""} ${trainer.trainerId || ""}`
            .toLowerCase()
            .includes(q)
        );

    if (list.length === 0) {
      setMessage(`No trainer found for "${text}".`);
      return;
    }

    if (list.length === 1) {
      selectTrainer(list[0]);
      return;
    }

    setMatches(list); // several trainers match: let the admin pick one
  };

  // ---------- choose a trainer from the dropdown ----------
  // Every trainer added on the Add Trainer page is listed; picking one loads the report.
  const handleTrainerChange = (e) => {
    const trainerId = e.target.value;
    setMessage("");
    setMatches([]);

    if (!trainerId) {
      setSelected(null);
      return;
    }

    const trainer = trainers.find((t) => t.trainerId === trainerId);
    if (trainer) selectTrainer(trainer);
  };

  // Trainers in A-Z order for the dropdown
  const sortedTrainers = [...trainers].sort((a, b) =>
    String(a.name || "").localeCompare(String(b.name || ""))
  );

  // ---------- load feedback, courses and certificates of one trainer ----------
  const selectTrainer = async (trainer) => {
    setSelected(trainer);
    setMatches([]);
    setMessage("");
    setDetailLoading(true);
    setFeedback(null);
    setFeedbackError("");
    setCourses([]);
    setCoursesError("");
    setCertData(null);
    setCertError("");
    setFilterCourse("");
    setFilterDepartment("");
    setFilterInstitution("");
    setCoursesFilterCourse("");
    setCoursesFilterInstitution("");
    setFeedbackFilterCourse("");
    setDownloadMessage("");
    setDownloadError("");

    const [feedbackRes, coursesRes, certRes] = await Promise.allSettled([
      api.get(`/admin/surveys/trainers/${trainer.trainerId}/report`),
      api.get("/admin/courses", {
        params: { trainer: trainer.trainerId, limit: 100 },
      }),
      api.get(`/admin/trainers/${trainer.trainerId}/certificates`),
    ]);

    if (feedbackRes.status === "fulfilled") {
      setFeedback(feedbackRes.value?.data?.data || null);
    } else {
      setFeedbackError(errorText(feedbackRes, "Feedback could not be loaded."));
    }

    if (coursesRes.status === "fulfilled") {
      setCourses(coursesRes.value?.data?.data || []);
    } else {
      setCoursesError(errorText(coursesRes, "Courses could not be loaded."));
    }

    if (certRes.status === "fulfilled") {
      setCertData(certRes.value?.data?.data || null);
    } else if (certRes.reason?.response?.status === 404) {
      setCertError(
        "The certificate list is not available on the server yet (it needs GET /admin/trainers/:trainerId/certificates)."
      );
    } else {
      setCertError(errorText(certRes, "Certificates could not be loaded."));
    }

    setDetailLoading(false);
  };

  // ---------- one row per course ----------
  const feedbackByCourse = new Map(
    (feedback?.courseReports || []).map((report) => [report.course.courseId, report])
  );
  const certByCourse = new Map(
    (certData?.courses || []).map((course) => [course.courseId, course])
  );

  const rows = courses.map((course) => {
    const report = feedbackByCourse.get(course.courseId);
    const certCourse = certByCourse.get(course.courseId);

    const certificates = certCourse
      ? certCourse.certificateCount ?? (certCourse.students || []).length
      : report
      ? report.responseCount // students who completed the course (survey done)
      : null;

    return {
      course,
      feedbackCount: report ? report.responseCount : null,
      average: courseAverage(report),
      certificates,
    };
  });

  const totalCertificates = rows.some((row) => row.certificates !== null)
    ? rows.reduce((sum, row) => sum + (row.certificates || 0), 0)
    : null;

  // "Courses handled" filters
  const rowCourseOptions = rows.map(({ course }) => ({
    value: course.courseId,
    label: `${course.title} (${course.courseId})`,
  }));

  const rowInstitutionOptions = [
    ...new Set(rows.map(({ course }) => course.instituteName).filter(Boolean)),
  ].sort();

  const visibleRows = rows.filter(
    ({ course }) =>
      (!coursesFilterCourse || course.courseId === coursesFilterCourse) &&
      (!coursesFilterInstitution || course.instituteName === coursesFilterInstitution)
  );

  // "Feedback from students" filter
  const feedbackReports = feedback?.courseReports || [];

  const visibleFeedbackReports = feedbackReports.filter(
    (report) => !feedbackFilterCourse || report.course.courseId === feedbackFilterCourse
  );

  // ---------- every student's certificate, with the values used by the filters ----------
  const allItems = [];

  (certData?.courses || []).forEach((course) => {
    (course.students || []).forEach((student) => {
      allItems.push({
        key: `${course.courseId}-${student.studentId || student.usn || student.name}`,
        courseId: course.courseId,
        courseLabel: `${course.title} (${course.courseId})`,
        institution: course.instituteName || "",
        // the department printed on the certificate (course department first)
        department: normalizeDepartment(course.department || student.department),
        course: {
          courseId: course.courseId,
          title: course.title,
          instituteName: course.instituteName,
          duration: course.duration,
          startDate: course.startDate,
          endDate: course.endDate,
          courseDepartment: course.department,
          studentDepartment: student.department,
          partnerLogo: course.partnerLogo,
          studentName: student.name || "-",
          usn: student.usn,
        },
      });
    });
  });

  const courseOptions = [];
  const seenCourses = new Set();
  allItems.forEach((item) => {
    if (!seenCourses.has(item.courseId)) {
      seenCourses.add(item.courseId);
      courseOptions.push({ value: item.courseId, label: item.courseLabel });
    }
  });

  const departmentOptions = [
    ...new Set(allItems.map((item) => item.department).filter(Boolean)),
  ].sort();

  const institutionOptions = [
    ...new Set(allItems.map((item) => item.institution).filter(Boolean)),
  ].sort();

  const filteredItems = allItems.filter(
    (item) =>
      (!filterCourse || item.courseId === filterCourse) &&
      (!filterDepartment || item.department === filterDepartment) &&
      (!filterInstitution || item.institution === filterInstitution)
  );

  // ---------- one PDF with the (filtered) students' certificates ----------
  const handleDownloadCertificates = () => {
    if (filteredItems.length === 0) return;

    setDownloadMessage("");
    setDownloadError("");
    setPrintItems(filteredItems.map(({ key, course }) => ({ key, course })));
  };

  // Once the certificates are on the page (off-screen): turn each one into a picture,
  // put them in one PDF and download it directly (no print window)
  useEffect(() => {
    if (printItems.length === 0) return undefined;

    let cancelled = false;

    const run = async () => {
      try {
        const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

        // wait until every certificate has been drawn
        for (let i = 0; i < 60; i += 1) {
          const pages = Array.from(document.querySelectorAll(".bulk-certs > *"));
          const ready =
            pages.length === printItems.length &&
            pages.every((page) => page.querySelector('[class*="cert-container"]'));
          if (ready) break;
          await wait(100);
        }

        // wait for the images and fonts
        const images = Array.from(document.querySelectorAll(".bulk-certs img"));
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
        if (document.fonts && document.fonts.ready) {
          await document.fonts.ready;
        }

        const pages = Array.from(document.querySelectorAll(".bulk-certs > *"));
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

        pdf.save(`Certificates-${selected?.trainerId || "trainer"}.pdf`);
        setDownloadMessage(`Certificates downloaded (${added})`);
      } catch (err) {
        console.error(err);
        if (!cancelled) {
          setDownloadError("The PDF could not be created. Please try again.");
        }
      } finally {
        if (!cancelled) {
          setPrintItems([]);
          setProgress(null);
        }
      }
    };

    run();

    return () => {
      cancelled = true;
    };
  }, [printItems]);

  // ---------- page ----------
  return (
    <div className="eval-page">
      <div className="eval-content">
      <h1 className="eval-title">Evaluation Report</h1>
      <p className="eval-subtitle">
        Choose a trainer to see their feedback and the certificates for the
        courses they handled
      </p>

      {/* Trainer dropdown: lists every trainer added on the Add Trainer page */}
      <div className="eval-search-form">
        <select
          className="eval-select eval-trainer-select"
          value={selected?.trainerId || ""}
          onChange={handleTrainerChange}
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
          {sortedTrainers.map((trainer) => (
            <option key={trainer.trainerId} value={trainer.trainerId}>
              {show(trainer.name)} ({trainer.trainerId})
              {trainer.specialization ? ` - ${trainer.specialization}` : ""}
            </option>
          ))}
        </select>
      </div>

      {/* Old search box, replaced by the dropdown above
      <form onSubmit={handleSearch} className="eval-search-form">
        <input
          type="text"
          placeholder="Trainer name or Trainer ID"
          value={searchText}
          onChange={(e) => setSearchText(e.target.value)}
          className="eval-search"
        />

        <button
          type="submit"
          className="eval-btn"
          disabled={trainersLoading}
        >
          Search
        </button>
      </form>
      */}

      {trainersLoading && <p className="eval-muted">Loading trainers...</p>}
      {trainersError && <p className="eval-error">{trainersError}</p>}
      {message && <p className="eval-message">{message}</p>}

      {matches.length > 1 && (
        <div className="eval-card">
          <p className="eval-card-title">Several trainers match. Choose one:</p>
          <ul className="eval-matches">
            {matches.map((trainer) => (
              <li key={trainer.trainerId}>
                <button
                  type="button"
                  className="eval-match-btn"
                  onClick={() => selectTrainer(trainer)}
                >
                  {show(trainer.name)} <span>{trainer.trainerId}</span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}

      {selected && (
        <>
          {/* TRAINER DETAILS */}
          <div className="eval-card">
            <p className="eval-card-title">Trainer details</p>
            <div className="eval-details">
              <div><span>Name</span>{show(selected.name)}</div>
              <div><span>Trainer ID</span>{show(selected.trainerId)}</div>
              <div><span>Email</span>{show(selected.email)}</div>
              <div><span>Phone</span>{show(selected.phone)}</div>
              <div><span>Specialization</span>{show(selected.specialization)}</div>
              <div><span>Bio</span>{show(selected.bio)}</div>
            </div>
          </div>

          {detailLoading && <p className="eval-muted">Loading report...</p>}

          {!detailLoading && (
            <>
              {/* SUMMARY */}
              <div className="eval-stats">
                <div className="eval-stat">
                  <span>Courses</span>
                  <strong>{rows.length}</strong>
                </div>
                <div className="eval-stat">
                  <span>Feedback responses</span>
                  <strong>{feedback ? feedback.summary.totalResponses : "-"}</strong>
                </div>
                <div className="eval-stat">
                  <span>Average rating</span>
                  <strong>
                    {feedback && feedback.summary.averageRating !== null
                      ? feedback.summary.averageRating
                      : "-"}
                  </strong>
                </div>
                <div className="eval-stat">
                  <span>Certificates sent to students</span>
                  <strong>{totalCertificates === null ? "-" : totalCertificates}</strong>
                </div>
              </div>

              {/* COURSES */}
              <div className="eval-card">
                <p className="eval-card-title">Courses handled</p>
                {coursesError && <p className="eval-error">{coursesError}</p>}

                {rows.length > 0 && (
                  <div className="eval-filters">
                    <label>
                      <span>Course title</span>
                      <select
                        className="eval-select"
                        value={coursesFilterCourse}
                        onChange={(e) => setCoursesFilterCourse(e.target.value)}
                      >
                        <option value="">All courses</option>
                        {rowCourseOptions.map((option) => (
                          <option key={option.value} value={option.value}>
                            {option.label}
                          </option>
                        ))}
                      </select>
                    </label>

                    <label>
                      <span>Institution</span>
                      <select
                        className="eval-select"
                        value={coursesFilterInstitution}
                        onChange={(e) => setCoursesFilterInstitution(e.target.value)}
                      >
                        <option value="">All institutions</option>
                        {rowInstitutionOptions.map((institution) => (
                          <option key={institution} value={institution}>
                            {institution}
                          </option>
                        ))}
                      </select>
                    </label>
                  </div>
                )}

                <div className="eval-table-wrap">
                  <table className="eval-table">
                    <thead>
                      <tr>
                        <th>Course Title</th>
                        <th>Institution</th>
                        <th>Start Date</th>
                        <th>End Date</th>
                        <th>Hours</th>
                        <th>Feedback</th>
                        <th>Avg Rating</th>
                        <th>Certificates</th>
                      </tr>
                    </thead>
                    <tbody>
                      {visibleRows.length === 0 ? (
                        <tr>
                          <td colSpan="8" className="eval-empty">
                            {rows.length === 0
                              ? "No courses assigned to this trainer"
                              : "No courses match these filters"}
                          </td>
                        </tr>
                      ) : (
                        visibleRows.map(({ course, feedbackCount, average, certificates }) => (
                          <tr key={course.courseId}>
                            <td>
                              {show(course.title)}
                              <br />
                              <small>{course.courseId}</small>
                            </td>
                            <td>{show(course.instituteName)}</td>
                            <td>{formatDate(course.startDate)}</td>
                            <td>{formatDate(course.endDate)}</td>
                            <td>{formatHours(course.duration)}</td>
                            <td>{feedbackCount === null ? "-" : feedbackCount}</td>
                            <td>{average === null ? "-" : average}</td>
                            <td>{certificates === null ? "-" : certificates}</td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* CERTIFICATES PDF */}
              <div className="eval-card">
                <p className="eval-card-title">Certificates PDF</p>
                <p className="eval-muted">
                  One PDF with the certificates of the students who completed
                  these courses (one page per student). Use the filters to
                  include only a course, department or institution.
                </p>

                <div className="eval-filters">
                  <label>
                    <span>Course title</span>
                    <select
                      className="eval-select"
                      value={filterCourse}
                      onChange={(e) => setFilterCourse(e.target.value)}
                    >
                      <option value="">All courses</option>
                      {courseOptions.map((option) => (
                        <option key={option.value} value={option.value}>
                          {option.label}
                        </option>
                      ))}
                    </select>
                  </label>

                  <label>
                    <span>Department</span>
                    <select
                      className="eval-select"
                      value={filterDepartment}
                      onChange={(e) => setFilterDepartment(e.target.value)}
                    >
                      <option value="">All departments</option>
                      {departmentOptions.map((department) => (
                        <option key={department} value={department}>
                          {department}
                        </option>
                      ))}
                    </select>
                  </label>

                  <label>
                    <span>Institution</span>
                    <select
                      className="eval-select"
                      value={filterInstitution}
                      onChange={(e) => setFilterInstitution(e.target.value)}
                    >
                      <option value="">All institutions</option>
                      {institutionOptions.map((institution) => (
                        <option key={institution} value={institution}>
                          {institution}
                        </option>
                      ))}
                    </select>
                  </label>
                </div>

                <button
                  type="button"
                  className="eval-btn"
                  onClick={handleDownloadCertificates}
                  disabled={filteredItems.length === 0 || printItems.length > 0}
                >
                  {printItems.length > 0
                    ? progress
                      ? `Preparing PDF... ${progress.done}/${progress.total}`
                      : "Preparing PDF..."
                    : `Download certificates (${filteredItems.length})`}
                </button>

                {downloadMessage && (
                  <p className="eval-success">{downloadMessage}</p>
                )}
                {downloadError && <p className="eval-error">{downloadError}</p>}

                {allItems.length > 0 && filteredItems.length === 0 && (
                  <p className="eval-muted">
                    No certificates match these filters.
                  </p>
                )}

                {certError && <p className="eval-error">{certError}</p>}
              </div>

              {/* FEEDBACK */}
              <div className="eval-card">
                <p className="eval-card-title">Feedback from students</p>
                {feedbackError && <p className="eval-error">{feedbackError}</p>}

                {feedbackReports.length > 0 && (
                  <div className="eval-filters eval-filters-single">
                    <label>
                      <span>Course title</span>
                      <select
                        className="eval-select"
                        value={feedbackFilterCourse}
                        onChange={(e) => setFeedbackFilterCourse(e.target.value)}
                      >
                        <option value="">All courses</option>
                        {feedbackReports.map((report) => (
                          <option key={report.course.courseId} value={report.course.courseId}>
                            {`${report.course.title} (${report.course.courseId})`}
                          </option>
                        ))}
                      </select>
                    </label>
                  </div>
                )}

                {!feedbackError &&
                  (!feedback || feedback.courseReports.length === 0) && (
                    <p className="eval-muted">No feedback yet.</p>
                  )}

                {visibleFeedbackReports.map((report) => (
                  <div className="eval-feedback-course" key={report.course.courseId}>
                    <h3>
                      {show(report.course.title)}{" "}
                      <small>
                        ({report.course.courseId}) - {report.responseCount} response(s)
                      </small>
                    </h3>

                    {report.responseCount === 0 ? (
                      <p className="eval-muted">No feedback yet for this course.</p>
                    ) : (
                      report.questions.map((question) => (
                        <QuestionStats key={question.questionId} question={question} />
                      ))
                    )}
                  </div>
                ))}
              </div>
            </>
          )}
        </>
      )}

      </div>

      {/* The certificates for the PDF: rendered off-screen, shown only while printing */}
      {printItems.length > 0 && (
        <div className="bulk-certs">
          {printItems.map(({ key, course }) => {
            const CertificateView = getCertificateComponent(course);
            return <CertificateView key={key} course={course} autoPrint={false} />;
          })}
        </div>
      )}
    </div>
  );
}