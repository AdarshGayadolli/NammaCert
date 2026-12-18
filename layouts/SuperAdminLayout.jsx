import { Routes, Route, Navigate } from "react-router-dom";

import AdminHeader from "../components/Admin/AdminHeader";
import SuperAdminSidebar from "../components/SuperAdmin/SuperAdminSidebar";

// Super Admin pages
import SuperAdminDashboard from "../pages/SuperAdmin/SuperAdminDashboard";
import ManageAdmins from "../pages/SuperAdmin/ManageAdmins";
import ManageStudents from "../pages/SuperAdmin/ManageStudents";
import StudentDetails from "../pages/SuperAdmin/StudentDetails";
import SuperAdminStudentsList from "../pages/SuperAdmin/SuperAdminStudentsList";

// The admin pages, reused as they are
// Search Course, Add Course, Add Trainer and Evaluation Report are not used in the Super Admin panel
// import SearchCourse from "../pages/Admin/SearchCourse";
// import AddCourse from "../pages/Admin/AddCourse";
// import AddTrainer from "../pages/Admin/AddTrainer";
// import EvaluationReport from "../pages/Admin/EvaluationReport";
import CourseDetails from "../pages/Admin/CourseDetails";

// Same page frame as the admin panel
import "./AdminLayout.css";

export default function SuperAdminLayout() {
  return (
    <div className="admin-layout">
      <SuperAdminSidebar />

      <div className="admin-right">
        <AdminHeader title="Super Admin Dashboard" roleLabel="Super Admin" />

        <div className="admin-content">
          <Routes>
            <Route path="/" element={<SuperAdminDashboard />} />

            <Route path="admins" element={<ManageAdmins />} />
            <Route path="students" element={<ManageStudents />} />
            <Route path="students/:studentId" element={<StudentDetails />} />
            <Route path="students-list" element={<SuperAdminStudentsList />} />

            {/* <Route path="search-course" element={<SearchCourse />} />
            <Route path="add-course" element={<AddCourse />} />
            <Route path="add-trainer" element={<AddTrainer />} />
            <Route path="evaluation-report" element={<EvaluationReport />} /> */}
            <Route path="courses/:courseId" element={<CourseDetails />} />

            <Route path="*" element={<Navigate to="/super-admin" replace />} />
          </Routes>
        </div>
      </div>
    </div>
  );
}