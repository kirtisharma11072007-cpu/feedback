import React, { useState, useEffect, useContext } from 'react'
import { useNavigate } from 'react-router-dom'
import axios from 'axios'
import { CFormCheck } from '@coreui/react'
import StudentContext from './StudentContext'
import { toast } from 'react-toastify'
import 'react-toastify/dist/ReactToastify.css'
import ProgressBar from './shared/ProgressBar'

const FeedbackForm = () => {
  const { studentDetails, clearAll } = useContext(StudentContext)
  const { name, rollNo, universityRollNo, batch, division, branch, year } = studentDetails
  const [teachersBySubject, setTeachersBySubject] = useState({})
  const [feedback, setFeedback] = useState({})
  const [additionalFeedback, setAdditionalFeedback] = useState('')
  const [questions, setQuestions] = useState([])
  const [loading, setLoading] = useState(true)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [institution, setInstitution] = useState(null)
  const navigate = useNavigate()

  const getAuthHeaders = () => ({
    headers: {
      'Content-Type': 'application/json',
    },
  })

  useEffect(() => {
    const fetchQuestions = async () => {
      try {
        setLoading(true)
        const response = await axios.get('http://localhost:5000/api/questions')
        if (response.data && response.data.length > 0) {
          setQuestions(response.data)
        } else {
          toast.error('No questions found. Please contact administrator.')
        }
      } catch (error) {
        console.error('Error fetching questions:', error)
        toast.error('Failed to load questions. Please try again later.')
      } finally {
        setLoading(false)
      }
    }

    fetchQuestions()
  }, [])

  useEffect(() => {
    const fetchTeachers = async () => {
      try {
        setLoading(true)
        const response = await axios.get(
          'http://localhost:5000/api/registers/teachers',
          getAuthHeaders(),
        )
        if (!response.data) {
          throw new Error('No data received')
        }

        // Group teachers by subject
        const teachersMap = {}
        response.data.forEach((teacher) => {
          if (teacher.subject_ids?.length) {
            teacher.subject_ids.forEach((subject) => {
              const subjectId = subject._id || subject
              if (!teachersMap[subjectId]) {
                teachersMap[subjectId] = []
              }
              teachersMap[subjectId].push({
                id: teacher._id,
                name: teacher.name,
              })
            })
          }
        })
        setTeachersBySubject(teachersMap)
      } catch (error) {
        console.error('Error fetching teachers:', error)
        toast.error('Failed to load teachers data')
      } finally {
        setLoading(false)
      }
    }

    if (studentDetails) {
      fetchTeachers()
    }
  }, [studentDetails])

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

  const handleRatingChange = (subjectId, teacherId, questionIndex, rating) => {
    setFeedback((prevState) => ({
      ...prevState,
      [`${subjectId}-${teacherId}`]: {
        ...prevState[`${subjectId}-${teacherId}`],
        [questionIndex]: rating,
      },
    }))
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!validateForm()) return

    setIsSubmitting(true)
    try {
      const feedbackData = [
        ...studentDetails.subjects.main,
        ...studentDetails.subjects.elective,
      ].flatMap((subject) => {
        const teachers = teachersBySubject[subject.subject_id] || []
        return teachers.map((teacher) => ({
          subject_id: subject.subject_id,
          teacher_id: teacher.id,
          ratings: questions.map((question, index) => ({
            question: question.question_text,
            rating: feedback[`${subject.subject_id}-${teacher.id}`]?.[index] || 0,
          })),
        }))
      })

      // Add metadata info to the request
      const requestData = {
        student_id: studentDetails.rollNo,
        feedback: feedbackData,
        additional_feedback: additionalFeedback,
        metadata: {
          created_by: studentDetails._id || studentDetails.rollNo,
          created_at: new Date(),
        },
      }

      const response = await axios.post('http://localhost:5000/api/feedbacks', requestData, {
        headers: {
          'Content-Type': 'application/json',
        },
      })

      if (response.status === 201) {
        toast.success('Feedback submitted successfully!')
        clearAll()
        navigate('/thank-you')
      }
    } catch (error) {
      toast.error('Failed to submit feedback. Please try again.')
    } finally {
      setIsSubmitting(false)
    }
  }

  const handlePrevious = () => {
    navigate('/subject-selection')
  }

  const validateForm = () => {
    const allSubjects = [...studentDetails.subjects.main, ...studentDetails.subjects.elective]

    const hasAllRatings = allSubjects.every((subject) => {
      const teachers = teachersBySubject[subject.subject_id] || []
      return teachers.every((teacher) =>
        questions.every((_, index) => feedback[`${subject.subject_id}-${teacher.id}`]?.[index]),
      )
    })

    if (!hasAllRatings) {
      toast.error('Please provide ratings for all questions and teachers')
      return false
    }
    return true
  }

  if (loading)
    return (
      <div className="d-flex justify-content-center align-items-center min-vh-100">
        <div className="spinner-border text-primary" role="status">
          <span className="visually-hidden">Loading...</span>
        </div>
      </div>
    )

  return (
    <div className="bg-light min-vh-100 d-flex flex-column">
      <div className="container py-4">
        {institution && (
          <div className="text-center mb-4">
            <h2 className="mb-1">{institution.college_name}</h2>
            <p className="text-muted small mb-0">{institution.college_address}</p>
          </div>
        )}
        <ProgressBar currentStep={3} />
        <div className="card shadow-sm">
          <div className="card-header bg-white py-3">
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
                  <strong>Division</strong> {studentDetails.divisionName}
                </div>
                <div className="col-md-3">
                  <strong>Batch</strong> {studentDetails.batchName}
                </div>
              </div>
            </div>

            <div className="table-responsive">
              <table className="table table-bordered">
                <thead className="table-light">
                  <tr>
                    <th style={{ width: '50px' }}>#</th>
                    <th>Question</th>
                    {[...studentDetails.subjects.main, ...studentDetails.subjects.elective].map(
                      (subject) => {
                        const teachers = teachersBySubject[subject.subject_id] || []
                        return teachers.map((teacher, teacherIndex) => (
                          <th
                            key={`${subject.subject_id}-${teacher.id}`}
                            className="text-center"
                            style={{ minWidth: '200px' }}
                          >
                            <div>{subject.subject_name}</div>
                            <div className="badge bg-secondary mb-1">
                              {teacherIndex + 1 === 1 ? '1st' : '2nd'} Faculty
                            </div>
                            <small className="d-block text-muted">{teacher.name}</small>
                          </th>
                        ))
                      },
                    )}
                  </tr>
                </thead>
                <tbody>
                  {questions.map((question, questionIndex) => (
                    <tr key={questionIndex}>
                      <td className="text-center">{questionIndex + 1}</td>
                      <td>{question.question_text}</td>
                      {[...studentDetails.subjects.main, ...studentDetails.subjects.elective].map(
                        (subject) => {
                          const teachers = teachersBySubject[subject.subject_id] || []
                          return teachers.map((teacher) => (
                            <td key={`${subject.subject_id}-${teacher.id}`} className="text-center">
                              <div className="d-flex justify-content-center gap-3">
                                {[1, 2, 3, 4, 5].map((rating) => (
                                  <div key={rating} className="d-flex align-items-center gap-1">
                                    <CFormCheck
                                      type="radio"
                                      id={`rating-${subject.subject_id}-${teacher.id}-${questionIndex}-${rating}`}
                                      name={`rating-${subject.subject_id}-${teacher.id}-${questionIndex}`}
                                      value={rating}
                                      checked={
                                        feedback[`${subject.subject_id}-${teacher.id}`]?.[
                                          questionIndex
                                        ] === rating
                                      }
                                      onChange={() =>
                                        handleRatingChange(
                                          subject.subject_id,
                                          teacher.id,
                                          questionIndex,
                                          rating,
                                        )
                                      }
                                    />
                                    <label
                                      htmlFor={`rating-${subject.subject_id}-${teacher.id}-${questionIndex}-${rating}`}
                                      className="mb-0"
                                    >
                                      {rating}
                                    </label>
                                  </div>
                                ))}
                              </div>
                            </td>
                          ))
                        },
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="mt-6">
              <label
                htmlFor="additionalFeedback"
                className="block text-gray-700 text-sm font-semibold mb-2"
              >
                Additional Feedback (Optional):
              </label>
              <textarea
                id="additionalFeedback"
                value={additionalFeedback}
                onChange={(e) => setAdditionalFeedback(e.target.value)}
                className="w-full p-2 border border-gray-300 rounded-lg"
                rows="4"
                placeholder="Enter your feedback here..."
              />
            </div>

            <div className="d-flex justify-content-between mt-4">
              <button
                type="button"
                className="btn btn-outline-primary"
                onClick={() => navigate('/subject-selection')}
              >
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
    </div>
  )
}

export default FeedbackForm
