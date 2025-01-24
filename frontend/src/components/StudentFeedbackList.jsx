import React, { useState, useEffect } from 'react'
import {
  CCard,
  CCardBody,
  CFormSelect,
  CTable,
  CTableHead,
  CTableBody,
  CTableRow,
  CTableHeaderCell,
  CTableDataCell,
  CButton,
  CTooltip,
  CSpinner,
  CModal,
  CModalHeader,
  CModalBody,
  CModalFooter,
} from '@coreui/react'
import axios from '../utils'
import { toast } from 'react-toastify'
import StudentFeedbackReportView from './StudentFeedbackReportView'
import '../styles/CustomTooltip.css'

const StudentFeedbackList = () => {
  const [loading, setLoading] = useState(true)
  const [filters, setFilters] = useState({
    branch: '',
    year: '',
    division: '',
  })
  const [options, setOptions] = useState({
    branches: [],
    years: [],
    divisions: [],
  })
  const [feedbacks, setFeedbacks] = useState([])
  const [viewModal, setViewModal] = useState({ show: false, data: null })
  const [deleteModal, setDeleteModal] = useState({ show: false, id: null })
  const [institution, setInstitution] = useState(null)
  const [subjects, setSubjects] = useState([]) // Add this state

  useEffect(() => {
    const fetchFilterOptions = async () => {
      try {
        const [branchRes, yearRes, divisionRes, institutionRes, subjectsRes, batchRes] =
          await Promise.all([
            axios.get('http://localhost:5000/api/branches'),
            axios.get('http://localhost:5000/api/years'),
            axios.get('http://localhost:5000/api/divisions'),
            axios.get('http://localhost:5000/api/institution'),
            axios.get('http://localhost:5000/api/subjects'),
            axios.get('http://localhost:5000/api/batches'),
          ])

        setOptions({
          branches: branchRes.data,
          years: yearRes.data,
          divisions: divisionRes.data,
          batch: batchRes.data,
        })
        setInstitution(institutionRes.data)
        setSubjects(subjectsRes.data) // Store all subjects
      } catch (error) {
        console.error('Error fetching filter options:', error)
        toast.error('Error loading filter options')
      }
    }

    fetchFilterOptions()
  }, [])

  useEffect(() => {
    const fetchFeedbacks = async () => {
      try {
        setLoading(true)

        if (!filters.branch || !filters.year || !filters.division || filters.batch) {
          return
        }

        const response = await axios.get('http://localhost:5000/api/feedbacks', {
          params: {
            branch_id: filters.branch,
            year_id: filters.year,
            division_id: filters.division,
            batch_id: filters.batch,
          },
        })

        if (!response.data || !Array.isArray(response.data)) {
          throw new Error('Invalid feedback data received')
        }

        const transformedFeedbacks = response.data.map((feedback) => {
          // Validate feedback object structure
          if (!feedback?.feedback || !Array.isArray(feedback.feedback)) {
            return {
              ...feedback,
              subjectTotals: [],
              totalScore: 0,
            }
          }

          // Safe calculation of subject totals
          const subjectTotals = feedback.feedback.map((fb) => ({
            subject_name: fb?.subject_id?.name || 'Unknown Subject',
            total_rating: Array.isArray(fb?.ratings)
              ? fb.ratings.reduce((sum, r) => sum + (r?.rating || 0), 0)
              : 0,
          }))

          return {
            ...feedback,
            subjectTotals,
            totalScore: subjectTotals.reduce((sum, sub) => sum + (sub.total_rating || 0), 0),
          }
        })

        const sortedFeedbacks = transformedFeedbacks.sort((a, b) => {
          const rollNoA = parseInt(a.student_id?.rollNo) || 0
          const rollNoB = parseInt(b.student_id?.rollNo) || 0
          return rollNoA - rollNoB
        })

        setFeedbacks(sortedFeedbacks)
      } catch (error) {
        console.error('Error fetching feedbacks:', error)
        toast.error(`Error loading feedback data: ${error.message}`)
        setFeedbacks([]) // Reset feedbacks on error
      } finally {
        setLoading(false)
      }
    }

    fetchFeedbacks()
  }, [filters])

  const handleFilterChange = (e) => {
    setFilters((prev) => ({
      ...prev,
      [e.target.name]: e.target.value,
    }))
  }

  const handleDelete = async (id) => {
    try {
      await axios.delete(`http://localhost:5000/api/feedbacks/${id}`)
      setFeedbacks(feedbacks.filter((f) => f._id !== id))
      toast.success('Feedback deleted successfully')
      setDeleteModal({ show: false, id: null })
    } catch (error) {
      console.error('Error deleting feedback:', error)
      toast.error('Error deleting feedback')
    }
  }

  const renderSubjectRating = (feedback, subject) => {
    const feedbackForSubject = feedback.feedback.find(
      (fb) => fb.subject_id?._id === subject._id || fb.subject_name === subject.name,
    )

    if (!feedbackForSubject) {
      return <CTableDataCell className="text-center">NA</CTableDataCell>
    }

    const totalRating = feedbackForSubject.ratings?.reduce((sum, r) => sum + (r?.rating || 0), 0)

    return (
      <CTableDataCell
        className="text-center"
        style={{ backgroundColor: feedbackForSubject ? 'transparent' : '#f8f9fa' }}
      >
        {totalRating}
      </CTableDataCell>
    )
  }

  if (loading && filters.branch && filters.year && filters.division) {
    return (
      <div className="d-flex justify-content-center align-items-center min-vh-100">
        <div className="text-center">
          <CSpinner color="primary" />
          <p className="text-muted mt-2">Loading feedback data...</p>
        </div>
      </div>
    )
  }

  if (!filters.branch || !filters.year || !filters.division) {
    return (
      <div className="p-4">
        <CCard>
          <CCardBody>
            <h4 className="mb-4">Student Feedback List</h4>
            <div className="row g-3 mb-4">
              <div className="col-md-4">
                <CFormSelect
                  name="branch"
                  label="Branch *"
                  value={filters.branch}
                  onChange={handleFilterChange}
                >
                  <option value="">Select Branch</option>
                  {options.branches.map((branch) => (
                    <option key={branch._id} value={branch._id}>
                      {branch.name}
                    </option>
                  ))}
                </CFormSelect>
              </div>
              <div className="col-md-4">
                <CFormSelect
                  name="year"
                  label="Year *"
                  value={filters.year}
                  onChange={handleFilterChange}
                >
                  <option value="">Select Year</option>
                  {options.years.map((year) => (
                    <option key={year._id} value={year._id}>
                      {year.name}
                    </option>
                  ))}
                </CFormSelect>
              </div>
              <div className="col-md-4">
                <CFormSelect
                  name="division"
                  label="Division *"
                  value={filters.division}
                  onChange={handleFilterChange}
                >
                  <option value="">Select Division</option>
                  {options.divisions.map((division) => (
                    <option key={division._id} value={division._id}>
                      {division.name}
                    </option>
                  ))}
                </CFormSelect>
              </div>
            </div>
          </CCardBody>
        </CCard>
      </div>
    )
  }

  return (
    <div className="p-4">
      {institution && (
        <div className="text-center mb-4">
          <h2 className="mb-1">{institution.college_name}</h2>
          <p className="text-muted small mb-0">{institution.college_address}</p>
        </div>
      )}

      <CCard>
        <CCardBody>
          <div className="row g-3 mb-4">
            <div className="col-md-4">
              <CFormSelect
                name="branch"
                label="Branch *"
                value={filters.branch}
                onChange={handleFilterChange}
              >
                <option value="">Select Branch</option>
                {options.branches.map((branch) => (
                  <option key={branch._id} value={branch._id}>
                    {branch.name}
                  </option>
                ))}
              </CFormSelect>
            </div>
            <div className="col-md-4">
              <CFormSelect
                name="year"
                label="Year *"
                value={filters.year}
                onChange={handleFilterChange}
              >
                <option value="">Select Year</option>
                {options.years.map((year) => (
                  <option key={year._id} value={year._id}>
                    {year.name}
                  </option>
                ))}
              </CFormSelect>
            </div>
            <div className="col-md-4">
              <CFormSelect
                name="division"
                label="Division *"
                value={filters.division}
                onChange={handleFilterChange}
              >
                <option value="">Select Division</option>
                {options.divisions.map((division) => (
                  <option key={division._id} value={division._id}>
                    {division.name}
                  </option>
                ))}
              </CFormSelect>
            </div>
          </div>

          {feedbacks.length === 0 ? (
            <div className="text-center p-4">
              <p className="text-muted">No feedback records found</p>
            </div>
          ) : (
            <div className="table-responsive">
              <CTable bordered hover>
                <CTableHead>
                  <CTableRow>
                    <CTableHeaderCell>Roll No</CTableHeaderCell>
                    <CTableHeaderCell>Student Name (UNR)</CTableHeaderCell>
                    {subjects.map((subject) => (
                      <CTableHeaderCell key={`header-${subject._id}`}>
                        {subject.name}
                      </CTableHeaderCell>
                    ))}
                    <CTableHeaderCell>Total Score</CTableHeaderCell>
                    <CTableHeaderCell>Comment</CTableHeaderCell>
                    <CTableHeaderCell>Actions</CTableHeaderCell>
                  </CTableRow>
                </CTableHead>
                <CTableBody>
                  {feedbacks.map((feedback) => (
                    <CTableRow key={feedback._id}>
                      <CTableDataCell>{feedback.student_id?.rollNo}</CTableDataCell>
                      <CTableDataCell>
                        {feedback.student_id?.name}
                        {feedback.student_id?.universityRollNo &&
                          ` (${feedback.student_id.universityRollNo})`}
                      </CTableDataCell>
                      {subjects.map((subject) => (
                        <CTableDataCell key={`data-${feedback._id}-${subject._id}`}>
                          {renderSubjectRating(feedback, subject)}
                        </CTableDataCell>
                      ))}
                      <CTableDataCell className="text-center">
                        <strong>
                          {feedback.feedback.reduce(
                            (total, fb) =>
                              total +
                              (fb.ratings?.reduce((sum, r) => sum + (r?.rating || 0), 0) || 0),
                            0,
                          )}
                        </strong>
                      </CTableDataCell>
                      <CTableDataCell>
                        {feedback.additional_feedback ? (
                          <CTooltip
                            content={feedback.additional_feedback}
                            placement="top"
                            className="custom-tooltip"
                          >
                            <CButton size="sm" color="secondary">
                              View Comment
                            </CButton>
                          </CTooltip>
                        ) : (
                          'NA'
                        )}
                      </CTableDataCell>
                      <CTableDataCell>
                        <div className="d-flex gap-2">
                          <CButton
                            size="sm"
                            color="info"
                            onClick={() => setViewModal({ show: true, data: feedback })}
                          >
                            View
                          </CButton>
                          <CButton
                            size="sm"
                            color="danger"
                            onClick={() => setDeleteModal({ show: true, id: feedback._id })}
                          >
                            Delete
                          </CButton>
                        </div>
                      </CTableDataCell>
                    </CTableRow>
                  ))}
                </CTableBody>
              </CTable>
            </div>
          )}
        </CCardBody>
      </CCard>

      <CModal
        visible={viewModal.show}
        onClose={() => setViewModal({ show: false, data: null })}
        size="xl"
      >
        <StudentFeedbackReportView feedbackData={viewModal.data} />
      </CModal>

      <CModal visible={deleteModal.show} onClose={() => setDeleteModal({ show: false, id: null })}>
        <CModalHeader closeButton>Confirm Delete</CModalHeader>
        <CModalBody> Are you sure you want to delete this feedback? </CModalBody>{' '}
        <CModalFooter>
          {' '}
          <CButton color="secondary" onClick={() => setDeleteModal({ show: false, id: null })}>
            Cancel
          </CButton>
          <CButton color="danger" onClick={() => handleDelete(deleteModal.id)}>
            Delete
          </CButton>
        </CModalFooter>
      </CModal>
    </div>
  )
}

export default StudentFeedbackList
