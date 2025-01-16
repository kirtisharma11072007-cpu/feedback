import React, { useState, useEffect } from 'react'
import {
  CModalBody,
  CSpinner,
  CAlert,
  CTable,
  CTableHead,
  CTableBody,
  CTableRow,
  CTableHeaderCell,
  CTableDataCell,
} from '@coreui/react'
import axios from '../utils'
import PropTypes from 'prop-types'
import ExportButtons from './ExportButtons'

const StudentFeedbackReportView = ({ feedbackData }) => {
  const [loading, setLoading] = useState(true)
  const [questions, setQuestions] = useState([])
  const [error, setError] = useState(null)
  const [institution, setInstitution] = useState(null)

  useEffect(() => {
    const fetchInstitution = async () => {
      try {
        const response = await axios.get('http://localhost:5000/api/institution')
        setInstitution(response.data)
      } catch (error) {
        console.error('Error fetching institution:', error)
      }
    }
    fetchInstitution()
  }, [])

  useEffect(() => {
    const fetchQuestions = async () => {
      try {
        const response = await axios.get('http://localhost:5000/api/questions')
        setQuestions(response.data)
      } catch (error) {
        console.error('Error fetching questions:', error)
        setError('Failed to load questions')
      } finally {
        setLoading(false)
      }
    }

    fetchQuestions()
  }, [])

  const prepareExportData = () => {
    const headers = [
      ['Form Details'],
      [`Academic Year: ${feedbackData.academic_year || 'N/A'}`],
      [`Semester: ${feedbackData.semester || 'N/A'}`],
      ['Student Details'],
      [`Name: ${feedbackData.student_id?.name || 'N/A'}`],
      [`Roll No: ${feedbackData.student_id?.rollNo || 'N/A'}`],
      [`URN: ${feedbackData.student_id?.universityRollNo || 'N/A'}`],
      [`Branch: ${feedbackData.branch || 'N/A'}`],
      [`Year: ${feedbackData.year || 'N/A'}`],
      [`Division: ${feedbackData.division || 'N/A'}`],
      [`Batch: ${feedbackData.batch || 'N/A'}`],
    ]

    const rows = questions.map((question, index) => [
      `${index + 1}. ${question.question_text}`,
      ...feedbackData.feedback.map((fb) => {
        const rating = fb.ratings.find((r) => r.question === question.question_text)?.rating
        return rating || 'N/A'
      }),
    ])

    const additionalFeedback = feedbackData.additional_feedback
      ? [['Additional Feedback:'], [feedbackData.additional_feedback], ['']]
      : []

    return [...headers, ...additionalFeedback, ...rows]
  }

  if (loading) {
    return (
      <div className="text-center p-4">
        <CSpinner />
      </div>
    )
  }

  if (error) {
    return <CAlert color="danger">{error}</CAlert>
  }

  if (!feedbackData || !feedbackData.feedback) {
    return <CAlert color="warning">No feedback data available</CAlert>
  }

  return (
    <CModalBody>
      <div id="feedbackReportView">
        <div className="text-center">
          <h5 className="mb-1 fw-bold text-primary">{institution.college_name}</h5>
          <p className="small text-muted mb-3">{institution.college_address}</p>
          <h3 className="mb-1 fw-bold small text-bold">STUDENT FEEDBACK REPORT</h3>
        </div>
        <div className="alert alert-info mb-4">
          <div className="row g-3">
            <div className="col-md-6">
              <strong>Name:</strong> {feedbackData.student_id?.name}
            </div>
            <div className="col-md-3">
              <strong>Roll No:</strong> {feedbackData.student_id?.rollNo}
            </div>
            <div className="col-md-3">
              <strong>University Roll Number:</strong> {feedbackData.student_id?.universityRollNo}
            </div>
            <div className="col-md-3">
              <strong>Branch:</strong> {feedbackData.branch}
            </div>
            <div className="col-md-3">
              <strong>Year:</strong> {feedbackData.year}
            </div>
            <div className="col-md-3">
              <strong>Division:</strong> {feedbackData.division}
            </div>
            <div className="col-md-3">
              <strong>Batch:</strong> {feedbackData.batch_id?.name || feedbackData.batch || 'N/A'}
            </div>
          </div>
        </div>

        <div className="table-responsive">
          <CTable bordered>
            <CTableHead>
              <CTableRow>
                <CTableHeaderCell style={{ width: '50px' }}>#</CTableHeaderCell>
                <CTableHeaderCell>Question</CTableHeaderCell>
                {feedbackData.feedback.map((fb, index) => (
                  <CTableHeaderCell
                    key={index}
                    className="text-center"
                    style={{ minWidth: '200px' }}
                  >
                    <div>{fb.subject_name}</div>
                    <small className="text-muted">{fb.teacher_name}</small>
                  </CTableHeaderCell>
                ))}
              </CTableRow>
            </CTableHead>
            <CTableBody>
              {questions.map((question, qIndex) => (
                <CTableRow key={qIndex}>
                  <CTableDataCell className="text-center">{qIndex + 1}</CTableDataCell>
                  <CTableDataCell>{question.question_text}</CTableDataCell>
                  {feedbackData.feedback.map((fb, fbIndex) => {
                    const rating = fb.ratings.find(
                      (r) => r.question === question.question_text,
                    )?.rating
                    return (
                      <CTableDataCell key={fbIndex} className="text-center">
                        {rating || 'N/A'}
                      </CTableDataCell>
                    )
                  })}
                </CTableRow>
              ))}
            </CTableBody>
          </CTable>
        </div>

        {feedbackData.additional_feedback && (
          <div className="mt-4">
            <h5>Additional Feedback:</h5>
            <div className="p-3 bg-light rounded">{feedbackData.additional_feedback}</div>
          </div>
        )}
      </div>

      <div className="mt-4 d-flex justify-content-end">
        <ExportButtons
          elementId="feedbackReportView"
          filename={`Student_Feedback_${feedbackData.student_id?.rollNo || 'Report'}`}
          reportTitle="Student Feedback Details"
          excelData={prepareExportData()}
          institution={null}
        />
      </div>
    </CModalBody>
  )
}

StudentFeedbackReportView.propTypes = {
  feedbackData: PropTypes.shape({
    form_name: PropTypes.string,
    form_type: PropTypes.string,
    academic_year: PropTypes.string,
    semester: PropTypes.string,
    student_id: PropTypes.shape({
      name: PropTypes.string,
      rollNo: PropTypes.string,
      universityRollNo: PropTypes.string,
      batch: PropTypes.string,
    }),
    branch: PropTypes.string,
    year: PropTypes.string,
    division: PropTypes.string,
    batch: PropTypes.string,
    feedback: PropTypes.arrayOf(
      PropTypes.shape({
        subject_name: PropTypes.string,
        teacher_name: PropTypes.string,
        ratings: PropTypes.arrayOf(
          PropTypes.shape({
            question: PropTypes.string,
            rating: PropTypes.number,
          }),
        ),
      }),
    ),
    additional_feedback: PropTypes.string,
  }),
}

export default StudentFeedbackReportView
