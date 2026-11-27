import React from "react";

const DepartmentDropdown = ({ value, onChange }) => {
  return (
    <select
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className="input"
    >
      <option value="">Select Department</option>
      <option value="Civil Engineering">Civil Engineering</option>
      <option value="Mechanical Engineering">Mechanical Engineering</option>
      <option value="Information Technology">Information Technology</option>
    </select>
  );
};

export default DepartmentDropdown;