import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { CButton, CContainer, CRow, CCol, CCard, CCardBody, CForm, CFormSelect, CSpinner } from "@coreui/react";
import { FaDownload } from 'react-icons/fa';
import axios from 'axios';
import { toast } from 'react-toastify';
import AllocationTable from "./AllocationTable";
import FacultyFeedbackView from "./FacultyFeedbackView";

const AdminDashboard = () => {
  const navigate = useNavigate();
  const [activeView, setActiveView] = useState('dashboard');
  const [filterData, setFilterData] = useState({
    facultyName: '',
    branch: '',
    subject: '',
    division: '',
    year: '',
    batch: ''
  });
  const [loading, setLoading] = useState(false);
  const [facultyList, setFacultyList] = useState([]);
  const [branches, setBranches] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [divisions, setDivisions] = useState([]);
  const [years, setYears] = useState([]);
  const [batches, setBatches] = useState([]);

  useEffect(() => {
    const token = localStorage.getItem("token");
    if (!token) {
      navigate("/login");
    } else {
      fetchFilterData();
    }
  }, [navigate]);

  const fetchFilterData = async () => {
    try {
      setLoading(true);
      const [facultyRes, branchRes, subjectRes, divisionRes, yearRes, batchRes] = await Promise.all([
        axios.get('/registers/teachers'),
        axios.get('/branches'),
        axios.get('/subjects'),
        axios.get('/divisions'),
        axios.get('/years'),
        axios.get('/batches')
      ]);

      setFacultyList(facultyRes.data);
      setBranches(branchRes.data);
      setSubjects(subjectRes.data);
      setDivisions(divisionRes.data);
      setYears(yearRes.data);
      setBatches(batchRes.data);
    } catch (error) {
      console.error('Error fetching filter data:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem("token");
    navigate("/login");
  };

  const handleFilterChange = (e) => {
    setFilterData({
      ...filterData,
      [e.target.name]: e.target.value
    });
  };

  const handleViewResults = () => {
    if (filterData.facultyName || filterData.branch || filterData.subject || filterData.division) {
      setActiveView('facultyView');
    }
  };

  const handleDownloadReports = async () => {
    try {
      setLoading(true);
      const response = await axios.get('/feedbacks/download', {
        responseType: 'blob', // Important for handling file downloads
      });

      // Create a blob from the response data
      const blob = new Blob([response.data], { type: 'application/vnd.ms-excel' });
      
      // Create a temporary URL for the blob
      const url = window.URL.createObjectURL(blob);
      
      // Create a temporary link element
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `feedback_reports_${new Date().toISOString().split('T')[0]}.xlsx`);
      
      // Append link to body, click it, and remove it
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      
      // Clean up the URL
      window.URL.revokeObjectURL(url);
    } catch (error) {
      console.error('Error downloading reports:', error);
      toast.error('Failed to download reports');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="d-flex" style={{ minHeight: "100vh" }}>
      {/* Sidebar */}
      <div className="sidebar bg-light p-3" style={{ width: "250px", borderRight: "1px solid #dee2e6" }}>
        <h3 className="mb-4">Admin Dashboard</h3>
        <div className="d-flex flex-column gap-2">
          <Link to="/allocation">
            <CButton color="primary" className="w-100">
              Create Allocation
            </CButton>
          </Link>
          <CButton 
            color="info" 
            className="w-100"
            onClick={() => setActiveView('allocations')}
          >
            View Allocations
          </CButton>
          <CButton 
            color="success" 
            className="w-100"
            onClick={() => setActiveView('facultyFeedback')}
          >
            Faculty Feedback
          </CButton>
          <CButton 
            color="success" 
            className="w-100 mt-2"
            onClick={handleDownloadReports}
            disabled={loading}
          >
            <FaDownload className="me-2" />
            {loading ? 'Downloading...' : 'Download Reports'}
          </CButton>
          <CButton 
            onClick={handleLogout} 
            color="danger" 
            className="w-100 mt-3"
          >
            Logout
          </CButton>
        </div>
      </div>

      {/* Main Content */}
      <div className="content flex-grow-1 p-4">
        <CContainer>
          {loading ? (
            <div className="d-flex justify-content-center">
              <CSpinner />
            </div>
          ) : activeView === 'allocations' ? (
            <div>
              <h4 className="mb-4">Allocation List</h4>
              <AllocationTable />
            </div>
          ) : activeView === 'facultyFeedback' ? (
            <div>
              <h4 className="mb-4">Faculty Feedback Filters</h4>
              <CCard>
                <CCardBody>
                  <CForm className="row g-3">
                    <CCol md={6}>
                      <CFormSelect
                        name="facultyName"
                        label="Faculty Name"
                        value={filterData.facultyName}
                        onChange={handleFilterChange}
                      >
                        <option value="">Select Faculty</option>
                        {facultyList.map((faculty) => (
                          <option key={faculty._id} value={faculty._id}>
                            {faculty.name}
                          </option>
                        ))}
                      </CFormSelect>
                    </CCol>
                    <CCol md={6}>
                      <CFormSelect
                        name="branch"
                        label="Branch"
                        value={filterData.branch}
                        onChange={handleFilterChange}
                      >
                        <option value="">Select Branch</option>
                        {branches.map((branch) => (
                          <option key={branch._id} value={branch._id}>
                            {branch.name}
                          </option>
                        ))}
                      </CFormSelect>
                    </CCol>
                    <CCol md={6}>
                      <CFormSelect
                        name="subject"
                        label="Subject"
                        value={filterData.subject}
                        onChange={handleFilterChange}
                      >
                        <option value="">Select Subject</option>
                        {subjects.map((subject) => (
                          <option key={subject._id} value={subject._id}>
                            {subject.name}
                          </option>
                        ))}
                      </CFormSelect>
                    </CCol>
                    <CCol md={6}>
                      <CFormSelect
                        name="division"
                        label="Division"
                        value={filterData.division}
                        onChange={handleFilterChange}
                      >
                        <option value="">Select Division</option>
                        {divisions.map((division) => (
                          <option key={division._id} value={division._id}>
                            {division.name}
                          </option>
                        ))}
                      </CFormSelect>
                    </CCol>
                    <CCol md={6}>
                      <CFormSelect
                        name="year"
                        label="Year"
                        value={filterData.year}
                        onChange={handleFilterChange}
                      >
                        <option value="">Select Year</option>
                        {years.map((year) => (
                          <option key={year._id} value={year._id}>
                            {year.name}
                          </option>
                        ))}
                      </CFormSelect>
                    </CCol>
                    <CCol md={6}>
                      <CFormSelect
                        name="batch"
                        label="Batch"
                        value={filterData.batch}
                        onChange={handleFilterChange}
                      >
                        <option value="">Select Batch</option>
                        {batches.map((batch) => (
                          <option key={batch._id} value={batch._id}>
                            {batch.name}
                          </option>
                        ))}
                      </CFormSelect>
                    </CCol>
                    <CCol xs={12}>
                      <CButton 
                        color="primary" 
                        onClick={handleViewResults}
                        disabled={!filterData.facultyName && !filterData.branch && !filterData.subject && !filterData.division}
                      >
                        View Results
                      </CButton>
                    </CCol>
                  </CForm>
                </CCardBody>
              </CCard>
            </div>
          ) : activeView === 'facultyView' ? (
            <FacultyFeedbackView filterData={filterData} />
          ) : (
            <CRow>
              <CCol>
                <CCard>
                  <CCardBody>
                    <h4>Welcome to Admin Dashboard</h4>
                    <p>Select an option from the sidebar to get started.</p>
                  </CCardBody>
                </CCard>
              </CCol>
            </CRow>
          )}
        </CContainer>
      </div>
    </div>
  );
};

export default AdminDashboard;
