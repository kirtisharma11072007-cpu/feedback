import React, { useState, useEffect, useContext } from 'react'
import { useNavigate, useLocation } from 'react-router-dom'
import { StudentContext } from './StudentContext'
import axios from '../utils'
import { CFormCheck } from '@coreui/react'
import { toast } from 'react-toastify'
import ProgressBar from './shared/ProgressBar'

const FeedbackForm = () => {
  const navigate = useNavigate()
  const location = useLocation()
  const { studentDetails, setStudentDetails } = useContext(StudentContext)
  const [questions, setQuestions] = useState([])
  const [loading, setLoading] = useState(true)
  const [questionsLoading, setQuestionsLoading] = useState(true)
  const [teachersLoading, setTeachersLoading] = useState(true)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [institution, setInstitution] = useState(null)
  const [teachersBySubject, setTeachersBySubject] = useState({})
  const [feedback, setFeedback] = useState({})
  const [additionalFeedback, setAdditionalFeedback] = useState('')

  const fromDashboard = location.state?.from === 'dashboard' || false
  const isAuthenticated = localStorage.getItem('token') ? true : false

  useEffect(() => {
    const loadData = async () => {
      try {
        setLoading(true)
        console.log('Starting loadData with studentDetails:', studentDetails)
        console.log('Auth status:', isAuthenticated ? 'Logged in' : 'Anonymous')
        console.log('Current location:', location)

        // Add check for student details
        if (!studentDetails || !studentDetails.branch) {
          console.warn('Missing student details:', studentDetails)
          return
        }

        const [questionsRes, institutionRes] = await Promise.all([
          axios.get('/api/questions'),
          axios.get('/api/institution'),
        ])

        console.log('Questions response:', questionsRes.data)
        console.log('Institution response:', institutionRes.data)

        if (!questionsRes.data || !institutionRes.data) {
          throw new Error('Failed to fetch required data')
        }

        setQuestions(questionsRes.data)
        setInstitution(institutionRes.data)

        // Different handling for logged-in vs anonymous users
        if (isAuthenticated) {
          console.log('Logged-in user, fetching subjects:', studentDetails.subjects)
          const allocationsRes = await axios.get('/api/allocations', {
            headers: {
              Authorization: `Bearer ${localStorage.getItem('token')}`,
            },
            params: {
              branch_id: studentDetails.branch,
              year_id: studentDetails.year,
              division_id: studentDetails.division,
              ...(studentDetails.batch ? { batch_id: studentDetails.batch } : {})
            }
          })

          if (!allocationsRes.data || !Array.isArray(allocationsRes.data)) {
            throw new Error('Invalid allocation data received')
          }

          const teacherMap = {}
          const subjects = studentDetails.subjects || { main: [], elective: [] }

          // Process allocations for authenticated users
          for (const type of ['main', 'elective']) {
            if (!Array.isArray(subjects[type])) continue

            for (const subject of subjects[type]) {
              const subjectAllocations = allocationsRes.data.filter(
                (allocation) => allocation.subject_id?._id === subject.subject_id,
              )

              if (subjectAllocations.length > 0) {
                teacherMap[subject.subject_id] = {
                  subject_id: subject.subject_id,
                  subject_name: subject.subject_name,
                  teachers: subjectAllocations
                    .filter((allocation) => allocation.register_ids && allocation.register_ids._id)
                    .map((allocation) => ({
                      _id: allocation.register_ids._id,
                      name: allocation.register_ids.displayName || 'Unknown Teacher',
                    })),
                }
              }
            }
          }

          setTeachersBySubject(teacherMap)
        } else {
          // Anonymous user flow
          console.log('Anonymous user, fetching allocations')
          const params = {
            branch_id: studentDetails.branch,
            year_id: studentDetails.year,
            division_id: studentDetails.division,
            ...(studentDetails.batch && { batch_id: studentDetails.batch }),
          }
          console.log('Allocation params:', params)

          const allocationsRes = await axios.get('/api/allocations/anonymous', { params })
          console.log('Raw allocations:', allocationsRes.data)

          if (!allocationsRes.data || !Array.isArray(allocationsRes.data)) {
            throw new Error('Invalid allocation data received')
          }

          const teacherMap = {}
          const subjects = studentDetails.subjects || { main: [], elective: [] }

          for (const type of ['main', 'elective']) {
            if (!Array.isArray(subjects[type])) continue

            for (const subject of subjects[type]) {
              const subjectAllocations = allocationsRes.data.filter(
                (allocation) => allocation.subject_id?._id === subject.subject_id,
              )

              console.log(
                `Found ${subjectAllocations.length} allocations for ${type} subject:`,
                subject,
              )

              if (subjectAllocations.length > 0) {
                teacherMap[subject.subject_id] = {
                  subject_id: subject.subject_id,
                  subject_name: subject.subject_name,
                  teachers: subjectAllocations
                    .filter((allocation) => allocation.register_ids && allocation.register_ids._id)
                    .map((allocation) => ({
                      _id: allocation.register_ids._id,
                      name: allocation.register_ids.displayName || 'Unknown Teacher',
                    })),
                }
              }
            }
          }

          console.log('Processed teacherMap:', teacherMap)
          if (Object.keys(teacherMap).length === 0) {
            console.warn('No teacher allocations found for any subjects')
          }

          setTeachersBySubject(teacherMap)
        }
      } catch (error) {
        console.error('Error in loadData:', error)
        console.error('Error details:', {
          message: error.message,
          response: error.response?.data,
        })
        toast.error(error.response?.data?.message || 'Error loading feedback form')
      } finally {
        setTeachersLoading(false)
        setQuestionsLoading(false)
        setLoading(false)
      }
    }

    console.log('FeedbackForm mounted, checking student details:', {
      hasDetails: !!studentDetails,
      hasBranch: !!studentDetails?.branch,
    })

    if (studentDetails && studentDetails.branch) {
      loadData()
    } else {
      console.warn('No student details available to load form')
      setLoading(false)
    }
  }, [studentDetails, isAuthenticated, location])

  const handleRatingChange = (subjectId, teacherId, questionIndex, rating) => {
    const key = `${subjectId}-${teacherId}`
    setFeedback((prev) => ({
      ...prev,
      [key]: {
        ...prev[key],
        [questionIndex]: parseInt(rating),
      },
    }))
  }

  const validateForm = () => {
    let isValid = true
    Object.entries(teachersBySubject).forEach(([subjectId, subjectData]) => {
      subjectData.teachers.forEach((teacher) => {
        const key = `${subjectId}-${teacher._id}`
        const hasAllRatings = questions.every((_, index) => {
          return feedback[key]?.[index] > 0
        })
        if (!hasAllRatings) {
          toast.error(
            `Please complete all ratings for ${subjectData.subject_name} - ${teacher.name}`,
          )
          isValid = false
        }
      })
    })
    return isValid
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!validateForm()) return

    setIsSubmitting(true)
    try {
      console.log('Preparing feedback submission with data:', {
        studentDetails,
        feedback,
        additionalFeedback,
      })

      const feedbackData = []
      Object.entries(teachersBySubject).forEach(([subjectId, subjectData]) => {
        subjectData.teachers.forEach((teacher) => {
          const key = `${subjectId}-${teacher._id}`
          console.log('Processing feedback for:', {
            subject: subjectData.subject_name,
            teacher: teacher.name,
            ratings: feedback[key],
          })
          const ratings = questions.map((question, index) => ({
            question: question.question_text,
            rating: feedback[key]?.[index] || 0,
          }))

          feedbackData.push({
            subject_id: subjectId,
            teacher_id: teacher._id,
            ratings,
          })
        })
      })

      const requestData = {
        student_id: studentDetails.rollNo,
        feedback: feedbackData,
        additional_feedback: additionalFeedback,
      }

      console.log('Submitting feedback with requestData:', requestData)

      // Don't include auth headers for anonymous users
      const config = isAuthenticated
        ? { headers: { Authorization: `Bearer ${localStorage.getItem('token')}` } }
        : {}

      const response = await axios.post('/api/feedbacks', requestData, config)

      if (response.status === 201) {
        toast.success('Feedback submitted successfully!')
        navigate('/thank-you')
      }
    } catch (error) {
      console.error('Error submitting feedback:', error)
      // Don't redirect to login for anonymous users
      if (error.response?.status === 401 && isAuthenticated) {
        navigate('/login')
      } else {
        toast.error(error.response?.data?.message || 'Failed to submit feedback')
      }
    } finally {
      setIsSubmitting(false)
    }
  }

  const handlePreviousClick = () => {
    if (fromDashboard) {
      navigate('/dashboard')
    } else {
      navigate(-1) // Go back to previous page in history
    }
  }

  if (loading) {
    console.log('Rendering loading state')
    return (
      <div className="d-flex justify-content-center align-items-center min-vh-100">
        <div className="text-center">
          <div className="spinner-border text-primary" role="status">
            <span className="visually-hidden">Loading...</span>
          </div>
          <p className="mt-2">Loading feedback form...</p>
        </div>
      </div>
    )
  }

  if (!studentDetails?._id) {
    console.log('No student ID found, showing login message')
    return (
      <div className="text-center p-4">
        <div className="alert alert-warning">Please login to continue</div>
      </div>
    )
  }

  if (questionsLoading) {
    return (
      <div className="text-center p-4">
        <div className="spinner-border text-primary" role="status">
          <span className="visually-hidden">Loading questions...</span>
        </div>
      </div>
    )
  }

  if (!questions.length) {
    return (
      <div className="text-center p-4">
        <div className="alert alert-info">No feedback questions available at the moment</div>
      </div>
    )
  }

  if (!studentDetails.subjects?.main?.length && !studentDetails.subjects?.elective?.length) {
    return (
      <div className="container py-4">
        {institution && (
          <div className="text-center mb-4">
            <h2 className="mb-1">{institution.college_name}</h2>
            <p className="text-muted small mb-0">{institution.college_address}</p>
          </div>
        )}
        <div className="card shadow-sm">
          <div className="card-header py-3">
            <h4 className="mb-0">Feedback Form</h4>
          </div>
          <div className="card-body text-center p-5">
            <div className="alert alert-warning mb-4">
              <h5>No subjects are assigned to you</h5>
              <p>
                You don&apos;t have any subjects assigned to your profile. Please contact your
                administrator to assign subjects to your account.
              </p>
            </div>

            <div className="mt-4">
              <h6>Student Details</h6>
              <div className="row g-3 justify-content-center">
                <div className="col-md-4">
                  <strong>Name:</strong> {studentDetails.name}
                </div>
                <div className="col-md-4">
                  <strong>Roll No:</strong> {studentDetails.rollNo}
                </div>
                <div className="col-md-4">
                  <strong>Branch:</strong> {studentDetails.branchName}
                </div>
              </div>
            </div>

            <div className="mt-4">
              <button
                className="btn btn-primary"
                onClick={() => {
                  navigate('/dashboard')
                }}
              >
                Return to Dashboard
              </button>

              <button
                className="btn btn-outline-secondary ms-2"
                onClick={() => {
                  window.location.reload()
                }}
              >
                Refresh Page
              </button>
            </div>
          </div>
        </div>
      </div>
    )
  }

  if (teachersLoading) {
    return (
      <div className="text-center p-4">
        <div className="spinner-border text-primary" role="status">
          <span className="visually-hidden">Loading teacher allocations...</span>
        </div>
      </div>
    )
  }

  if (Object.keys(teachersBySubject).length === 0) {
    return (
      <div className="text-center p-4">
        <div className="alert alert-info">
          No teachers are allocated to your subjects at the moment
        </div>
      </div>
    )
  }

  return (
    <div className="container py-4">
      {institution && (
        <div className="text-center mb-4">
          <h2 className="mb-1">{institution.college_name}</h2>
          <p className="text-muted small mb-0">{institution.college_address}</p>
        </div>
      )}
      <ProgressBar currentStep={3} />
      <div className="card shadow-sm">
        <div className="card-header py-3">
          <h4 className="mb-0">Feedback Form</h4>
        </div>
        <div className="card-body">
          <div className="alert alert-info mb-4">
            <div className="row g-3">
              <div className="col-md-3">
                <strong>Name:</strong> {studentDetails.name}
              </div>
              <div className="col-md-3">
                <strong>Roll No:</strong> {studentDetails.rollNo}
              </div>
              <div className="col-md-3">
                <strong>Branch:</strong> {studentDetails.branchName}
              </div>
              <div className="col-md-3">
                <strong>Year:</strong> {studentDetails.yearName}
              </div>
              <div className="col-md-3">
                <strong>Division:</strong> {studentDetails.divisionName}
              </div>
              <div className="col-md-3">
                <strong>Batch:</strong> {studentDetails.batchName}
              </div>
            </div>
          </div>

          <div className="table-responsive">
            <table className="table table-bordered">
              <thead className="table">
                <tr>
                  <th style={{ width: '50px' }}>#</th>
                  <th>Question</th>
                  {Object.values(teachersBySubject).map((subject) =>
                    subject.teachers.map((teacher, index) => (
                      <th
                        key={`${subject.subject_id}-${teacher._id}`}
                        className="text-center"
                        style={{ minWidth: '200px' }}
                      >
                        <div>{subject.subject_name}</div>
                        <div className="badge bg-secondary mb-1">
                          {index + 1 === 1 ? '1st' : '2nd'} Faculty
                        </div>
                        <small className="d-block text-muted">{teacher.name}</small>
                      </th>
                    )),
                  )}
                </tr>
              </thead>
              <tbody>
                {questions.map((question, questionIndex) => (
                  <tr key={questionIndex}>
                    <td className="text-center">{questionIndex + 1}</td>
                    <td>{question.question_text}</td>
                    {Object.values(teachersBySubject).map((subject) =>
                      subject.teachers.map((teacher) => (
                        <td key={`${subject.subject_id}-${teacher._id}`} className="text-center">
                          <div className="d-flex justify-content-center gap-3">
                            {[1, 2, 3, 4, 5].map((rating) => (
                              <div key={rating} className="d-flex align-items-center gap-1">
                                <CFormCheck
                                  type="radio"
                                  id={`rating-${subject.subject_id}-${teacher._id}-${questionIndex}-${rating}`}
                                  name={`rating-${subject.subject_id}-${teacher._id}-${questionIndex}`}
                                  value={rating}
                                  checked={
                                    feedback[`${subject.subject_id}-${teacher._id}`]?.[
                                      questionIndex
                                    ] === rating
                                  }
                                  onChange={() =>
                                    handleRatingChange(
                                      subject.subject_id,
                                      teacher._id,
                                      questionIndex,
                                      rating,
                                    )
                                  }
                                />
                                <label
                                  htmlFor={`rating-${subject.subject_id}-${teacher._id}-${questionIndex}-${rating}`}
                                  className="mb-0"
                                >
                                  {rating}
                                </label>
                              </div>
                            ))}
                          </div>
                        </td>
                      )),
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="mt-4">
            <label htmlFor="additionalFeedback" className="form-label">
              Additional Feedback (Optional):
            </label>
            <textarea
              id="additionalFeedback"
              className="form-control"
              value={additionalFeedback}
              onChange={(e) => setAdditionalFeedback(e.target.value)}
              rows="4"
              placeholder="Enter your feedback here..."
            />
          </div>

          <div className="d-flex justify-content-between mt-4">
            <button type="button" className="btn btn-outline-primary" onClick={handlePreviousClick}>
              Previous
            </button>
            <button
              type="submit"
              className="btn btn-primary"
              onClick={handleSubmit}
              disabled={isSubmitting}
            >
              {isSubmitting ? 'Submitting...' : 'Submit Feedback'}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}

export default FeedbackForm
