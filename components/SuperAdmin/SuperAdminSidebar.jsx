import { NavLink } from "react-router-dom";
import {
  LayoutDashboard,
  ShieldCheck,
  Users,
  GraduationCap,
  // Search,
  // PlusCircle,
  // UserPlus,
  // BarChart3,
} from "lucide-react";

// Same look as the admin sidebar
import "../Admin/AdminSidebar.css";

import mediniLogo from "../../src/assets/landingpageimages/medini_new_logo.png";

export default function SuperAdminSidebar() {
  return (
    <aside className="sidebar">
      <div className="sidebar-logo">
        <img src={mediniLogo} alt="Medini Logo" className="logo-img" />
      </div>

      {/* "end" so Dashboard is only highlighted on the dashboard itself */}
      <NavLink to="/super-admin" end>
        <LayoutDashboard size={20} />
        Dashboard
      </NavLink>

      <p className="sidebar-heading">PEOPLE</p>

      <NavLink to="/super-admin/admins">
        <ShieldCheck size={20} />
        Manage Admins
      </NavLink>

      <NavLink to="/super-admin/students">
        <Users size={20} />
        Admin Reports
      </NavLink>

      <NavLink to="/super-admin/students-list">
        <GraduationCap size={20} />
        Students List
      </NavLink>

      {/* Course pages are not needed in the Super Admin panel (kept here, switched off) */}
      {/* <p className="sidebar-heading">MANAGE COURSE</p>

      <NavLink to="/super-admin/search-course">
        <Search size={20} />
        Search Course
      </NavLink>

      <NavLink to="/super-admin/add-course">
        <PlusCircle size={20} />
        Add Course
      </NavLink>

      <NavLink to="/super-admin/add-trainer">
        <UserPlus size={20} />
        Add Trainer
      </NavLink>

      <NavLink to="/super-admin/evaluation-report">
        <BarChart3 size={20} />
        Evaluation Report
      </NavLink> */}
    </aside>
  );
}