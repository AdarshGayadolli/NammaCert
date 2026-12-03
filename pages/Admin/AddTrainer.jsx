import React, { useEffect, useState } from "react";
import api from "../../src/services/api";
import "./AddCourse.css"; // same look as the Create Course page

// trainer.routes.js is mounted at /admin/trainers in app.js.
// POST creates a trainer profile (no login account, no password, no email).
const TRAINER_API = "/admin/trainers";

const EMPTY_FORM = {
  name: "",
  email: "",
  phone: "",
  specialization: "",
  bio: "",
};

const AddTrainer = () => {
  const [formData, setFormData] = useState(EMPTY_FORM);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [created, setCreated] = useState(null);

  // Trainer list + search
  const [trainers, setTrainers] = useState([]);
  const [listLoading, setListLoading] = useState(true);
  const [listError, setListError] = useState("");
  const [searchText, setSearchText] = useState("");
  const [appliedSearch, setAppliedSearch] = useState("");

  const loadTrainers = async () => {
    try {
      setListLoading(true);
      setListError("");

      const res = await api.get(TRAINER_API);

      setTrainers(res?.data?.data || []);
    } catch (err) {
      console.error(err);
      setListError(
        err?.response?.data?.message || "Unable to load trainers."
      );
    } finally {
      setListLoading(false);
    }
  };

  useEffect(() => {
    loadTrainers();
  }, []);

  const handleSearch = (e) => {
    e.preventDefault();
    setAppliedSearch(searchText.trim());
  };

  const handleSearchChange = (value) => {
    setSearchText(value);
    if (!value.trim()) setAppliedSearch(""); // empty box shows everyone again
  };

  const query = appliedSearch.toLowerCase();
  const visibleTrainers = query
    ? trainers.filter((trainer) =>
        `${trainer.name || ""} ${trainer.trainerId || ""}`
          .toLowerCase()
          .includes(query)
      )
    : trainers;

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  // Same rules the backend uses, so mistakes are caught before sending
  const validate = () => {
    const name = formData.name.trim();
    const email = formData.email.trim();
    const phone = formData.phone.trim();
    const specialization = formData.specialization.trim();
    const bio = formData.bio.trim();

    if (!name) {
      return "Full name is required.";
    }
    if (name.length > 100) {
      return "Full name must not exceed 100 characters.";
    }
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return "Please enter a valid email address.";
    }
    if (phone && !/^[0-9+\-\s()]{7,20}$/.test(phone)) {
      return "Phone must be 7 to 20 characters (digits, +, -, spaces, brackets).";
    }
    if (specialization.length > 150) {
      return "Specialization must not exceed 150 characters.";
    }
    if (bio.length > 1000) {
      return "Bio must not exceed 1000 characters.";
    }
    return "";
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg("");
    setCreated(null);

    const problem = validate();
    if (problem) {
      setErrorMsg(problem);
      return;
    }

    // Optional fields are only sent when filled in (the backend rejects empty ones)
    const payload = {
      name: formData.name.trim(),
    };
    if (formData.email.trim()) payload.email = formData.email.trim();
    if (formData.phone.trim()) payload.phone = formData.phone.trim();
    if (formData.specialization.trim())
      payload.specialization = formData.specialization.trim();
    if (formData.bio.trim()) payload.bio = formData.bio.trim();

    try {
      setLoading(true);

      const res = await api.post(TRAINER_API, payload);

      setCreated(res?.data?.data || {});
      setFormData(EMPTY_FORM);
      loadTrainers();
    } catch (err) {
      console.error(err);

      const status = err?.response?.status;
      const data = err?.response?.data;

      if (status === 401) {
        setErrorMsg(
          "Your session has expired or you're not logged in. Please log in again."
        );
      } else if (Array.isArray(data?.errors)) {
        setErrorMsg(data.errors.map((x) => x.message || x).join(" | "));
      } else if (data?.message) {
        setErrorMsg(data.message);
      } else if (status === 404) {
        setErrorMsg(
          "Trainer API not found (404). Check that trainer.routes.js is mounted in app.js and that TRAINER_API in AddTrainer.jsx matches that path."
        );
      } else {
        setErrorMsg("Failed to add trainer. Please try again.");
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
    <div className="page">
      <h1 className="title">Add Trainer</h1>
      <p className="subtitle">
        Enter trainer details (this adds a trainer profile, not a login account)
      </p>

      {errorMsg && (
        <div
          style={{
            marginBottom: "14px",
            padding: "10px 14px",
            color: "#b42318",
            background: "#fef3f2",
            border: "1px solid #fecdca",
            borderRadius: "8px",
            fontSize: "13px",
          }}
        >
          {errorMsg}
        </div>
      )}

      {created && (
        <div
          style={{
            marginBottom: "14px",
            padding: "10px 14px",
            color: "#05603a",
            background: "#ecfdf3",
            border: "1px solid #abefc6",
            borderRadius: "8px",
            fontSize: "13px",
            lineHeight: 1.6,
          }}
        >
          Trainer added successfully.
          {created.trainerId && (
            <>
              {" "}
              <strong>Trainer ID: {created.trainerId}</strong>.
            </>
          )}
          {created.trainerId && (
            <> Use this Trainer ID when assigning the trainer to a course.</>
          )}
        </div>
      )}

      <form onSubmit={handleSubmit} className="form">
        {/* ROW 1 */}
        <div className="row">
          <input
            name="name"
            placeholder="Full Name"
            value={formData.name}
            onChange={handleChange}
            className="input"
          />

          <input
            type="email"
            name="email"
            placeholder="Email Address (optional)"
            value={formData.email}
            onChange={handleChange}
            className="input"
          />
        </div>

        {/* ROW 2 */}
        <div className="row">
          <input
            name="phone"
            placeholder="Phone Number (optional)"
            value={formData.phone}
            onChange={handleChange}
            className="input"
          />

          <input
            name="specialization"
            placeholder="Specialization (optional)"
            value={formData.specialization}
            onChange={handleChange}
            className="input"
          />
        </div>

        {/* ROW 3 */}
        <div className="row">
          <textarea
            name="bio"
            placeholder="Short bio (optional)"
            rows={4}
            value={formData.bio}
            onChange={handleChange}
            className="input"
            style={{ resize: "vertical", fontFamily: "inherit" }}
          />
        </div>

        <button className="btn" disabled={loading}>
          {loading ? "Adding..." : "Add Trainer"}
        </button>
      </form>
    </div>

    {/* TRAINER LIST */}
    <div className="page" style={{ marginTop: "20px" }}>
      <h2 className="title" style={{ fontSize: "20px" }}>
        Trainers
      </h2>
      <p className="subtitle">Search by trainer name or Trainer ID</p>

      <form
        onSubmit={handleSearch}
        className="row"
        style={{ marginBottom: "16px" }}
      >
        <input
          type="text"
          placeholder="Search by name or Trainer ID"
          value={searchText}
          onChange={(e) => handleSearchChange(e.target.value)}
          className="input"
        />

        <button type="submit" className="btn">
          Search
        </button>
      </form>

      {listLoading && <p className="meta">Loading trainers...</p>}

      {!listLoading && listError && (
        <p style={{ color: "#b42318", fontSize: "13px" }}>{listError}</p>
      )}

      {!listLoading && !listError && (
        <table className="table">
          <thead>
            <tr>
              <th>Trainer Name</th>
              <th>Trainer ID</th>
            </tr>
          </thead>

          <tbody>
            {visibleTrainers.length === 0 ? (
              <tr>
                <td
                  colSpan="2"
                  style={{ textAlign: "center", color: "#666" }}
                >
                  {trainers.length === 0
                    ? "No trainers added yet."
                    : "No trainers match your search."}
                </td>
              </tr>
            ) : (
              visibleTrainers.map((trainer) => (
                <tr key={trainer.trainerId}>
                  <td>{trainer.name || "-"}</td>
                  <td>{trainer.trainerId}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      )}
    </div>
    </>
  );
};

export default AddTrainer;