import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import { Link } from "react-router-dom";
import Sidebar from "./SideBar";

const StudentDetails = () => {
  const [studentDetails, setStudentDetails] = useState({
    name: "",
    rollNo: "",
    universityRollNo: "",
    branch: "",
    classYear: "",
    division: "",
    batch: "",
  });

  const [branches, setBranches] = useState([]);
  const [divisions, setDivisions] = useState([]);
  const [batches, setBatches] = useState([]);
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const navigate = useNavigate();

  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true);
        const branchResponse = await axios.get(
          "http://localhost:5000/api/branches"
        );
        setBranches(branchResponse.data);

        const divisionResponse = await axios.get(
          "http://localhost:5000/api/divisions"
        );
        setDivisions(divisionResponse.data);

        const batchResponse = await axios.get(
          "http://localhost:5000/api/batches"
        );
        setBatches(batchResponse.data);
      } catch (error) {
        console.error("Error fetching data", error);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, []);

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setStudentDetails((prevState) => ({
      ...prevState,
      batch: "",
      [name]: value,
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault(); // Prevent form submission

    const {
      name,
      rollNo,
      universityRollNo,
      branch,
      classYear,
      division,
      batch,
    } = studentDetails;

    if (
      !name ||
      !rollNo ||
      !universityRollNo ||
      !branch ||
      !classYear ||
      !division ||
      !batch
    ) {
      setErrorMessage("Please fill out all fields.");
      return; // Prevent further execution if validation fails
    }

    try {
      setLoading(true);
      const response = await axios.post("http://localhost:5000/api/students", {
        name,
        roll_no: rollNo,
        university_roll_no: universityRollNo,
        branch,
        class: classYear,
        division,
        batch,
      });

      const studentId = response.data._id;

      navigate("/subject-selection", {
        state: { studentId, branch, classYear, division, batch },
      });
    } catch (error) {
      console.error("Error submitting student details", error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex h-screen">
      <Sidebar />




      <main className="flex-1 bg-gray-100">
        <div className="bg-blue-600 text-white p-4">
          <div className="text-center mb-2">Step 1: Student Details</div>
          <div className="w-full h-2 bg-gray-300">
            <div className="w-1/3 h-full bg-blue-500"></div>
          </div>
        </div>

        <div className="p-8">
          <h2 className="text-2xl font-bold mb-4">Enter Student Details</h2>
          <form className="space-y-4 bg-white p-6 shadow rounded">
            <div className="grid grid-cols-2 gap-4">
              <input
                type="text"
                placeholder="Name"
                name="name"
                value={studentDetails.name}
                onChange={handleInputChange}
                className="p-2 border rounded w-full"
              />

              <input
                type="text"
                placeholder="Roll No."
                name="rollNo"
                value={studentDetails.rollNo}
                onChange={handleInputChange}
                className="border p-2 rounded w-full"
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <input
                type="text"
                placeholder="University Roll No."
                name="universityRollNo"
                value={studentDetails.universityRollNo}
                onChange={handleInputChange}
                className="p-2 border rounded w-full"
              />
            </div>

            <select
              className="p-2 border rounded w-full"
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
            <div className="grid grid-cols-3 gap-4">
              <select
                className="p-2 border rounded w-full"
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
              <select
                className="p-2 border rounded w-full"
                name="division"
                value={studentDetails.division}
                onChange={(e) => {
                  handleInputChange(e);
                  const { value } = e.target;
                  const divisionBatches = {
                    A: ["A1", "A2"],
                    B: ["B1", "B2"],
                    C: ["C1", "C2"],
                  };
                  setBatches(divisionBatches[value] || []);
                }}
              >
                <option value="">Select Division</option>
                <option value="A">A</option>
                <option value="B">B</option>
                <option value="C">C</option>
              </select>
            </div>
            {studentDetails.division && (
              <select
                className="p-2 border rounded w-full"
                name="batch"
                value={studentDetails.batch}
                onChange={handleInputChange}
              >
                <option value="">Select Batch</option>
                {batches.map((batch, index) => (
                  <option key={index} value={batch}>
                    {batch}
                  </option>
                ))}
              </select>
            )}
            {errorMessage && (
              <div className="text-red-500 mt-4">{errorMessage}</div>
            )}
            <button
              onClick={handleSubmit}
              disabled={loading}
              className="bg-blue-600 text-white py-2 px-4 rounded mt-6 hover:bg-blue-700"
            >
              {loading ? "Submitting..." : "Next"}
            </button>
          </form>
        </div>
      </main>
    </div>
  );
};

export default StudentDetails;
