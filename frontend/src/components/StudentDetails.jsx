import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";

const StudentDetails = () => {
  const [studentDetails, setStudentDetails] = useState({
    name: "",
    rollNo: "",
    branch: "",
    classYear: "",
  });
  const [branches, setBranches] = useState([]);
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const navigate = useNavigate();

  useEffect(() => {
    const fetchBranches = async () => {
      try {
        setLoading(true);
        const response = await axios.get("http://localhost:5000/api/branches");
        setBranches(response.data);
      } catch (error) {
        console.error("Error fetching branches", error);
        setErrorMessage("Error fetching branches. Please try again later.");
      } finally {
        setLoading(false);
      }
    };

    fetchBranches();
  }, []);

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setStudentDetails((prevState) => ({
      ...prevState,
      [name]: value,
    }));
  };

  const handleSubmit = async () => {
    const { name, rollNo, branch, classYear } = studentDetails;

    if (!name || !rollNo || !branch || !classYear) {
      setErrorMessage("Please fill out all fields.");
      return;
    }

    try {
      setLoading(true);
      const response = await axios.post("http://localhost:5000/api/students", {
        name,
        roll_no: rollNo,
        branch,
        class: classYear,
      });
      const studentId = response.data._id;

      navigate("/subject-selection", {
        state: { studentId, branch, classYear },
      });
    } catch (error) {
      console.error("Error saving student data", error);
      setErrorMessage("Error saving student data. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div>
      <h2>Step 1: Enter Student Details</h2>
      <input
        type="text"
        placeholder="Name"
        name="name"
        value={studentDetails.name}
        onChange={handleInputChange}
      />
      <input
        type="text"
        placeholder="Roll No."
        name="rollNo"
        value={studentDetails.rollNo}
        onChange={handleInputChange}
      />
      <select
        name="branch"
        value={studentDetails.branch}
        onChange={handleInputChange}
      >
        <option value="">Select Branch</option>
        {branches.map((branchItem) => (
          <option key={branchItem._id} value={branchItem.name}>
            {branchItem.name}
          </option>
        ))}
      </select>
      <select
        name="classYear"
        value={studentDetails.classYear}
        onChange={handleInputChange}
      >
        <option value="">Select Class (Year)</option>
        <option value="1st year">1st Year</option>
        <option value="2nd year">2nd Year</option>
        <option value="3rd year">3rd Year</option>
        <option value="4th year">4th Year</option>
      </select>

      {errorMessage && <div style={{ color: "red" }}>{errorMessage}</div>}
      <button onClick={handleSubmit} disabled={loading}>
        {loading ? "Submitting..." : "Next"}
      </button>
    </div>
  );
};

export default StudentDetails;
