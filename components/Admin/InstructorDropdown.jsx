import React, { useEffect, useState } from "react";
import api from "../../src/services/api";
import fallbackInstructors from "../../data/instructors.json";

// Shows the trainers added on the Add Trainer page (GET /admin/trainers).
// If the list cannot be loaded, it falls back to the fixed instructors.json list.
const InstructorDropdown = ({ value, onChange }) => {
  const [instructors, setInstructors] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;

    const loadTrainers = async () => {
      try {
        const res = await api.get("/admin/trainers");
        const list = res?.data?.data || [];

        if (!cancelled) {
          setInstructors(
            list.map((trainer) => ({
              id: trainer.trainerId,
              name: trainer.name,
            }))
          );
        }
      } catch (err) {
        console.error("Could not load trainers, using the fixed list:", err);
        if (!cancelled) setInstructors(fallbackInstructors);
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    loadTrainers();

    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <select
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className="input"
    >
      <option value="">
        {loading ? "Loading instructors..." : "Select Instructor"}
      </option>
      {instructors.map((ins) => (
        <option key={ins.id} value={ins.id}>
          {ins.name}
        </option>
      ))}
    </select>
  );
  };

  export default InstructorDropdown;