import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import Sidebar from "./SideBar";
import {
  CCol,
  CButton,
  CForm,
  CFormInput,
  CFormLabel,
  CFormSelect,
  CFormFeedback,
} from "@coreui/react";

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
  const [divisionBatches, setDivisionBatches] = useState({});
  const [loading, setLoading] = useState(false);
  const [formErrors, setFormErrors] = useState({});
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
      [name]: value,
    }));

    if (name === "division") {
      setBatches(divisionBatches[value] || []); // Set the batch options dynamically
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    const errors = {};
    if (!studentDetails.name) errors.name = "Please fill this field";
    if (!studentDetails.rollNo) errors.rollNo = "Please fill this field";
    if (!studentDetails.universityRollNo)
      errors.universityRollNo = "Please fill this field";
    if (!studentDetails.branch) errors.branch = "Please fill this field";
    if (!studentDetails.classYear) errors.classYear = "Please fill this field";
    if (!studentDetails.division) errors.division = "Please fill this field";
    if (!studentDetails.batch) errors.batch = "Please fill this field";

    setFormErrors(errors);

    if (Object.keys(errors).length > 0) return;

    try {
      setLoading(true);
      const response = await axios.post("http://localhost:5000/api/students", {
        name: studentDetails.name,
        rollNo: studentDetails.rollNo,
        university_roll_no: studentDetails.universityRollNo,
        branch: studentDetails.branch,
        class: studentDetails.classYear,
        division: studentDetails.division,
        batch: studentDetails.batch,
      });

      const studentId = response.data._id;
      console.log(response.data);
      navigate("/subject-selection", {
        state: {
          name: studentDetails.name,
          rollNo: response.data.rollNo,
          studentId,
          branch: studentDetails.branch,
          classYear: studentDetails.classYear,
          division: studentDetails.division,
          batch: studentDetails.batch,
        },
      });
    } catch (error) {
      console.error("Error submitting student details", error);
    } finally {
      setLoading(false);
    }
  };

  const handlePrevious = () => {
    // Navigate to the previous page without resetting form data
    navigate(-1);
  };

  return (
    <div className="d-flex h-screen">
      <Sidebar />
      <main className="flex-1 bg-light p-4">
        <div className="mb-6">
          {/* Progress Bar */}
          <div className="relative pt-1">
            <div className="flex mb-2 items-center justify-between">
              <span className="text-xs font-semibold inline-block py-1 px-2 uppercase rounded-full text-blue-600 bg-blue-200">
                Step 1: Personal Info
              </span>
              <span className="text-xs font-semibold inline-block py-1 px-2 uppercase rounded-full text-blue-600 bg-blue-200">
                Step 2: Subject Selection
              </span>
              <span className="text-xs font-semibold inline-block py-1 px-2 uppercase rounded-full text-blue-600 bg-blue-200">
                Step 3: Feedback & Submit
              </span>
            </div>
            <div className="flex mb-2">
              <div className="w-full h-2 bg-gray-300 rounded-full">
                <div
                  className="h-full bg-blue-600 rounded-full transition-all ease-in-out"
                  style={{ width: "33%" }} // Dynamically adjust based on current step
                ></div>
              </div>
            </div>
            <div className="flex justify-between text-xs text-gray-600">
              <div>Step 1</div>
              <div>Step 2</div>
              <div>Step 3</div>
            </div>
          </div>

          <div className="p-6 bg-white shadow-lg rounded-lg">
            <h2 className="text-2xl font-semibold mb-4">
              Enter Student Details
            </h2>
            <CForm onSubmit={handleSubmit}>
              <CCol md={12} className="mb-4">
                <CFormInput
                  type="text"
                  id="name"
                  label="Name"
                  name="name"
                  value={studentDetails.name}
                  onChange={handleInputChange}
                  invalid={formErrors.name}
                  placeholder="Enter student's full name"
                />
                {formErrors.name && (
                  <CFormFeedback invalid>{formErrors.name}</CFormFeedback>
                )}
              </CCol>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                <CCol md={6}>
                  <CFormInput
                    type="text"
                    id="rollNo"
                    label="Roll No."
                    name="rollNo"
                    value={studentDetails.rollNo}
                    onChange={handleInputChange}
                    invalid={formErrors.rollNo}
                    placeholder="Enter student's roll number"
                  />
                  {formErrors.rollNo && (
                    <CFormFeedback invalid>{formErrors.rollNo}</CFormFeedback>
                  )}
                </CCol>
                <CCol md={6}>
                  <CFormInput
                    type="text"
                    id="universityRollNo"
                    label="University Roll No."
                    name="universityRollNo"
                    value={studentDetails.universityRollNo}
                    onChange={handleInputChange}
                    invalid={formErrors.universityRollNo}
                    placeholder="Enter university roll number"
                  />
                  {formErrors.universityRollNo && (
                    <CFormFeedback invalid>
                      {formErrors.universityRollNo}
                    </CFormFeedback>
                  )}
                </CCol>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                <CCol md={6}>
                  <CFormSelect
                    id="branch"
                    label="Branch"
                    name="branch"
                    value={studentDetails.branch}
                    onChange={handleInputChange}
                    invalid={formErrors.branch}
                  >
                    <option value="">Select Branch</option>
                    {branches.map((branchItem) => (
                      <option key={branchItem._id} value={branchItem.name}>
                        {branchItem.name}
                      </option>
                    ))}
                  </CFormSelect>
                  {formErrors.branch && (
                    <CFormFeedback invalid>{formErrors.branch}</CFormFeedback>
                  )}
                </CCol>

                <CCol md={6}>
                  <CFormSelect
                    id="classYear"
                    label="Class Year"
                    name="classYear"
                    value={studentDetails.classYear}
                    onChange={handleInputChange}
                    invalid={formErrors.classYear}
                  >
                    <option value="">Select Class (Year)</option>
                    <option value="1st year">1st Year</option>
                    <option value="2nd year">2nd Year</option>
                    <option value="3rd year">3rd Year</option>
                    <option value="4th year">4th Year</option>
                  </CFormSelect>
                  {formErrors.classYear && (
                    <CFormFeedback invalid>
                      {formErrors.classYear}
                    </CFormFeedback>
                  )}
                </CCol>
              </div>
              <div className="grid grid-cols-2 gap-4 mb-4">
                <CCol md={6}>
                  <CFormSelect
                    id="division"
                    label="Division"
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
                    invalid={formErrors.division}
                  >
                    <option value="">Select Division</option>
                    <option value="A">A</option>
                    <option value="B">B</option>
                    <option value="C">C</option>
                  </CFormSelect>
                  {formErrors.division && (
                    <CFormFeedback invalid>{formErrors.division}</CFormFeedback>
                  )}
                </CCol>

                <CCol md={6}>
                  <CFormSelect
                    id="batch"
                    label="Batch"
                    name="batch"
                    value={studentDetails.batch}
                    onChange={handleInputChange}
                    invalid={formErrors.batch}
                  >
                    <option value="">Select Batch</option>
                    {batches.map((batch, index) => (
                      <option key={index} value={batch}>
                        {batch}
                      </option>
                    ))}
                  </CFormSelect>
                  {formErrors.batch && (
                    <CFormFeedback invalid>{formErrors.batch}</CFormFeedback>
                  )}
                </CCol>
              </div>

              <CButton
                color="secondary"
                onClick={handlePrevious} // Implement the previous button functionality
                className="mt-4 mr-4"
              >
                Previous
              </CButton>

              <CButton
                color="primary"
                type="submit"
                disabled={loading}
                className="mt-4"
              >
                {loading ? "Submitting..." : "Submit"}
              </CButton>
            </CForm>
          </div>
        </div>
      </main>
    </div>
  );
};

export default StudentDetails;
