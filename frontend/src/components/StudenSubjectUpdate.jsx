import React, { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import axios from '../utils'
import {
  CCard,
  CCardHeader,
  CCardBody,
  CForm,
  CFormSelect,
  CButton,
  CSpinner,
  CAlert,
  CTable,
  CTableHead,
  CTableBody,
  CTableRow,
  CTableHeaderCell,
  CTableDataCell,
  CFormCheck,
  CModal,
  CModalHeader,
  CModalTitle,
  CModalBody,
  CModalFooter,
} from '@coreui/react'
import { toast } from 'react-toastify'
import 'react-toastify/dist/ReactToastify.css'

const StudentSubjectUpdate = () => {
  const navigate = useNavigate()
  const [years, setYears] = useState([])
  const [divisions, setDivisions] = useState([])
  const [subjects, setSubjects] = useState([])
  const [branches, setBranches] = useState([])
  const [selectedYear, setSelectedYear] = useState('')
  const [selectedDivision, setSelectedDivision] = useState('')
  const [selectedBranch, setSelectedBranch] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [showResults, setShowResults] = useState(false)
  const [institution, setInstitution] = useState(null)
  const [students, setStudents] = useState([])
  const [updatingAll, setUpdatingAll] = useState(false)
  const [studentSubjects, setStudentSubjects] = useState({})
  const [originalEnrollments, setOriginalEnrollments] = useState({})
  const [mainSubjectColumns, setMainSubjectColumns] = useState([])
  const [electiveSubjectColumns, setElectiveSubjectColumns] = useState([])
  const [showModal, setShowModal] = useState(false)
  const [pendingChanges, setPendingChanges] = useState({})

  const [mainSelectAll, setMainSelectAll] = useState({})
  const [electiveSelectAll, setElectiveSelectAll] = useState({})

  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true)
        const [
          yearResponse,
          divisionResponse,
          branchResponse,
          subjectsResponse,
          institutionResponse,
        ] = await Promise.all([
          axios.get('/api/years'),
          axios.get('/api/divisions'),
          axios.get('/api/branches'),
          axios.get('/api/subjects'),
          axios.get('/api/institution'),
        ])

        setYears(yearResponse.data)
        setDivisions(divisionResponse.data)
        setBranches(branchResponse.data)

        const filterSubjectsByBranch = (subjects, branchId) => {
          return subjects.filter(
            (subject) => subject.branch && subject.branch.some((b) => b._id === branchId),
          )
        }

        const allSubjects = subjectsResponse.data
        setSubjects(allSubjects) // Store all subjects

        const updateSubjectColumns = (branchId) => {
          const branchSubjects = filterSubjectsByBranch(allSubjects, branchId)
          const mainSubjects = branchSubjects.filter((s) => s.type === 'main')
          const electiveSubjects = branchSubjects.filter((s) => s.type === 'elective')
          setMainSubjectColumns(mainSubjects)
          setElectiveSubjectColumns(electiveSubjects)
        }

        setMainSubjectColumns([])
        setElectiveSubjectColumns([])
        setInstitution(institutionResponse.data)
      } catch (error) {
        setError(error.response?.data?.message || 'Error loading form options')
        if (error.response?.status === 401) {
          navigate('/login')
        }
      } finally {
        setLoading(false)
      }
    }

    fetchData()
  }, [navigate])

  const handleBranchChange = (branchId) => {
    setSelectedBranch(branchId)

    const filterSubjectsByBranch = (subjects, branchId) => {
      return subjects.filter(
        (subject) => subject.branch && subject.branch.some((b) => b._id === branchId),
      )
    }

    const branchSubjects = filterSubjectsByBranch(subjects, branchId)
    const mainSubjects = branchSubjects.filter((s) => s.type === 'main')
    const electiveSubjects = branchSubjects.filter((s) => s.type === 'elective')

    setMainSubjectColumns(mainSubjects)
    setElectiveSubjectColumns(electiveSubjects)

    setStudentSubjects({})
    setShowResults(false)
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!selectedYear || !selectedDivision || !selectedBranch) {
      toast.error('Please select year, division and branch')
      return
    }

    setIsSubmitting(true)
    setError(null)

    try {
      const response = await axios.get('/api/student-registration/search', {
        params: {
          year_id: selectedYear,
          division_id: selectedDivision,
          branch_id: selectedBranch,
        },
      })

      if (response.data.students.length === 0) {
        toast.error('No students found for selected criteria')
        return
      }

      const sortedStudents = response.data.students.sort((a, b) => {
        return (a.rollNumber || '').localeCompare(b.rollNumber || '')
      })

      setStudents(sortedStudents)
      setShowResults(true)

      const enrollments = {}
      const original = {}

      for (const student of sortedStudents) {
        const enrollmentResponse = await axios.get(`/api/students/${student._id}/subjects`)
        enrollments[student._id] = enrollmentResponse.data.subjects || { main: [], elective: [] }
        original[student._id] = { ...enrollmentResponse.data.subjects } || {
          main: [],
          elective: [],
        }
      }

      setStudentSubjects(enrollments)
      setOriginalEnrollments(original)
      toast.success(`Loaded ${sortedStudents.length} students successfully`)
    } catch (error) {
      setError(error.response?.data?.message || 'Failed to fetch students')
      toast.error(error.response?.data?.message || 'Failed to fetch students')
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleSubjectToggle = (studentId, subject, type) => {
    setStudentSubjects((prev) => {
      const studentEnrollments = prev[studentId] || { main: [], elective: [] }
      const subjectList = studentEnrollments[type] || []

      const exists = subjectList.some((s) => s.subject_id === subject._id)
      const updatedList = exists
        ? subjectList.filter((s) => s.subject_id !== subject._id)
        : [...subjectList, { subject_id: subject._id, subject_name: subject.name }]

      setPendingChanges((prev) => ({
        ...prev,
        [studentId]: true,
      }))

      return {
        ...prev,
        [studentId]: {
          ...studentEnrollments,
          [type]: updatedList,
        },
      }
    })
  }

  const isSubjectEnrolled = (studentId, subjectId, type) => {
    const enrollments = studentSubjects[studentId]?.[type] || []
    return enrollments.some((s) => s.subject_id === subjectId)
  }

  const handleUpdateAll = async () => {
    if (!students.length) {
      toast.error('No students to update')
      return
    }

    setShowModal(true) // Show confirmation modal instead of window.confirm
  }

  const confirmUpdate = async () => {
    setShowModal(false)
    setUpdatingAll(true)
    const toastId = toast.loading('Updating student subjects...')

    try {
      const updates = []

      // Only process students with changes
      const studentsToUpdate = students.filter((s) => pendingChanges[s._id])

      for (const student of studentsToUpdate) {
        const original = originalEnrollments[student._id]
        const current = studentSubjects[student._id]

        if (JSON.stringify(original) !== JSON.stringify(current)) {
          updates.push({
            studentId: student._id,
            subjects: current,
          })
        }
      }

      // Make a single batch update request
      const response = await axios.post('/api/students/batch-update-subjects', {
        updates: updates,
      })

      toast.update(toastId, {
        render: `Updated ${response.data.successCount} students${
          response.data.failCount > 0 ? `, failed: ${response.data.failCount}` : ''
        }`,
        type: response.data.failCount === 0 ? 'success' : 'warning',
        isLoading: false,
        autoClose: 3000,
      })

      if (response.data.successCount > 0) {
        // Update original enrollments for successfully updated students
        setOriginalEnrollments((prev) => ({
          ...prev,
          ...response.data.updatedEnrollments,
        }))
        setPendingChanges({}) // Clear pending changes
      }
    } catch (error) {
      console.error('Error in batch update:', error)
      toast.update(toastId, {
        render: error.response?.data?.message || 'Failed to update student subjects',
        type: 'error',
        isLoading: false,
        autoClose: 3000,
      })
    } finally {
      setUpdatingAll(false)
    }
  }

  // Add handleSelectAll function
  const handleSelectAll = (subject, type) => {
    const newState = !mainSelectAll[subject._id]
    if (type === 'main') {
      setMainSelectAll((prev) => ({ ...prev, [subject._id]: newState }))
    } else {
      setElectiveSelectAll((prev) => ({ ...prev, [subject._id]: newState }))
    }

    // Update all students' subjects
    setStudentSubjects((prev) => {
      const updated = { ...prev }
      students.forEach((student) => {
        if (!updated[student._id]) {
          updated[student._id] = { main: [], elective: [] }
        }

        const currentSubjects = updated[student._id][type] || []
        if (newState) {
          if (!currentSubjects.some((s) => s.subject_id === subject._id)) {
            updated[student._id][type] = [
              ...currentSubjects,
              { subject_id: subject._id, subject_name: subject.name },
            ]
          }
        } else {
          updated[student._id][type] = currentSubjects.filter((s) => s.subject_id !== subject._id)
        }
      })
      return updated
    })

    // Mark all students as having pending changes
    const newPendingChanges = {}
    students.forEach((student) => {
      newPendingChanges[student._id] = true
    })
    setPendingChanges((prev) => ({ ...prev, ...newPendingChanges }))
  }

  if (loading) {
    return (
      <div
        className="d-flex justify-content-center align-items-center"
        style={{ minHeight: '400px' }}
      >
        <CSpinner />
      </div>
    )
  }

  return (
    <div className="p-4">
      <CCard>
        <CCardHeader>
          <strong>Select Class Details</strong>
        </CCardHeader>
        <CCardBody>
          {error && <CAlert color="danger">{error}</CAlert>}
          <CForm onSubmit={handleSubmit}>
            <div className="row">
              <div className="col-md-3 mb-3">
                <CFormSelect
                  value={selectedBranch}
                  onChange={(e) => handleBranchChange(e.target.value)}
                  required
                  label="Select Branch"
                >
                  <option value="">Choose branch...</option>
                  {branches.map((branch) => (
                    <option key={branch._id} value={branch._id}>
                      {branch.name}
                    </option>
                  ))}
                </CFormSelect>
              </div>
              <div className="col-md-3 mb-3">
                <CFormSelect
                  value={selectedYear}
                  onChange={(e) => setSelectedYear(e.target.value)}
                  required
                  label="Select Year"
                >
                  <option value="">Choose year...</option>
                  {years.map((year) => (
                    <option key={year._id} value={year._id}>
                      {year.name}
                    </option>
                  ))}
                </CFormSelect>
              </div>
              <div className="col-md-3 mb-3">
                <CFormSelect
                  value={selectedDivision}
                  onChange={(e) => setSelectedDivision(e.target.value)}
                  required
                  label="Select Division"
                >
                  <option value="">Choose division...</option>
                  {divisions.map((division) => (
                    <option key={division._id} value={division._id}>
                      {division.name}
                    </option>
                  ))}
                </CFormSelect>
              </div>
            </div>
            <div className="mt-3">
              <CButton type="submit" color="primary" disabled={isSubmitting}>
                {isSubmitting ? (
                  <>
                    <CSpinner size="sm" className="me-2" />
                    Searching...
                  </>
                ) : (
                  'Search Students'
                )}
              </CButton>
            </div>
          </CForm>
        </CCardBody>
      </CCard>

      {showResults && (
        <CCard className="mt-4">
          <CCardHeader>
            <strong>Student Subject Enrollment</strong>
          </CCardHeader>
          <CCardBody>
            <div className="text-center mb-4">
              <h5 className="mb-1 fw-bold text-primary">{institution?.college_name}</h5>
              <p className="small text-muted mb-3">{institution?.college_address}</p>
              <h3 className="mb-1 fw-bold small text-bold">STUDENT SUBJECT ENROLLMENT</h3>
            </div>

            <CTable bordered hover responsive>
              <CTableHead>
                <CTableRow>
                  <CTableHeaderCell>Roll Number</CTableHeaderCell>
                  <CTableHeaderCell>Student Name</CTableHeaderCell>
                  {mainSubjectColumns.map((subject) => (
                    <CTableHeaderCell key={subject._id} className="text-center">
                      {subject.name}
                      <br />
                      <small className="text-muted">(Main)</small>
                      <br />
                      <CFormCheck
                        id={`selectAll-main-${subject._id}`}
                        checked={mainSelectAll[subject._id] || false}
                        onChange={() => handleSelectAll(subject, 'main')}
                        label="Select All"
                      />
                    </CTableHeaderCell>
                  ))}
                  {electiveSubjectColumns.map((subject) => (
                    <CTableHeaderCell key={subject._id} className="text-center">
                      {subject.name}
                      <br />
                      <small className="text-muted">(Elective)</small>
                      <br />
                      <CFormCheck
                        id={`selectAll-elective-${subject._id}`}
                        checked={electiveSelectAll[subject._id] || false}
                        onChange={() => handleSelectAll(subject, 'elective')}
                        label="Select All"
                      />
                    </CTableHeaderCell>
                  ))}
                  <CTableHeaderCell className="text-center">Selected Subjects</CTableHeaderCell>
                </CTableRow>
              </CTableHead>
              <CTableBody>
                {students.map((student) => (
                  <CTableRow key={student._id}>
                    <CTableDataCell>{student.rollNumber}</CTableDataCell>
                    <CTableDataCell>{student.fullName}</CTableDataCell>
                    {mainSubjectColumns.map((subject) => (
                      <CTableDataCell key={subject._id} className="text-center">
                        <CFormCheck
                          id={`main-${student._id}-${subject._id}`}
                          checked={isSubjectEnrolled(student._id, subject._id, 'main')}
                          onChange={() => handleSubjectToggle(student._id, subject, 'main')}
                        />
                      </CTableDataCell>
                    ))}
                    {electiveSubjectColumns.map((subject) => (
                      <CTableDataCell key={subject._id} className="text-center">
                        <CFormCheck
                          id={`elective-${student._id}-${subject._id}`}
                          checked={isSubjectEnrolled(student._id, subject._id, 'elective')}
                          onChange={() => handleSubjectToggle(student._id, subject, 'elective')}
                        />
                      </CTableDataCell>
                    ))}
                    <CTableDataCell className="text-center">
                      {(studentSubjects[student._id]?.main?.length || 0) +
                        (studentSubjects[student._id]?.elective?.length || 0)}
                    </CTableDataCell>
                  </CTableRow>
                ))}
              </CTableBody>
            </CTable>

            {students.length > 0 && (
              <div className="mt-3 d-flex justify-content-between align-items-center">
                <CButton
                  color="primary"
                  onClick={handleUpdateAll}
                  disabled={updatingAll || !students.length}
                >
                  {updatingAll ? (
                    <>
                      <CSpinner size="sm" className="me-2" />
                      Updating...
                    </>
                  ) : (
                    'Submit'
                  )}
                </CButton>
              </div>
            )}
          </CCardBody>
        </CCard>
      )}

      <CModal visible={showModal} onClose={() => setShowModal(false)}>
        <CModalHeader>
          <CModalTitle>Confirm Subject Updates</CModalTitle>
        </CModalHeader>
        <CModalBody>
          Are you sure you want to update subject enrollments for{' '}
          {Object.keys(pendingChanges).length} students?
        </CModalBody>
        <CModalFooter>
          <CButton color="secondary" onClick={() => setShowModal(false)}>
            Cancel
          </CButton>
          <CButton color="primary" onClick={confirmUpdate}>
            Update
          </CButton>
        </CModalFooter>
      </CModal>
    </div>
  )
}

export default StudentSubjectUpdate
