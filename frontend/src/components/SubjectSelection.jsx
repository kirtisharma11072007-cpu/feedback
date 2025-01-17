import React, { useEffect, useContext, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import axios from '../utils'
import { CFormCheck, CButton } from '@coreui/react'
import StudentContext from './StudentContext'
import ProgressBar from './shared/ProgressBar'
import { toast } from 'react-toastify'
import 'react-toastify/dist/ReactToastify.css'

const SubjectSelection = () => {
  const [institution, setInstitution] = useState(null)
  const { studentDetails, setStudentDetails } = useContext(StudentContext)
  const { name, rollNo, universityRollNo, batch, division, branch, year } = studentDetails
  const [subjects, setSubjects] = useState([])
  const [selectedSubjects, setSelectedSubjects] = useState({
    main: studentDetails.subjects?.main || [],
    elective: studentDetails.subjects?.elective || [],
  })
  const [loading, setLoading] = useState(false)
  const [errorMessage, setErrorMessage] = useState('')
  const navigate = useNavigate()

  useEffect(() => {
    const fetchSubjects = async () => {
      setLoading(true)
      try {
        const response = await axios.get('http://localhost:5000/api/subjects')
        if (response.data && Array.isArray(response.data)) {
          const sortedSubjects = response.data.sort((a, b) => a.name.localeCompare(b.name))
          setSubjects(sortedSubjects)
        } else {
          setErrorMessage('No subjects found.')
          setSubjects([])
        }
      } catch (error) {
        setErrorMessage('Error fetching subjects. Please try again later.')
        setSubjects([])
      } finally {
        setLoading(false)
      }
    }

    fetchSubjects()
  }, [])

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

  const handleSubjectChange = (type, subjectId) => {
    setSelectedSubjects((prevState) => {
      const updatedSubjects = { ...prevState }
      const subject = subjects.find((sub) => sub._id === subjectId)
      if (!subject) return prevState

      const subjectDetails = {
        subject_id: subject._id,
        subject_name: subject.name,
        type: subject.type,
      }

      if (updatedSubjects[type].some((item) => item.subject_id === subjectId)) {
        updatedSubjects[type] = updatedSubjects[type].filter(
          (item) => item.subject_id !== subjectId,
        )
      } else {
        updatedSubjects[type].push(subjectDetails)
      }

      return updatedSubjects
    })
  }

  const handleSubmit = async () => {
    if (selectedSubjects.main.length === 0 && selectedSubjects.elective.length === 0) {
      setErrorMessage('Please select at least one subject.')
      return
    }

    try {
      const studentData = {
        name: studentDetails.name,
        rollNo: studentDetails.rollNo,
        universityRollNo: studentDetails.universityRollNo || '',
        subjects: {
          main: selectedSubjects.main.map((subject) => ({
            subject_id: subject.subject_id,
            subject_name: subject.subject_name,
          })),
          elective: selectedSubjects.elective.map((subject) => ({
            subject_id: subject.subject_id,
            subject_name: subject.subject_name,
          })),
        },
        batch_id: studentDetails.batch,
        branch_id: studentDetails.branch,
        division_id: studentDetails.division,
        year_id: studentDetails.year,
      }

      let response

      if (studentDetails._id) {
        response = await axios.put(
          `http://localhost:5000/api/registers/students/${studentDetails._id}/subjects`,
          { subjects: studentData.subjects },
        )
      } else {
        response = await axios.post('http://localhost:5000/api/registers/students', studentData)
      }

      if (response.status === 200 || response.status === 201) {
        setStudentDetails((prev) => ({
          ...prev,
          _id: response.data._id || prev._id,
          subjects: {
            main: selectedSubjects.main,
            elective: selectedSubjects.elective,
          },
        }))
        toast.success('Subject selection saved successfully!')
        navigate('/feedback')
      }
    } catch (error) {
      console.error('Error saving student data:', error)
      const errorMsg =
        error.response?.data?.message || 'Error saving student data. Please try again.'
      setErrorMessage(errorMsg)
      toast.error(errorMsg)
    }
  }

  const handlePrevious = () => {
    setStudentDetails((prev) => ({
      ...prev,
      subjects: selectedSubjects,
    }))
    setErrorMessage('')
    navigate('/student-form')
  }

  return (
    <div className="bg-light min-vh-100 d-flex flex-column">
      <div className="container py-4">
        {institution && (
          <div className="text-center mb-4">
            <h2 className="mb-1">{institution.college_name}</h2>
            <p className="text-muted small mb-0">{institution.college_address}</p>
          </div>
        )}
        <ProgressBar currentStep={2} />
        <div className="card shadow-sm">
          <div className="card-header bg-white py-3">
            <h4 className="mb-0">Subject Selection</h4>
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

            {subjects.filter((subject) => subject.type === 'main').length > 0 && (
              <div className="mb-4">
                <h5 className="mb-3">Main Subjects</h5>
                <div className="row g-3">
                  {subjects
                    .filter((subject) => subject.type === 'main')
                    .map((subject) => (
                      <div key={subject._id} className="col-md-4">
                        <div className="card h-100">
                          <div className="card-body">
                            <CFormCheck
                              id={`main-${subject._id}`}
                              label={subject.name}
                              checked={selectedSubjects.main.some(
                                (item) => item.subject_id === subject._id,
                              )}
                              onChange={() => handleSubjectChange('main', subject._id)}
                            />
                          </div>
                        </div>
                      </div>
                    ))}
                </div>
              </div>
            )}

            {subjects.filter((subject) => subject.type === 'elective').length > 0 && (
              <div className="mb-4">
                <h5 className="mb-3">Elective Subjects</h5>
                <div className="row g-3">
                  {subjects
                    .filter((subject) => subject.type === 'elective')
                    .map((subject) => (
                      <div key={subject._id} className="col-md-4">
                        <div className="card h-100">
                          <div className="card-body">
                            <CFormCheck
                              id={`elective-${subject._id}`}
                              label={subject.name}
                              checked={selectedSubjects.elective.some(
                                (item) => item.subject_id === subject._id,
                              )}
                              onChange={() => handleSubjectChange('elective', subject._id)}
                            />
                          </div>
                        </div>
                      </div>
                    ))}
                </div>
              </div>
            )}

            {subjects.filter((subject) => subject.type === 'bcoa').length > 0 && (
              <div className="mb-4">
                <h5 className="mb-3">BCOA Subjects</h5>
                <div className="row g-3">
                  {subjects
                    .filter((subject) => subject.type === 'bcoa')
                    .map((subject) => (
                      <div key={subject._id} className="col-md-4">
                        <div className="card h-100">
                          <div className="card-body">
                            <CFormCheck
                              id={`bcoa-${subject._id}`}
                              label={subject.name}
                              checked={selectedSubjects.elective.some(
                                (item) => item.subject_id === subject._id,
                              )}
                              onChange={() => handleSubjectChange('elective', subject._id)}
                            />
                          </div>
                        </div>
                      </div>
                    ))}
                </div>
              </div>
            )}

            {errorMessage && <div className="alert alert-danger">{errorMessage}</div>}

            <div className="d-flex justify-content-between mt-4">
              <CButton color="secondary" variant="outline" onClick={handlePrevious}>
                Previous
              </CButton>
              <CButton
                color="primary"
                onClick={handleSubmit}
                disabled={loading || subjects.length === 0}
              >
                Next
              </CButton>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

export default SubjectSelection
