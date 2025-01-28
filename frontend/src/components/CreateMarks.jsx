import React, { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  CCard,
  CCardBody,
  CCardHeader,
  CForm,
  CFormSelect,
  CButton,
  CSpinner,
  CAlert,
  CTable,
  CTableHead,
  CTableRow,
  CTableHeaderCell,
  CTableBody,
  CTableDataCell,
  CFormCheck,
  CFormInput,
  CPagination,
  CPaginationItem,
} from '@coreui/react'
import { toast } from 'react-toastify'
import axios from '../utils'
import ExportButtons from './ExportButtons'

const CreateMarks = () => {
  const [examCategories, setExamCategories] = useState([])
  const [branches, setBranches] = useState([])
  const [years, setYears] = useState([])
  const [divisions, setDivisions] = useState([])
  const [selectedExam, setSelectedExam] = useState('')
  const [selectedBranch, setSelectedBranch] = useState('')
  const [selectedYear, setSelectedYear] = useState('')
  const [selectedDivision, setSelectedDivision] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [subjectsList, setSubjectsList] = useState([])
  const [showResults, setShowResults] = useState(false)
  const [showCreateForm, setShowCreateForm] = useState(false)
  const [selectedSubject, setSelectedSubject] = useState(null)
  const [students, setStudents] = useState([])
  const [marksData, setMarksData] = useState({})
  const [loadingStudents, setLoadingStudents] = useState(false)
  const [currentPage, setCurrentPage] = useState(1)
  const [itemsPerPage] = useState(5)
  const [totalPages, setTotalPages] = useState(1)
  const [studentsCurrentPage, setStudentsCurrentPage] = useState(1)
  const [studentsPerPage] = useState(10)
  const [viewMode, setViewMode] = useState(false)
  const [institution, setInstitution] = useState(null)

  const navigate = useNavigate()

  useEffect(() => {
    const fetchData = async () => {
      setLoading(true)
      setError(null)
      try {
        const [examResponse, branchResponse, yearResponse, divisionResponse, institutionResponse] =
          await Promise.all([
            axios.get('/api/examcategory'),
            axios.get('/api/branches'),
            axios.get('/api/years'),
            axios.get('/api/divisions'),
            axios.get('/api/institution'),
          ])

        setExamCategories(examResponse.data)
        setBranches(branchResponse.data)
        setYears(yearResponse.data)
        setDivisions(divisionResponse.data)
        setInstitution(institutionResponse.data) // The institution data is already a single object
      } catch (error) {
        console.error('Error fetching institution:', error)
        if (error.response?.status === 401) {
          navigate('/login')
          toast.error('Please login to continue')
          return
        }
        setError('Error fetching data')
      } finally {
        setLoading(false)
      }
    }
    fetchData()
  }, [navigate])

  const fetchSubjects = async () => {
    if (!selectedBranch || !selectedYear || !selectedDivision || !selectedExam) {
      toast.error('Please select all required fields')
      return
    }

    setIsSubmitting(true)
    try {
      const queryParams = {
        branch_id: selectedBranch,
        year_id: selectedYear,
        division_id: selectedDivision,
        exam_category: selectedExam,
      }

      const response = await axios.get('/api/marks/subjects', {
        params: queryParams,
      })

      // Sort subjects by subject code
      const subjectsWithFaculty = response.data.sort((a, b) =>
        (a.subject_code || '').localeCompare(b.subject_code || ''),
      )

      setSubjectsList(subjectsWithFaculty)
      setTotalPages(Math.ceil(subjectsWithFaculty.length / itemsPerPage))
      setCurrentPage(1) // Reset to first page when new data is loaded
      setShowResults(true)

      if (subjectsWithFaculty.length === 0) {
        toast.info('No subjects found for the selected criteria')
      }
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to fetch subjects')
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleSubmit = (e) => {
    e.preventDefault()
    fetchSubjects()
  }

  const handleCreateClick = async (subject) => {
    setSelectedSubject(subject)
    setLoadingStudents(true)
    try {
      const response = await axios.get('/api/attendance/students', {
        params: {
          branch_id: selectedBranch,
          year_id: selectedYear,
          division_id: selectedDivision,
          subject_id: subject._id,
          category: subject.category,
        },
      })
      const sortedStudents = response.data.sort((a, b) => a.rollNumber - b.rollNumber)

      // Initialize marks data for all students
      const initialMarksData = {}
      sortedStudents.forEach((student) => {
        initialMarksData[student._id] = {
          theory: { marks: '', isAbsent: false },
          practical: { marks: '', isAbsent: false },
          assignment: { marks: '', isAbsent: false },
        }
      })

      setStudents(sortedStudents)
      setMarksData(initialMarksData)
      setShowCreateForm(true)
    } catch (error) {
      toast.error('Error fetching students')
    } finally {
      setLoadingStudents(false)
    }
  }

  const handleEditClick = async (subject) => {
    setSelectedSubject(subject)
    setLoadingStudents(true)
    try {
      const [studentsResponse, marksResponse] = await Promise.all([
        axios.get('/api/attendance/students', {
          params: {
            branch_id: selectedBranch,
            year_id: selectedYear,
            division_id: selectedDivision,
            subject_id: subject._id,
            category: subject.category,
          },
        }),
        axios.get('/api/marks/subject', {
          params: {
            examcategory: selectedExam,
            branch: selectedBranch,
            year: selectedYear,
            division: selectedDivision,
            subject: subject._id,
          },
        }),
      ])

      const sortedStudents = studentsResponse.data.sort((a, b) => a.rollNumber - b.rollNumber)
      const initialMarksData = {}

      sortedStudents.forEach((student) => {
        const existingMark = marksResponse.data.find((mark) => mark.student_id._id === student._id)
        initialMarksData[student._id] = existingMark
          ? {
              theory: existingMark.theory,
              practical: existingMark.practical,
              assignment: existingMark.assignment,
            }
          : {
              theory: { marks: '', isAbsent: false },
              practical: { marks: '', isAbsent: false },
              assignment: { marks: '', isAbsent: false },
            }
      })

      const sortedMarks = marksResponse.data.sort(
        (a, b) => a.student_id.rollNumber - b.student_id.rollNumber,
      )

      const students = sortedMarks.map((mark) => mark.student_id)

      setStudents(sortedStudents)
      setMarksData(initialMarksData)
      setShowCreateForm(true)
      setViewMode(false)
    } catch (error) {
      toast.error('Error fetching data')
    } finally {
      setLoadingStudents(false)
    }
  }

  const handleViewClick = async (subject) => {
    setSelectedSubject(subject)
    setLoadingStudents(true)
    setViewMode(true)
    try {
      const marksResponse = await axios.get('/api/marks/subject', {
        params: {
          examcategory: selectedExam,
          branch: selectedBranch,
          year: selectedYear,
          division: selectedDivision,
          subject: subject._id,
        },
      })

      const sortedMarks = marksResponse.data.sort(
        (a, b) => a.student_id.rollNumber - b.student_id.rollNumber,
      )

      const initialMarksData = {}
      const students = sortedMarks.map((mark) => mark.student_id)

      sortedMarks.forEach((mark) => {
        initialMarksData[mark.student_id._id] = {
          theory: mark.theory,
          practical: mark.practical,
          assignment: mark.assignment,
        }
      })

      setStudents(students)
      setMarksData(initialMarksData)
      setShowCreateForm(true)
    } catch (error) {
      toast.error('Error fetching marks data')
    } finally {
      setLoadingStudents(false)
    }
  }

  const handleMarkChange = (studentId, type, field, value) => {
    setMarksData((prev) => ({
      ...prev,
      [studentId]: {
        ...prev[studentId],
        [type]: {
          ...prev[studentId][type],
          [field]: value,
        },
      },
    }))
  }

  const calculateTotal = (studentId) => {
    const student = marksData[studentId]
    if (!student) return 0

    let total = 0
    if (!student.theory.isAbsent) total += Number(student.theory.marks || 0)
    if (!student.practical.isAbsent) total += Number(student.practical.marks || 0)
    if (!student.assignment.isAbsent) total += Number(student.assignment.marks || 0)

    return total
  }

  const indexOfLastStudent = studentsCurrentPage * studentsPerPage
  const indexOfFirstStudent = indexOfLastStudent - studentsPerPage
  const currentStudents = students.slice(indexOfFirstStudent, indexOfLastStudent)
  const totalStudentPages = Math.ceil(students.length / studentsPerPage)

  const handleStudentPageChange = (pageNumber) => {
    setStudentsCurrentPage(pageNumber)
  }

  const handleSaveMarks = async () => {
    if (!selectedSubject || students.length === 0) {
      toast.error('No data to save')
      return
    }

    try {
      const studentsData = students.map((student) => ({
        student_id: student._id,
        theory: marksData[student._id].theory,
        practical: marksData[student._id].practical,
        assignment: marksData[student._id].assignment,
      }))

      const payload = {
        examcategory: selectedExam,
        branch: selectedBranch,
        year: selectedYear,
        division: selectedDivision,
        subject: selectedSubject._id,
        subject_code: selectedSubject.subject_code,
        faculty_ids: selectedSubject.facultyIds,
        students: studentsData,
      }

      await axios.post('/api/marks', payload)
      toast.success('Marks saved successfully')
      setShowCreateForm(false)
      fetchSubjects()
    } catch (error) {
      toast.error(error.response?.data?.message || 'Error saving marks')
    }
  }

  const prepareExcelData = () => {
    if (!students.length) return []

    const data = []
    data.push(['Roll No', 'Name', 'Theory Marks', 'Practical Marks', 'Assignment Marks', 'Total'])

    students.forEach((student) => {
      const marks = marksData[student._id]
      data.push([
        student.rollNumber,
        `${student.firstName} ${student.surName}`,
        marks.theory.isAbsent ? 'Absent' : marks.theory.marks || '0',
        marks.practical.isAbsent ? 'Absent' : marks.practical.marks || '0',
        marks.assignment.isAbsent ? 'Absent' : marks.assignment.marks || '0',
        calculateTotal(student._id),
      ])
    })

    return data
  }

  const renderMarksCreationForm = () => {
    if (!selectedSubject) return null

    const examName = examCategories.find((e) => e._id === selectedExam)?.category
    const branchName = branches.find((b) => b._id === selectedBranch)?.name
    const yearName = years.find((y) => y._id === selectedYear)?.name
    const divisionName = divisions.find((d) => d._id === selectedDivision)?.name

    return (
      <CCard>
        <CCardHeader className="d-flex justify-content-between align-items-center">
          <h5 className="mb-0">
            {viewMode ? 'View' : selectedSubject.hasMarks ? 'Edit' : 'Enter'} Marks
          </h5>
          <div className="d-flex gap-2">
            {viewMode && (
              <ExportButtons
                elementId="marksTable"
                filename={`marks_${selectedSubject.subject_code}`}
                reportTitle={`MARKS SUBMISSION - ${examName} - ${branchName} - ${yearName} - ${divisionName} - ${selectedSubject.name}`}
                excelData={prepareExcelData()}
                institution={institution}
              />
            )}
            <CButton
              color="secondary"
              onClick={() => {
                setShowCreateForm(false)
                setViewMode(false)
              }}
            >
              Back to Subjects
            </CButton>
          </div>
        </CCardHeader>
        <CCardBody>
          <div className="mb-4">
            <CCard>
              <CCardBody className="bg-light">
                <div className="row g-3">
                  <div className="col-md-6">
                    <div className="d-flex">
                      <strong className="me-2">Subject:</strong>
                      <span>{selectedSubject.name}</span>
                    </div>
                    <div className="d-flex mt-2">
                      <strong className="me-2">Subject Code:</strong>
                      <span>{selectedSubject.subject_code}</span>
                    </div>
                    <div className="d-flex mt-2">
                      <strong className="me-2">Category:</strong>
                      <span>
                        {selectedSubject.category.charAt(0).toUpperCase() +
                          selectedSubject.category.slice(1)}
                      </span>
                    </div>
                  </div>
                  <div className="col-md-6">
                    <div className="d-flex">
                      <strong className="me-2">Exam:</strong>
                      <span>{examCategories.find((e) => e._id === selectedExam)?.category}</span>
                    </div>
                    <div className="d-flex mt-2">
                      <strong className="me-2">Branch:</strong>
                      <span>{branches.find((b) => b._id === selectedBranch)?.name}</span>
                    </div>
                    <div className="d-flex mt-2">
                      <strong className="me-2">Year:</strong>
                      <span>{years.find((y) => y._id === selectedYear)?.name}</span>
                    </div>
                    <div className="d-flex mt-2">
                      <strong className="me-2">Division:</strong>
                      <span>{divisions.find((d) => d._id === selectedDivision)?.name}</span>
                    </div>
                    <div className="d-flex mt-2">
                      <strong className="me-2">Faculty:</strong>
                      <span>{selectedSubject.facultyNames}</span>
                    </div>
                  </div>
                </div>
              </CCardBody>
            </CCard>
          </div>

          <div className="table-responsive">
            <div id="marksTable">
              <div className="text-center mb-4">
                <h5 className="mb-1 fw-bold text-primary">{institution?.college_name}</h5>
                <p className="small text-muted mb-3">{institution?.college_address}</p>
                <h3 className="mb-1 fw-bold small text-bold">MARKS SUBMISSION</h3>
              </div>
              <CTable bordered hover>
                <CTableHead>
                  <CTableRow>
                    <CTableHeaderCell style={{ width: '80px' }}>Roll No</CTableHeaderCell>
                    <CTableHeaderCell>Student Name</CTableHeaderCell>
                    <CTableHeaderCell className="text-center" style={{ width: '200px' }}>
                      Theory Marks
                      <div className="small text-muted">Marks | Absent</div>
                    </CTableHeaderCell>
                    <CTableHeaderCell className="text-center" style={{ width: '200px' }}>
                      Practical Marks
                      <div className="small text-muted">Marks | Absent</div>
                    </CTableHeaderCell>
                    <CTableHeaderCell className="text-center" style={{ width: '200px' }}>
                      Assignment Marks
                      <div className="small text-muted">Marks | Absent</div>
                    </CTableHeaderCell>
                    <CTableHeaderCell style={{ width: '100px' }}>Total</CTableHeaderCell>
                  </CTableRow>
                </CTableHead>
                <CTableBody>
                  {currentStudents.map((student) => (
                    <CTableRow key={student._id}>
                      <CTableDataCell>{student.rollNumber}</CTableDataCell>
                      <CTableDataCell>
                        {student.firstName} {student.surName}
                      </CTableDataCell>
                      <CTableDataCell>
                        <div className="d-flex align-items-center gap-2">
                          <CFormInput
                            type="number"
                            value={marksData[student._id]?.theory.marks || ''}
                            onChange={(e) =>
                              handleMarkChange(student._id, 'theory', 'marks', e.target.value)
                            }
                            disabled={viewMode || marksData[student._id]?.theory.isAbsent}
                          />
                          <CFormCheck
                            checked={marksData[student._id]?.theory.isAbsent || false}
                            onChange={(e) =>
                              handleMarkChange(student._id, 'theory', 'isAbsent', e.target.checked)
                            }
                            label="AB"
                            disabled={viewMode}
                          />
                        </div>
                      </CTableDataCell>
                      <CTableDataCell>
                        <div className="d-flex align-items-center gap-2">
                          <CFormInput
                            type="number"
                            value={marksData[student._id]?.practical.marks || ''}
                            onChange={(e) =>
                              handleMarkChange(student._id, 'practical', 'marks', e.target.value)
                            }
                            disabled={viewMode || marksData[student._id]?.practical.isAbsent}
                          />
                          <CFormCheck
                            checked={marksData[student._id]?.practical.isAbsent || false}
                            onChange={(e) =>
                              handleMarkChange(
                                student._id,
                                'practical',
                                'isAbsent',
                                e.target.checked,
                              )
                            }
                            label="AB"
                            disabled={viewMode}
                          />
                        </div>
                      </CTableDataCell>
                      <CTableDataCell>
                        <div className="d-flex align-items-center gap-2">
                          <CFormInput
                            type="number"
                            value={marksData[student._id]?.assignment.marks || ''}
                            onChange={(e) =>
                              handleMarkChange(student._id, 'assignment', 'marks', e.target.value)
                            }
                            disabled={viewMode || marksData[student._id]?.assignment.isAbsent}
                          />
                          <CFormCheck
                            checked={marksData[student._id]?.assignment.isAbsent || false}
                            onChange={(e) =>
                              handleMarkChange(
                                student._id,
                                'assignment',
                                'isAbsent',
                                e.target.checked,
                              )
                            }
                            label="AB"
                            disabled={viewMode}
                          />
                        </div>
                      </CTableDataCell>
                      <CTableDataCell className="text-center">
                        <strong>{calculateTotal(student._id)}</strong>
                      </CTableDataCell>
                    </CTableRow>
                  ))}
                </CTableBody>
              </CTable>
            </div>
          </div>

          <div className="d-flex justify-content-between align-items-center mt-3">
            <div>
              {'Showing '}
              {indexOfFirstStudent + 1} to {Math.min(indexOfLastStudent, students.length)} of{' '}
              {students.length} students
            </div>
            {students.length > studentsPerPage && (
              <CPagination aria-label="Student navigation">
                <CPaginationItem
                  aria-label="Previous"
                  onClick={() => handleStudentPageChange(studentsCurrentPage - 1)}
                  disabled={studentsCurrentPage === 1}
                >
                  <span aria-hidden="true">&laquo;</span>
                </CPaginationItem>

                {[...Array(totalStudentPages)].map((_, index) => {
                  const pageNum = index + 1
                  if (
                    pageNum === 1 ||
                    pageNum === totalStudentPages ||
                    (pageNum >= studentsCurrentPage - 1 && pageNum <= studentsCurrentPage + 1)
                  ) {
                    return (
                      <CPaginationItem
                        key={pageNum}
                        active={studentsCurrentPage === pageNum}
                        onClick={() => handleStudentPageChange(pageNum)}
                      >
                        {pageNum}
                      </CPaginationItem>
                    )
                  }
                  if (pageNum === studentsCurrentPage - 2 || pageNum === studentsCurrentPage + 2) {
                    return (
                      <CPaginationItem key={`ellipsis-${pageNum}`} disabled>
                        ...
                      </CPaginationItem>
                    )
                  }
                  return null
                })}

                <CPaginationItem
                  aria-label="Next"
                  onClick={() => handleStudentPageChange(studentsCurrentPage + 1)}
                  disabled={studentsCurrentPage === totalStudentPages}
                >
                  <span aria-hidden="true">&raquo;</span>
                </CPaginationItem>
              </CPagination>
            )}
          </div>

          {!viewMode && (
            <div className="d-flex justify-content-end mt-4 gap-2">
              <CButton color="secondary" onClick={() => setShowCreateForm(false)}>
                Cancel
              </CButton>
              <CButton color="primary" onClick={handleSaveMarks} disabled={isSubmitting}>
                {isSubmitting ? (
                  <>
                    <CSpinner size="sm" className="me-2" />
                    Saving...
                  </>
                ) : (
                  'Save Marks'
                )}
              </CButton>
            </div>
          )}
        </CCardBody>
      </CCard>
    )
  }

  const renderSubjectActions = (subject) => (
    <div className="d-flex gap-2">
      {!subject.hasMarks ? (
        <CButton color="primary" size="sm" onClick={() => handleCreateClick(subject)}>
          Create
        </CButton>
      ) : (
        <>
          <CButton color="success" size="sm" onClick={() => handleEditClick(subject)}>
            Edit
          </CButton>
          <CButton color="info" size="sm" onClick={() => handleViewClick(subject)}>
            View
          </CButton>
        </>
      )}
    </div>
  )

  if (loading) {
    return (
      <div className="d-flex justify-content-center p-4">
        <CSpinner />
      </div>
    )
  }

  return (
    <div className="p-4">
      {!showCreateForm ? (
        <>
          <CCard>
            <CCardHeader>
              <strong>Select Exam Details</strong>
            </CCardHeader>
            <CCardBody>
              <div className="text-center mb-4">
                <h5 className="mb-1 fw-bold text-primary">{institution?.college_name}</h5>
                <p className="small text-muted mb-3">{institution?.college_address}</p>
                <h3 className="mb-1 fw-bold small text-bold">MARKS SUBMISSION</h3>
              </div>

              {error && <CAlert color="danger">{error}</CAlert>}
              <CForm onSubmit={handleSubmit}>
                <div className="row">
                  <div className="col-md-6 mb-3">
                    <CFormSelect
                      value={selectedExam}
                      onChange={(e) => setSelectedExam(e.target.value)}
                      required
                      label="Select Exam"
                    >
                      <option value="">Choose exam...</option>
                      {examCategories.map((exam) => (
                        <option key={exam._id} value={exam._id}>
                          {exam.category} ({exam.code})
                        </option>
                      ))}
                    </CFormSelect>
                  </div>
                  <div className="col-md-6 mb-3">
                    <CFormSelect
                      value={selectedBranch}
                      onChange={(e) => setSelectedBranch(e.target.value)}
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
                  <div className="col-md-6 mb-3">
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
                  <div className="col-md-6 mb-3">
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
                      'Search'
                    )}
                  </CButton>
                </div>
              </CForm>
            </CCardBody>
          </CCard>

          {showResults && (
            <CCard className="mt-4">
              <CCardHeader>
                <strong>Subject Listing</strong>
              </CCardHeader>
              <CCardBody>
                <div className="text-center mb-4">
                  <h5 className="mb-1 fw-bold text-primary">{institution?.college_name}</h5>
                  <p className="small text-muted mb-3">{institution?.college_address}</p>
                  <h3 className="mb-1 fw-bold small text-bold">MARKS SUBMISSION</h3>
                </div>
                <CTable bordered hover responsive>
                  <CTableHead>
                    <CTableRow>
                      <CTableHeaderCell>Subject Name</CTableHeaderCell>
                      <CTableHeaderCell>Subject Code</CTableHeaderCell>
                      <CTableHeaderCell>Faculty</CTableHeaderCell>
                      <CTableHeaderCell>Category</CTableHeaderCell>
                      <CTableHeaderCell>Actions</CTableHeaderCell>
                    </CTableRow>
                  </CTableHead>
                  <CTableBody>
                    {subjectsList.length > 0 ? (
                      subjectsList
                        .slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage)
                        .map((subject) => (
                          <CTableRow key={subject._id}>
                            <CTableDataCell>{subject.name}</CTableDataCell>
                            <CTableDataCell>{subject.subject_code}</CTableDataCell>
                            <CTableDataCell>{subject.facultyNames}</CTableDataCell>
                            <CTableDataCell>
                              {subject.category.charAt(0).toUpperCase() + subject.category.slice(1)}
                            </CTableDataCell>
                            <CTableDataCell>{renderSubjectActions(subject)}</CTableDataCell>
                          </CTableRow>
                        ))
                    ) : (
                      <CTableRow>
                        <CTableDataCell colSpan="5" className="text-center">
                          No subjects found for the selected criteria
                        </CTableDataCell>
                      </CTableRow>
                    )}
                  </CTableBody>
                </CTable>

                {subjectsList.length > itemsPerPage && (
                  <div className="d-flex justify-content-between align-items-center mt-4">
                    <div>
                      Showing {(currentPage - 1) * itemsPerPage + 1} to{' '}
                      {Math.min(currentPage * itemsPerPage, subjectsList.length)} of{' '}
                      {subjectsList.length} subjects
                    </div>
                    <CPagination aria-label="Page navigation">
                      <CPaginationItem
                        aria-label="Previous"
                        onClick={() => setCurrentPage((prev) => Math.max(prev - 1, 1))}
                        disabled={currentPage === 1}
                      >
                        <span aria-hidden="true">&laquo;</span>
                      </CPaginationItem>

                      {Array.from({ length: totalPages }, (_, index) => {
                        const pageNumber = index + 1
                        // Show first page, last page, and pages around current page
                        if (
                          pageNumber === 1 ||
                          pageNumber === totalPages ||
                          (pageNumber >= currentPage - 1 && pageNumber <= currentPage + 1)
                        ) {
                          return (
                            <CPaginationItem
                              key={pageNumber}
                              active={currentPage === pageNumber}
                              onClick={() => setCurrentPage(pageNumber)}
                            >
                              {pageNumber}
                            </CPaginationItem>
                          )
                        }
                        // Show ellipsis
                        if (pageNumber === currentPage - 2 || pageNumber === currentPage + 2) {
                          return (
                            <CPaginationItem key={`ellipsis-${pageNumber}`} disabled>
                              ...
                            </CPaginationItem>
                          )
                        }
                        return null
                      })}

                      <CPaginationItem
                        aria-label="Next"
                        onClick={() => setCurrentPage((prev) => Math.min(prev + 1, totalPages))}
                        disabled={currentPage === totalPages}
                      >
                        <span aria-hidden="true">&raquo;</span>
                      </CPaginationItem>
                    </CPagination>
                  </div>
                )}
              </CCardBody>
            </CCard>
          )}
        </>
      ) : (
        renderMarksCreationForm()
      )}
    </div>
  )
}

export default CreateMarks
