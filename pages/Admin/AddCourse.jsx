import React, { useState } from "react";
import CourseTypeDropdown from "../../components/Admin/CourseTypeDropdown";
import InstructorDropdown from "../../components/Admin/InstructorDropdown";
import LevelDropdown from "../../components/Admin/LevelDropdown";
// Department now comes from the students Excel sheet, not from this form.
// import DepartmentDropdown from "../../components/Admin/DepartmentDropdown";
import api from "../../src/services/api";
import "./AddCourse.css";

const AddCourse = () => {
  const [formData, setFormData] = useState({
    courseType: "",
    title: "", // backend requires "title" (confirmed from expected payload)
    trainerId: "",
    startDate: "",
    endDate: "",
    level: "",
    // department: "", // removed: the certificate prints the Department from the Excel sheet
    duration: {
      value: "",
      // unit: "Months",
      unit: "Hours", // only Hours is offered now
    },
    instituteName: "", // used for Academic courses
    productName: "", // used for Retail courses
  });

  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [logoFile, setLogoFile] = useState(null);
  const [logoInputKey, setLogoInputKey] = useState(0);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleDurationChange = (field, value) => {
    setFormData((prev) => ({
      ...prev,
      duration: {
        ...prev.duration,
        [field]: value,
      },
    }));
  };

  // Shrinks the chosen logo (max 400px, keeps transparency) so it stays small
  const shrinkImage = (file) =>
    new Promise((resolve, reject) => {
      const url = URL.createObjectURL(file);
      const img = new Image();

      img.onload = () => {
        const scale = Math.min(1, 400 / Math.max(img.width, img.height));
        const canvas = document.createElement("canvas");
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        canvas
          .getContext("2d")
          .drawImage(img, 0, 0, canvas.width, canvas.height);
        URL.revokeObjectURL(url);

        canvas.toBlob(
          (blob) =>
            blob ? resolve(blob) : reject(new Error("Could not read the logo image")),
          "image/png"
        );
      };

      img.onerror = () => {
        URL.revokeObjectURL(url);
        reject(new Error("Could not read the logo image"));
      };

      img.src = url;
    });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg("");

    // Department is no longer chosen here (it comes from the Excel sheet)
    // if (!formData.department) {
    //   setErrorMsg("Please select a department.");
    //   return;
    // }

    try {
      setLoading(true);

      // trainerId can be any string — no client-side format
      // restriction; backend validates it if needed.
      // instituteName is sent for Academic courses, productName for
      // Retail courses — backend expects whichever applies.
      const res = await api.post("/admin/courses", {
        ...formData,
      });

      // Optional: save the "Strategic Academic Partner" logo for the certificate
      if (logoFile) {
        const newCourseId = res?.data?.data?.courseId;

        try {
          if (!newCourseId) throw new Error("Course ID missing in response");

          const logoBlob = await shrinkImage(logoFile);
          const logoData = new FormData();
          logoData.append("logo", logoBlob, "partner-logo.png");

          await api.post(`/admin/courses/${newCourseId}/logo`, logoData, {
            headers: { "Content-Type": "multipart/form-data" },
          });
        } catch (logoError) {
          console.error(logoError);
          alert(
            "Course created, but the partner logo could not be saved: " +
              (logoError?.response?.data?.message || logoError.message)
          );
          setLogoFile(null);
          setLogoInputKey((k) => k + 1);
          return;
        }

        setLogoFile(null);
        setLogoInputKey((k) => k + 1);
      }

      alert("Course created successfully");
    } catch (err) {
      console.error(err);

      if (err?.response?.status === 401) {
        setErrorMsg(
          "Your session has expired or you're not logged in. Please log in again."
        );
      } else if (err?.response?.data?.errors) {
        // Surface backend validation errors directly instead of a generic message
        setErrorMsg(err.response.data.errors.join(" | "));
      } else {
        setErrorMsg("Failed to create course. Please try again.");
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="page">
      <h1 className="title">Create Course</h1>
      <p className="subtitle">Enter course details</p>

      {errorMsg && <div className="error-banner">{errorMsg}</div>}

      <form onSubmit={handleSubmit} className="form">
        {/* ROW 1 */}
        <div className="row">
          <CourseTypeDropdown
            value={formData.courseType}
            onChange={(val) =>
              setFormData((p) => ({
                ...p,
                courseType: val,
                instituteName: val === "Academic" ? p.instituteName : "",
                productName: val === "Retail" ? p.productName : "",
              }))
            }
          />

          {formData.courseType === "Academic" && (
            <input
              name="instituteName"
              placeholder="Institute Name"
              value={formData.instituteName}
              onChange={handleChange}
              className="input"
            />
          )}

          {formData.courseType === "Retail" && (
            <input
              name="productName"
              placeholder="Product Name"
              value={formData.productName}
              onChange={handleChange}
              className="input"
            />
          )}

          <input
            name="title"
            placeholder="Course Title"
            value={formData.title}
            onChange={handleChange}
            className="input"
          />
        </div>

        {/* ROW 2 */}
        <div className="row">
          <InstructorDropdown
            value={formData.trainerId}
            onChange={(val) =>
              setFormData((p) => ({ ...p, trainerId: val }))
            }
          />

          <input
            type="date"
            name="startDate"
            value={formData.startDate}
            onChange={handleChange}
            className="input"
          />

          <input
            type="date"
            name="endDate"
            value={formData.endDate}
            onChange={handleChange}
            className="input"
          />
        </div>

        {/* ROW 3 */}
        <div className="row">
          <LevelDropdown
            value={formData.level}
            onChange={(val) =>
              setFormData((prev) => ({
                ...prev,
                level: val,
              }))
            }
          />

          <input
            type="number"
            name="durationValue"
            placeholder="Duration"
            value={formData.duration.value}
            onChange={(e) => handleDurationChange("value", e.target.value)}
            className="input"
          />

          <select
            name="durationUnit"
            value={formData.duration.unit}
            onChange={(e) => handleDurationChange("unit", e.target.value)}
            className="input"
          >
            <option value="Hours">Hours</option>
            {/* Only Hours is used now */}
            {/* <option value="Days">Days</option>
            <option value="Weeks">Weeks</option>
            <option value="Months">Months</option>
            <option value="Years">Years</option> */}
          </select>
        </div>

        {/* ROW 4 - Department removed: it comes from the students Excel sheet */}
        {/* <div className="row">
          <DepartmentDropdown
            value={formData.department}
            onChange={(val) =>
              setFormData((prev) => ({
                ...prev,
                department: val,
              }))
            }
          />
        </div> */}

        {/* ROW 5 - partner logo (optional) */}
        <div className="row">
          <label className="meta" style={{ whiteSpace: "nowrap" }}>
            Strategic Academic Partner logo (optional)
          </label>

          <input
            key={logoInputKey}
            type="file"
            accept="image/png,image/jpeg,image/webp"
            className="input"
            onChange={(e) => setLogoFile(e.target.files[0] || null)}
          />
        </div>

        <button className="btn" disabled={loading}>
          {loading ? "Creating..." : "Create Course"}
        </button>
      </form>
    </div>
  );
};

export default AddCourse;