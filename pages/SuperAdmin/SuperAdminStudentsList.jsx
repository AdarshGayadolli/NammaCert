// pages/SuperAdmin/SuperAdminStudentsList.jsx
//
// Super Admin "Students List": choose an admin, then one of that admin's trainers, and
// see every student uploaded to that trainer's courses with the certificate status
// (Certificate issued / In progress). Same page as the admin's Students List.
//
// Backend: GET /superadmin/admins
//          GET /superadmin/admins/:adminId/overview                       (trainers)
//          GET /superadmin/admins/:adminId/trainers/:trainerId/students   (students)

import { useEffect, useState } from "react";
import api from "../../src/services/api";
import StudentsList from "../Admin/StudentsList";

export default function SuperAdminStudentsList() {
  const [admins, setAdmins] = useState([]);
  const [adminsLoading, setAdminsLoading] = useState(true);
  const [adminsError, setAdminsError] = useState("");
  const [adminId, setAdminId] = useState("");

  useEffect(() => {
    const load = async () => {
      try {
        const res = await api.get("/superadmin/admins", { params: { limit: 100 } });
        const list = res?.data?.data || [];
        setAdmins(list);
        if (list.length > 0) setAdminId(list[0].adminId);
      } catch (err) {
        console.error(err);
        setAdminsError(err?.response?.data?.message || "Unable to load admins.");
      } finally {
        setAdminsLoading(false);
      }
    };
    load();
  }, []);

  const header = (
    <>
      <h1 className="eval-title">Students List</h1>
      <p className="eval-subtitle">
        Choose an admin and one of their trainers to see every student uploaded
        to that trainer's courses and whether their certificate is issued or
        still in progress
      </p>

      <div className="eval-search-form sl-picker">
        <select
          className="eval-select eval-trainer-select"
          value={adminId}
          onChange={(e) => setAdminId(e.target.value)}
          disabled={adminsLoading || admins.length === 0}
          aria-label="Admin"
        >
          {adminsLoading && <option value="">Loading admins...</option>}
          {!adminsLoading && admins.length === 0 && <option value="">No admins yet</option>}
          {admins.map((admin) => (
            <option key={admin.adminId} value={admin.adminId}>
              {admin.name || admin.email}
              {admin.organizationName ? ` — ${admin.organizationName}` : ""}
              {admin.isActive === false ? " (disabled)" : ""}
            </option>
          ))}
        </select>
      </div>

      {adminsError && <p className="eval-error">{adminsError}</p>}
    </>
  );

  // No admin chosen yet: show only the header (admin picker)
  if (!adminId) {
    return (
      <div className="eval-page">
        <div className="eval-content">{header}</div>
      </div>
    );
  }

  return (
    <StudentsList
      key={adminId} // new admin -> fresh trainer list and table
      header={header}
      loadTrainers={async () => {
        const res = await api.get(`/superadmin/admins/${adminId}/overview`);
        return res?.data?.data?.trainers || [];
      }}
      studentsPath={(trainerId) =>
        `/superadmin/admins/${adminId}/trainers/${trainerId}/students`
      }
    />
  );
}