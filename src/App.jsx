import { BrowserRouter, Routes, Route } from "react-router-dom";

// Pages
import LandingPage from "../pages/LandingPage";
import Login from "../pages/Login";
import Register from "../pages/Register";
import ForgotPassword from "../pages/ForgotPassword";

// Admin Layout
import AdminLayout from "../layouts/AdminLayout";

// Student Layout
import StudentLayout from "../layouts/StudentLayout";

// Super Admin Layout
import SuperAdminLayout from "../layouts/SuperAdminLayout";
import RequireRole from "../components/RequireRole";

function App() {
  return (
    <BrowserRouter>
      <Routes>

        {/* Public Routes */}

        <Route path="/" element={<LandingPage />} />

        <Route path="/login" element={<Login />} />

        <Route path="/register" element={<Register />} />

        <Route path="/forgot-password" element={<ForgotPassword />} />

        {/* Admin Dashboard */}

        <Route path="/admin/*" element={<AdminLayout />} />

        {/* Super Admin Dashboard (only for the super_admin role) */}

        <Route
          path="/super-admin/*"
          element={
            <RequireRole roles={["super_admin"]}>
              <SuperAdminLayout />
            </RequireRole>
          }
        />

        {/* Student Dashboard */}

        <Route path="/student/*" element={<StudentLayout />} />

      </Routes>
    </BrowserRouter>
  );
}

export default App;