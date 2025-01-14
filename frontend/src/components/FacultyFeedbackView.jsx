import { useState, useEffect } from "react";
import { CCard, CCardBody, CTable, CSpinner, CForm, CFormSelect, CButton, CCol } from "@coreui/react";
import axios from "axios";
import { toast } from 'react-toastify';

const FacultyFeedbackView = () => {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [filterData, setFilterData] = useState({
    facultyName: '',
    branch: '',
    subject: '',
    division: '',
    year: '',
    batch: ''
  });
  const [feedbackData, setFeedbackData] = useState(null);
  const [showResults, setShowResults] = useState(false);
  const [totals, setTotals] = useState({
    rating1: 0,
    rating2: 0,
    rating3: 0,
    rating4: 0,
    rating5: 0
  });

  // Options for dropdowns
  const [options, setOptions] = useState({
    facultyList: [],
    branches: [],
    subjects: [],
    divisions: [],
    years: [],
    batches: []
  });

  // Fetch initial filter options
  useEffect(() => {
    const fetchFilterData = async () => {
      try {
        setLoading(true);
        const [facultyRes, branchRes, subjectRes, divisionRes, yearRes, batchRes] = await Promise.all([
          axios.get('http://localhost:5000/api/registers/teachers'),
          axios.get('http://localhost:5000/api/branches'),
          axios.get('http://localhost:5000/api/subjects'),
          axios.get('http://localhost:5000/api/divisions'),
          axios.get('http://localhost:5000/api/years'),
          axios.get('http://localhost:5000/api/batches')
        ]);

        setOptions({
          facultyList: facultyRes.data,
          branches: branchRes.data,
          subjects: subjectRes.data,
          divisions: divisionRes.data,
          years: yearRes.data,
          batches: batchRes.data
        });
      } catch (error) {
        console.error('Error fetching filter data:', error);
        setError('Failed to load filter options');
        toast.error('Error loading filter options');
      } finally {
        setLoading(false);
      }
    };

    fetchFilterData();
  }, []);

  useEffect(() => {
    if (feedbackData && feedbackData.ratings) {
      const newTotals = feedbackData.ratings.reduce((acc, row) => ({
        rating1: acc.rating1 + (row.rating1 || 0),
        rating2: acc.rating2 + (row.rating2 || 0),
        rating3: acc.rating3 + (row.rating3 || 0),
        rating4: acc.rating4 + (row.rating4 || 0),
        rating5: acc.rating5 + (row.rating5 || 0),
      }), {
        rating1: 0,
        rating2: 0,
        rating3: 0,
        rating4: 0,
        rating5: 0
      });
      setTotals(newTotals);
    }
  }, [feedbackData]);

  const handleFilterChange = (e) => {
    setFilterData(prev => ({
      ...prev,
      [e.target.name]: e.target.value
    }));
  };

  const handleViewResults = async () => {
    if (!filterData.facultyName && !filterData.branch && !filterData.subject && !filterData.division) {
      toast.error('Please select at least one filter');
      return;
    }

    try {
      setLoading(true);
      const params = new URLSearchParams(filterData);
      const response = await axios.get(`http://localhost:5000/api/feedbacks/statistics?${params}`);

      const names = {
        faculty: options.facultyList.find(f => f._id === filterData.facultyName)?.name,
        branch: options.branches.find(b => b._id === filterData.branch)?.name,
        subject: options.subjects.find(s => s._id === filterData.subject)?.name,
        division: options.divisions.find(d => d._id === filterData.division)?.name,
        year: options.years.find(y => y._id === filterData.year)?.name,
        batch: options.batches.find(b => b._id === filterData.batch)?.name,
      };

      const detailsParts = [];
      if (names.faculty) detailsParts.push(`Professor ${names.faculty}`);
      if (names.branch) detailsParts.push(names.branch);
      if (names.subject) detailsParts.push(names.subject);
      if (names.division) detailsParts.push(`Division ${names.division}`);
      if (names.year) detailsParts.push(`Year ${names.year}`);
      if (names.batch) detailsParts.push(`Batch ${names.batch}`);

      setFeedbackData({
        ...response.data,
        facultyName: names.faculty || "All Faculty",
        details: detailsParts.join(' • ') || "All Sections"
      });
      setShowResults(true);
    } catch (error) {
      console.error('Error fetching feedback:', error);
      toast.error('Failed to fetch feedback data');
    } finally {
      setLoading(false);
    }
  };

  const calculateRowTotal = (row) => {
    return (row.rating1 || 0) + (row.rating2 || 0) + (row.rating3 || 0) +
      (row.rating4 || 0) + (row.rating5 || 0);
  };

  if (loading) {
    return (
      <div className="d-flex justify-content-center align-items-center" style={{ minHeight: "200px" }}>
        <CSpinner />
      </div>
    );
  }

  return (
    <div className="p-4">
      <h4 className="mb-4">Faculty Feedback</h4>

      <CCard className="mb-4">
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
                {options.facultyList.map((faculty) => (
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
                {options.branches.map((branch) => (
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
                {options.subjects.map((subject) => (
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
                {options.divisions.map((division) => (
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
                {options.years.map((year) => (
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
                {options.batches.map((batch) => (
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

      {showResults && feedbackData && (
        <CCard>
          <CCardBody>
            <h4 className="mb-3 text-primary border-bottom pb-2">Faculty Feedback Report</h4>
            <div className="mb-4 bg-light p-3 rounded">
              <p className="mb-1"><strong>Faculty Name:</strong> {feedbackData.facultyName}</p>
              <p className="mb-1"><strong>Details:</strong> {feedbackData.details}</p>
            </div>

            <div className="table-responsive">
              <CTable bordered hover>
                <thead>
                  <tr className="bg-primary text-white">
                    <th style={{ width: "40%" }}>Question</th>
                    <th className="text-center">1</th>
                    <th className="text-center">2</th>
                    <th className="text-center">3</th>
                    <th className="text-center">4</th>
                    <th className="text-center">5</th>
                    <th className="text-center bg-light text-dark">Total</th>
                  </tr>
                </thead>
                <tbody>
                  {feedbackData.ratings.map((row, index) => {
                    const rowTotal = calculateRowTotal(row);
                    return (
                      <tr key={index}>
                        <td>{row.question}</td>
                        <td className="text-center">{row.rating1 || 0}</td>
                        <td className="text-center">{row.rating2 || 0}</td>
                        <td className="text-center">{row.rating3 || 0}</td>
                        <td className="text-center">{row.rating4 || 0}</td>
                        <td className="text-center">{row.rating5 || 0}</td>
                        <td className="text-center fw-bold bg-light">{rowTotal}</td>
                      </tr>
                    );
                  })}
                  <tr className="fw-bold table-secondary">
                    <td>GRAND TOTAL</td>
                    <td className="text-center">{totals.rating1}</td>
                    <td className="text-center">{totals.rating2}</td>
                    <td className="text-center">{totals.rating3}</td>
                    <td className="text-center">{totals.rating4}</td>
                    <td className="text-center">{totals.rating5}</td>
                    <td className="text-center bg-primary text-white">
                      {Object.values(totals).reduce((a, b) => a + b, 0)}
                    </td>
                  </tr>
                </tbody>
              </CTable>
            </div>
          </CCardBody>
        </CCard>
      )}
    </div>
  );
};

export default FacultyFeedbackView;