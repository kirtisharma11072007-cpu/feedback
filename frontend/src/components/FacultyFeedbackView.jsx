import { useEffect, useState } from "react";
import PropTypes from 'prop-types';
import { CCard, CCardBody, CTable, CSpinner } from "@coreui/react";
import axios from "axios";

const FacultyFeedbackView = ({ filterData }) => {
  const [feedbackData, setFeedbackData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const fetchFeedbackData = async () => {
      try {
        setLoading(true);
        
        // Fetch reference data in parallel
        const fetchPromises = [];
        const names = {};

        if (filterData.facultyName) {
          fetchPromises.push(
            axios.get(`/registers/teachers/${filterData.facultyName}`)
              .then(res => { names.faculty = res.data.name; })
          );
        }
        if (filterData.branch) {
          fetchPromises.push(
            axios.get(`/branches/${filterData.branch}`)
              .then(res => { names.branch = res.data.name; })
          );
        }
        if (filterData.subject) {
          fetchPromises.push(
            axios.get(`/subjects/${filterData.subject}`)
              .then(res => { names.subject = res.data.name; })
          );
        }
        if (filterData.division) {
          fetchPromises.push(
            axios.get(`/divisions/${filterData.division}`)
              .then(res => { names.division = res.data.name; })
          );
        }
        if (filterData.year) {
          fetchPromises.push(
            axios.get(`/years/${filterData.year}`)
              .then(res => { names.year = res.data.name; })
          );
        }
        if (filterData.batch) {
          fetchPromises.push(
            axios.get(`/batches/${filterData.batch}`)
              .then(res => { names.batch = res.data.name; })
          );
        }

        await Promise.all(fetchPromises);

        // Create details array with available names
        const detailsParts = [];
        if (names.faculty) detailsParts.push(`Professor ${names.faculty}`);
        if (names.branch) detailsParts.push(names.branch);
        if (names.subject) detailsParts.push(names.subject);
        if (names.division) detailsParts.push(`Division ${names.division}`);
        if (names.year) detailsParts.push(`Year ${names.year}`);
        if (names.batch) detailsParts.push(`Batch ${names.batch}`);

        const params = new URLSearchParams(filterData);
        const response = await axios.get(`/feedbacks/statistics?${params}`);

        setFeedbackData({
          ...response.data,
          facultyName: names.faculty || "All Faculty",
          details: detailsParts.join(' • ') || "All Sections"
        });
        
        setError(null);
      } catch (err) {
        console.error("Error fetching feedback data:", err);
        setError("Failed to load feedback data. Please try again.");
      } finally {
        setLoading(false);
      }
    };

    if (filterData) {
      fetchFeedbackData();
    }
  }, [filterData]);

  const calculateTotal = (ratings) => {
    return ratings.reduce((acc, curr) => ({
      rating1: acc.rating1 + curr.rating1,
      rating2: acc.rating2 + curr.rating2,
      rating3: acc.rating3 + curr.rating3,
      rating4: acc.rating4 + curr.rating4,
      rating5: acc.rating5 + curr.rating5,
    }));
  };

  const calculateRowTotal = (row) => {
    return row.rating1 + row.rating2 + row.rating3 + row.rating4 + row.rating5;
  };

  if (loading) {
    return (
      <div
        className="d-flex justify-content-center align-items-center"
        style={{ minHeight: "200px" }}
      >
        <CSpinner />
      </div>
    );
  }

  if (error) {
    return (
      <CCard>
        <CCardBody>
          <div className="text-danger">{error}</div>
        </CCardBody>
      </CCard>
    );
  }

  if (!feedbackData) return null;

  const totals = calculateTotal(feedbackData.ratings);

  return (
    <div className="feedback-view p-3">
      <CCard className="shadow-sm">
        <CCardBody>
          <h4 className="mb-3 text-primary border-bottom pb-2">Faculty Feedback Report</h4>
          <div className="mb-4 bg-light p-3 rounded">
            <p className="mb-1"><strong className="text-secondary">Faculty Name:</strong> {feedbackData.facultyName}</p>
            <p className="mb-1"><strong className="text-secondary">Details:</strong> {feedbackData.details}</p>
          </div>

          <div className="table-responsive">
            <CTable bordered hover className="border">
              <thead>
                <tr className="bg-primary text-white">
                  <th style={{width: "40%"}}>Question</th>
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
                      <td className="text-center">{row.rating1}</td>
                      <td className="text-center">{row.rating2}</td>
                      <td className="text-center">{row.rating3}</td>
                      <td className="text-center">{row.rating4}</td>
                      <td className="text-center">{row.rating5}</td>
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
    </div>
  );
};

FacultyFeedbackView.propTypes = {
  filterData: PropTypes.shape({
    facultyName: PropTypes.string,
    branch: PropTypes.string,
    subject: PropTypes.string,
    division: PropTypes.string,
    year: PropTypes.string,
    batch: PropTypes.string,
  }).isRequired,
};

export default FacultyFeedbackView;