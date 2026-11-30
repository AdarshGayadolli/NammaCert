// src/utils/certificateData.js
//
// Builds the data printed on a certificate from the course object returned by
// GET /student/courses/completed. Every value comes from what the admin entered
// on the Create Course page or from the student's Excel row.

const getStoredUser = () => {
  try {
    const raw =
      localStorage.getItem("user") ||
      localStorage.getItem("student") ||
      localStorage.getItem("studentData");

    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
};

// Department codes used in the students Excel sheet:
//   IT -> Information Technology, ME -> Mechanical Engineering, CV -> Civil Engineering
const DEPARTMENT_CODES = {
  IT: "Information Technology",
  ME: "Mechanical Engineering",
  CV: "Civil Engineering",
};

export const normalizeDepartment = (value) => {
  const raw = String(value || "").trim();
  if (!raw) return "";

  const key = raw.toUpperCase().replace(/[^A-Z]/g, "");
  if (DEPARTMENT_CODES[key]) return DEPARTMENT_CODES[key];

  if (/civil/i.test(raw)) return "Civil Engineering";
  if (/mech/i.test(raw)) return "Mechanical Engineering";
  if (/information\s*technolog/i.test(raw)) return "Information Technology";

  return raw; // unknown value: print as typed
};

// { value: 3, unit: "Months" } -> "3 Months"   |   { value: 1, unit: "Months" } -> "1 Month"
const formatDuration = (duration) => {
  if (!duration || !duration.value) return "";

  const unit = String(duration.unit || "").trim();
  const label = Number(duration.value) === 1 ? unit.replace(/s$/i, "") : unit;

  return `${duration.value} ${label}`.trim();
};

// Fallback only when the course has no saved duration: count the days between the dates.
const durationFromDates = (startDate, endDate) => {
  if (!startDate || !endDate) return "";

  const days =
    Math.round((new Date(endDate) - new Date(startDate)) / (1000 * 60 * 60 * 24)) + 1;

  if (Number.isNaN(days) || days < 1) return "";
  return `${days} day${days !== 1 ? "s" : ""}`;
};

export const buildCertFromCourse = (course) => {
  const user = getStoredUser();

  return {
    // Student (name from the account, USN from the Excel sheet)
    studentName: course.studentName || user.name || user.studentName || "",
    usn: course.usn || "",

    // Department the admin chose for this course (falls back to the student's Excel
    // department), printed in full (ME -> Mechanical Engineering)
    department: normalizeDepartment(
      course.courseDepartment || course.studentDepartment || course.department
    ),

    // Entered by the admin on the Create Course page
    college: course.instituteName || "",
    courseName: course.title || "",
    duration:
      formatDuration(course.duration) ||
      durationFromDates(course.startDate, course.endDate),

    // Logo the admin uploaded on the Create Course page (shown above "Strategic Academic Partner")
    partnerLogo: course.partnerLogo || "",

    certificationNumber: course.courseId || "",
    issuedDate: course.endDate || new Date().toISOString(),
  };
};

// 2026-08-03  ->  "03rd Aug. 2026"
const MONTHS = ["Jan.", "Feb.", "Mar.", "Apr.", "May", "Jun.", "Jul.", "Aug.", "Sep.", "Oct.", "Nov.", "Dec."];

export const formatIssueDate = (value) => {
  if (!value) return "";

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";

  const day = date.getDate();
  const lastTwo = day % 100;
  const suffix =
    lastTwo >= 11 && lastTwo <= 13 ? "th" : { 1: "st", 2: "nd", 3: "rd" }[day % 10] || "th";

  return `${String(day).padStart(2, "0")}${suffix} ${MONTHS[date.getMonth()]} ${date.getFullYear()}`;
};