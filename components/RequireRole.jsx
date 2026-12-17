import { Navigate } from "react-router-dom";

// Makes every spelling of a role the same:
// "Super Admin", "SUPER_ADMIN", "super-admin", "superadmin" -> "super_admin"
export const normalizeRole = (role) => {
  const value = String(role || "")
    .trim()
    .toLowerCase()
    .replace(/[\s-]+/g, "_");

  if (value === "superadmin") return "super_admin";
  return value;
};

// Where each role belongs after login
export const homeForRole = (role) => {
  const value = normalizeRole(role);
  if (value === "super_admin") return "/super-admin";
  if (value === "admin") return "/admin";
  return "/student";
};

const readUser = () => {
  try {
    return JSON.parse(localStorage.getItem("user")) || null;
  } catch {
    return null;
  }
};

const readToken = () => {
  const value = localStorage.getItem("accessToken");
  return value && value !== "undefined" && value !== "null" ? value : null;
};

// Shows the page only to the listed roles.
// Not logged in -> login page. Logged in with another role -> that role's own home.
export default function RequireRole({ roles, children }) {
  const user = readUser();

  if (!user || !readToken()) {
    return <Navigate to="/login" replace />;
  }

  const role = normalizeRole(user.role);
  const allowed = roles.map(normalizeRole);

  if (!allowed.includes(role)) {
    return <Navigate to={homeForRole(role)} replace />;
  }

  return children;
}