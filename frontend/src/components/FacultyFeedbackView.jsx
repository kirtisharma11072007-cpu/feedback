import  { useEffect, useState } from "react";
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
        const params = new URLSearchParams({
          facultyName: filterData.facultyName || "",
          branch: filterData.branch || "",
          subject: filterData.subject || "",
          division: filterData.division || "",
        });

        const response = await axios.get(`/feedbacks/statistics?${params}`);
        setFeedbackData(response.data);
        setError(null);
      } catch (err) {
        console.error("Error fetching feedback data:", err);
        if (err.response) {
          console.error("Response data:", err.response.data);
        }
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

  if (loading)
    return (
      <div
        className="d-flex justify-content-center align-items-center"
        style={{ minHeight: "200px" }}
      >
        <CSpinner />
      </div>
    );

  if (error)
    return (
      <CCard>
        <CCardBody>
          <div className="text-danger">{error}</div>
        </CCardBody>
      </CCard>
    );

  if (!feedbackData) return null;

  const totals = calculateTotal(feedbackData.ratings);

  return (
    <div>
      <CCard>
        <CCardBody>
          <h4>{feedbackData.facultyName}</h4>
          <p className="text-muted">{feedbackData.details}</p>

          <CTable bordered responsive>
            <thead>
              <tr>
                <th>Question</th>
                <th>1</th>
                <th>2</th>
                <th>3</th>
                <th>4</th>
                <th>5</th>
              </tr>
            </thead>
            <tbody>
              {feedbackData.ratings.map((row, index) => (
                <tr key={index}>
                  <td>{row.question}</td>
                  <td>{row.rating1}</td>
                  <td>{row.rating2}</td>
                  <td>{row.rating3}</td>
                  <td>{row.rating4}</td>
                  <td>{row.rating5}</td>
                </tr>
              ))}
              <tr className="fw-bold">
                <td>TOTAL</td>
                <td>{totals.rating1}</td>
                <td>{totals.rating2}</td>
                <td>{totals.rating3}</td>
                <td>{totals.rating4}</td>
                <td>{totals.rating5}</td>
              </tr>
            </tbody>
          </CTable>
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
  }).isRequired,
};

export default FacultyFeedbackView;
