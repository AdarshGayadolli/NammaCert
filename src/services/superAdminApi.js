// src/services/superAdminApi.js
//
// Every Super Admin API call lives here, so the URLs can be changed in one
// place once the backend routes exist. See SUPER_ADMIN_API.md for the
// request and response each one expects.

import api from "./api";

const BASE = "/superadmin";

// Reads the list out of the common response shapes: [..], { data: [..] }, { data: { items: [..] } }
const listFrom = (res, ...keys) => {
  const body = res?.data;
  if (Array.isArray(body)) return body;
  if (Array.isArray(body?.data)) return body.data;
  for (const key of keys) {
    if (Array.isArray(body?.data?.[key])) return body.data[key];
    if (Array.isArray(body?.[key])) return body[key];
  }
  return [];
};

const objectFrom = (res) => res?.data?.data || res?.data || {};

export const superAdminApi = {
  // ---------- Dashboard ----------
  getDashboard: async () => objectFrom(await api.get(`${BASE}/dashboard`)),

  // ---------- Admins ----------
  getAdmins: async () => listFrom(await api.get(`${BASE}/admins`), "admins", "items"),

  createAdmin: async (payload) => objectFrom(await api.post(`${BASE}/admins`, payload)),

  setAdminStatus: async (adminId, isActive) =>
    objectFrom(await api.patch(`${BASE}/admins/${adminId}/status`, { isActive })),

  // ---------- Students ----------
  getStudents: async () =>
    listFrom(await api.get(`${BASE}/students`), "students", "items"),

  getStudent: async (studentId) =>
    objectFrom(await api.get(`${BASE}/students/${studentId}`)),
};

// The id field can be named differently depending on the backend model
export const getId = (item, ...keys) =>
  item?.[keys.find((key) => item?.[key])] || item?._id || item?.id || "";

// "2026-12-07T..." -> "07 Dec 2026"
export const formatDate = (value) => {
  if (!value) return "-";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "-";
  return date.toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

// Friendly error text from an axios error
export const errorMessage = (err, fallback) => {
  if (err?.response?.status === 404) {
    return `${fallback} (the server does not have this API yet).`;
  }
  return err?.response?.data?.message || fallback;
};