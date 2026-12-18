import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import Navbar from "../components/Navbar";
import "./Login.css";
import api from "../src/services/api";

// Forgot Password - only for the Super Admin account (same look as the Login page).
// Admins and students ask their administrator to reset their password.
//   step 1 - enter your email, a 6-digit code is emailed to you
//   step 2 - enter the code and a new password
export default function ForgotPassword() {
  const navigate = useNavigate();

  const [step, setStep] = useState(1);
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [info, setInfo] = useState("");
  const [done, setDone] = useState(false);

  const messageFrom = (err, fallback) => {
    const data = err?.response?.data;
    if (Array.isArray(data?.errors) && data.errors.length) {
      return data.errors.map((x) => x.message || x).join(" | ");
    }
    return data?.message || fallback;
  };

  // ---------- step 1: send the code ----------
  const handleSendCode = async (e) => {
    e?.preventDefault();
    setError("");
    setInfo("");

    const value = email.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) {
      setError("Please enter a valid email address.");
      return;
    }

    try {
      setLoading(true);
      await api.post("/auth/forgot-password", { email: value });
      setStep(2);
      setInfo(
        `A 6-digit code has been sent to ${value}. It is valid for 15 minutes. Check your spam folder too.`
      );
    } catch (err) {
      console.error(err);
      // wrong email -> "Invalid Super Admin email" from the server
      setError(messageFrom(err, "The code could not be sent. Please try again."));
    } finally {
      setLoading(false);
    }
  };

  // ---------- step 2: code + new password ----------
  const handleReset = async (e) => {
    e.preventDefault();
    setError("");

    if (!/^\d{6}$/.test(code.trim())) {
      setError("Enter the 6-digit code from the email.");
      return;
    }
    if (password.length < 8) {
      setError("The new password must be at least 8 characters.");
      return;
    }
    if (password !== confirmPassword) {
      setError("The two passwords do not match.");
      return;
    }

    try {
      setLoading(true);
      await api.post("/auth/reset-password", {
        email: email.trim(),
        code: code.trim(),
        newPassword: password,
      });
      setDone(true);
      setInfo("Your password has been changed. You can now log in with the new password.");
    } catch (err) {
      console.error(err);
      setError(messageFrom(err, "The password could not be changed. Please try again."));
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <Navbar />

      <div className="login-page">
        <div className="login-overlay">
          <div className="login-container">
            <div className="login-card">
              <h2>{done ? "Password Changed" : "Super Admin Password Reset"}</h2>

              <hr />

              {done ? (
                <form onSubmit={(e) => e.preventDefault()}>
                  <div style={successStyle}>{info}</div>

                  <button
                    className="login-btn"
                    type="button"
                    onClick={() => navigate("/login")}
                  >
                    Go to Login
                  </button>
                </form>
              ) : step === 1 ? (
                <form onSubmit={handleSendCode}>
                  <div style={hintStyle}>
                    Enter the Super Admin email. We will email a 6-digit code
                    to set a new password. Admins and students: please ask your
                    administrator to reset your password.
                  </div>

                  <input
                    type="email"
                    placeholder="Super Admin Email Address"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    autoComplete="email"
                  />

                  {error && <p style={errorStyle}>{error}</p>}

                  <button className="login-btn" type="submit" disabled={loading}>
                    {loading ? "Sending Code..." : "Send Code"}
                  </button>

                  <Link to="/login">
                    <button type="button" className="back-btn">
                      Back to Login
                    </button>
                  </Link>
                </form>
              ) : (
                <form onSubmit={handleReset}>
                  {info && <div style={successStyle}>{info}</div>}

                  <input
                    type="text"
                    inputMode="numeric"
                    maxLength={6}
                    placeholder="6-digit code"
                    value={code}
                    onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))}
                    autoComplete="one-time-code"
                  />

                  <input
                    type="password"
                    placeholder="New Password (at least 8 characters)"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    autoComplete="new-password"
                  />

                  <input
                    type="password"
                    placeholder="Confirm New Password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    autoComplete="new-password"
                  />

                  {error && <p style={errorStyle}>{error}</p>}

                  <button className="login-btn" type="submit" disabled={loading}>
                    {loading ? "Saving..." : "Change Password"}
                  </button>

                  <button
                    type="button"
                    className="back-btn"
                    onClick={() => {
                      setStep(1);
                      setCode("");
                      setPassword("");
                      setConfirmPassword("");
                      setError("");
                      setInfo("");
                    }}
                  >
                    Use another email
                  </button>
                </form>
              )}

              {!done && step === 2 && (
                <div className="login-links">
                  <a
                    href="#resend"
                    onClick={(e) => {
                      e.preventDefault();
                      if (!loading) handleSendCode();
                    }}
                  >
                    Didn't get the code? Send again
                  </a>

                  <Link to="/login">Back to Login</Link>
                </div>
              )}
            </div>

            <div className="info-card">
              <h2>Super Admin only</h2>

              <p>
                Password reset here is only for the Super Admin account.
                For your safety the code works only once and only for 15
                minutes. After the password is changed you will get a
                confirmation email, and any other device logged in to your
                account has to log in again.
              </p>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}

const errorStyle = {
  color: "red",
  marginBottom: "15px",
};

const successStyle = {
  marginBottom: "15px",
  padding: "10px 12px",
  color: "#05603a",
  background: "#ecfdf3",
  border: "1px solid #abefc6",
  borderRadius: "8px",
  fontSize: "13px",
  lineHeight: 1.5,
};

const hintStyle = {
  marginBottom: "15px",
  color: "#5f6f76",
  fontSize: "13px",
  lineHeight: 1.5,
};