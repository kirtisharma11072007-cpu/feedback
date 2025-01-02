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
  const [years, setYears] = useState([]);
  const [divisions, setDivisions] = useState([]);
  const [batches, setBatches] = useState([]);
  const [filteredBatches, setFilteredBatches] = useState([]); // State to hold the filtered batches
  const [loading, setLoading] = useState(false);
  const [formErrors, setFormErrors] = useState({});
  const navigate = useNavigate();

  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true);
        const branchResponse = await axios.get("http://localhost:5000/api/branches");
        const yearResponse = await axios.get("http://localhost:5000/api/years");
        const divisionResponse = await axios.get("http://localhost:5000/api/divisions");
        const batchResponse = await axios.get("http://localhost:5000/api/batches");

        setBranches(branchResponse.data);
        setYears(yearResponse.data);
        setDivisions(divisionResponse.data);
        setBatches(batchResponse.data); // Store all batches here
      } catch (error) {
        console.error("Error fetching data", error);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, []);

  // Update filtered batches whenever branch is selected
  useEffect(() => {
    if (studentDetails.branch) {
      const filtered = batches.filter((batch) => batch.branchId === studentDetails.branch);
      setFilteredBatches(filtered); // Set filtered batches based on the selected branch
    } else {
      setFilteredBatches([]); // Clear filtered batches if no branch is selected
    }
  }, [studentDetails.branch, batches]); // Re-run when branch or batches change

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setStudentDetails((prevState) => ({
      ...prevState,
      [name]: value,
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    const errors = {};
    if (!studentDetails.name) errors.name = "Please fill this field";
    if (!studentDetails.rollNo) errors.rollNo = "Please fill this field";
    if (!studentDetails.division) errors.division = "Please fill this field";
    if (!studentDetails.year) errors.year = "Please fill this field";
    if (!studentDetails.branch) errors.branch = "Please fill this field";
    if (!studentDetails.batches) errors.batches = "Please select a batch";

    setFormErrors(errors);

    if (Object.keys(errors).length === 0) {
      setLoading(true);
      try {
        navigate("/subject-selection");
      } catch (err) {
        console.error("Navigation error", err);
      } finally {
        setLoading(false);
      }
    }
  };

  const isFormValid = () => {
    return (
      studentDetails.name &&
      studentDetails.rollNo &&
      studentDetails.division &&
      studentDetails.year &&
      studentDetails.branch &&
      studentDetails.batches
    );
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
              {formErrors.name && <CFormFeedback invalid>{formErrors.name}</CFormFeedback>}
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
                {formErrors.rollNo && <CFormFeedback invalid>{formErrors.rollNo}</CFormFeedback>}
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
                  <CFormFeedback invalid>{formErrors.universityRollNo}</CFormFeedback>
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
                    <option key={branch.id} value={branch.id}>
                      {branch.name}
                    </option>
                  ))}
                </CFormSelect>
                {formErrors.branch && <CFormFeedback invalid>{formErrors.branch}</CFormFeedback>}
              </CCol>

              <CCol md={6}>
                <CFormSelect
                  id="year"
                  label="Year"
                  name="year"
                  value={studentDetails.year}
                  onChange={handleInputChange}
                  invalid={formErrors.year}
                >
                  <option value="">Select a Year</option>
                  {years.map((year) => (
                    <option key={year._id} value={year.name}>
                      {year.name}
                    </option>
                  ))}
                </CFormSelect>
                {formErrors.year && <CFormFeedback invalid>{formErrors.year}</CFormFeedback>}
              </CCol>
            </div>

            <div className="row mb-4">
              <CCol md={6}>
                <CFormSelect
                  id="division"
                  label="Division"
                  name="division"
                  value={studentDetails.division}
                  onChange={handleInputChange}
                  invalid={formErrors.division}
                >
                  <option value="">Select a Division</option>
                  {divisions.map((division) => (
                    <option key={division._id} value={division.name}>
                      {division.name}
                    </option>
                  ))}
                </CFormSelect>
                {formErrors.division && <CFormFeedback invalid>{formErrors.division}</CFormFeedback>}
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
                  {filteredBatches.length === 0 ? (
                    <option disabled>No batches available for this branch</option>
                  ) : (
                    filteredBatches.map((batch) => (
                      <option key={batch._id} value={batch.name}>
                        {batch.name}
                      </option>
                    ))
                  )}
                </CFormSelect>
                {formErrors.batches && <CFormFeedback invalid>{formErrors.batches}</CFormFeedback>}
              </CCol>
            </div>

            <div className="mt-4 flex justify-between">
              <CButton
                color="secondary"
                type="button"
                onClick={() => navigate(-1)}
                disabled={true}
              >
                Previous
              </CButton>
              <CButton
                color="primary"
                type="submit"
                disabled={loading || !isFormValid()}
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
