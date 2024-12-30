import { useState, useEffect, useContext } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import StudentContext from "./StudentContext";
import Sidebar from "./SideBar";
import {
  CCol,
  CButton,
  CForm,
  CFormInput,
  CFormSelect,
  CFormFeedback,
} from "@coreui/react";

const StudentDetails = () => {
  const { studentDetails, setStudentDetails } = useContext(StudentContext);
  const [branches, setBranches] = useState([]);
  const [batches, setBatches] = useState([]);
  const [loading, setLoading] = useState(false);
  const [formErrors, setFormErrors] = useState({});
  const navigate = useNavigate();

  const updateBatches = (division) => {
    const batchOptions = {
      A: ["A1", "A2"],
      B: ["B1", "B2"],
      C: ["C1", "C2"],
      D: ["D1", "D2"],
    };
    setBatches(batchOptions[division] || []);
  };

  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true);
        const branchResponse = await axios.get(
          "http://localhost:5000/api/branches"
        );
        setBranches(branchResponse.data);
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
  };

  const handleSubmit = (e) => {
    e.preventDefault();

    const errors = {};
    if (!studentDetails.name) errors.name = "Please fill this field";
    if (!studentDetails.rollNo) errors.rollNo = "Please fill this field";
    if (!studentDetails.division) errors.division = "Please fill this field";
    if (!studentDetails.branch) errors.branch = "Please fill this field";
    if (!studentDetails.classYear) errors.classYear = "Please fill this field";

    setFormErrors(errors);

    if (Object.keys(errors).length > 0) return;

    navigate("/subject-selection");
  };
  return (
    <div className="d-flex h-screen">
      <Sidebar />
      <main className="flex-1 bg-light p-4">
        <div className="mb-6">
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
                  style={{ width: "33%" }}
                ></div>
              </div>
            </div>

            <div className="flex justify-between text-xs text-gray-600">
              <div>Step 1</div>
              <div>Step 2</div>
              <div>Step 3</div>
            </div>
          </div>
        </div>
        <div className="p-6 bg-white shadow-lg rounded-lg">
          <h2 className="text-2xl font-semibold mb-4">Enter Student Details</h2>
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

            <div className="row mb-4">
              <CCol md={6}>
                <CFormInput
                  type="text"
                  id="rollNo"
                  label="Roll Number"
                  name="rollNo"
                  value={studentDetails.rollNo}
                  onChange={handleInputChange}
                  invalid={formErrors.rollNo}
                  placeholder="Enter roll number"
                />
                {formErrors.rollNo && (
                  <CFormFeedback invalid>{formErrors.rollNo}</CFormFeedback>
                )}
              </CCol>
              <CCol md={6}>
                <CFormInput
                  type="text"
                  id="universityRollNo"
                  label="University Roll Number"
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

            <div className="row mb-4">
              <CCol md={6}>
                <CFormSelect
                  id="branch"
                  label="Branch"
                  name="branch"
                  value={studentDetails.branch}
                  onChange={handleInputChange}
                  invalid={formErrors.branch}
                >
                  <option value="">Select a branch</option>
                  {branches.map((branch) => (
                    <option key={branch.id || branch.name} value={branch.name}>
                      {branch.name}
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
                  <option value="">Select class year</option>
                  {["1st year", "2nd year", "3rd year", "4th year"].map(
                    (year, index) => (
                      <option key={index} value={year}>
                        {year}
                      </option>
                    )
                  )}
                </CFormSelect>
                {formErrors.classYear && (
                  <CFormFeedback invalid>{formErrors.classYear}</CFormFeedback>
                )}
              </CCol>
            </div>

            <div className="row mb-4">
              <CCol md={6}>
                <CFormSelect
                  id="division"
                  label="Division"
                  name="division"
                  value={studentDetails.division}
                  onChange={(e) => {
                    handleInputChange(e);
                    updateBatches(e.target.value);
                  }}
                  invalid={formErrors.division}
                >
                  <option value="">Select a Division</option>
                  <option value="A">A</option>
                  <option value="B">B</option>
                  <option value="C">C</option>
                  <option value="D">D</option>
                </CFormSelect>
                {formErrors.division && (
                  <CFormFeedback invalid>{formErrors.division}</CFormFeedback>
                )}
              </CCol>
              <CCol md={6}>
                <CFormSelect
                  id="batches"
                  label="Batches"
                  name="batches"
                  value={studentDetails.batches}
                  onChange={handleInputChange}
                  invalid={formErrors.batches}
                >
                  <option value="">Select a Batch</option>
                  {batches.map((batch) => (
                    <option key={batch} value={batch}>
                      {batch}
                    </option>
                  ))}
                </CFormSelect>
                {formErrors.batches && (
                  <CFormFeedback invalid>{formErrors.batches}</CFormFeedback>
                )}
              </CCol>
            </div>



            <div className="mt-4 flex justify-between">
              <CButton
                color="secondary"
                type="button"
                onClick={() => navigate(-1)} // Go back
                disabled={true} // Disable the button
              >
                Previous
              </CButton>
              <CButton
                color="primary"
                type="submit"
                disabled={loading}
              >
                Next
              </CButton>
            </div>
          </CForm>
        </div>
      </main>
    </div>
  );
};

export default StudentDetails;