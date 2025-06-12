import React, { useState, useEffect, useCallback } from 'react'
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
import { cilPencil, cilCloudUpload, cilArrowCircleBottom, cilArrowCircleTop, cilCloudDownload } from '@coreui/icons'
import CIcon from '@coreui/icons-react'
import { toast } from 'react-toastify'
import axios from '../utils'
import ExportButtons from './ExportButtons'
import * as XLSX from 'xlsx'
import { useDropzone } from 'react-dropzone'

const CreateMarks = () => {
  const navigate = useNavigate()

  // Move all useState hooks to the top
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
  const [itemsPerPage] = useState(10)
  const [totalPages, setTotalPages] = useState(1)
  const [studentsCurrentPage, setStudentsCurrentPage] = useState(1)
  const [studentsPerPage] = useState(10)
  const [viewMode, setViewMode] = useState(false)
  const [institution, setInstitution] = useState(null)
  const [showImport, setShowImport] = useState(false)
  const [isImporting, setIsImporting] = useState(false)
  const [isDropActive, setIsDropActive] = useState(false)
  const [selectedFile, setSelectedFile] = useState(null)
  const [userRole] = useState(localStorage.getItem('userRole'))

  const [originalMarksData, setOriginalMarksData] = useState({})
  const [changedFields, setChangedFields] = useState({})

  const onDrop = useCallback((acceptedFiles) => {
    const file = acceptedFiles[0]
    setSelectedFile(file)
    toast.success(`File "${file.name}" selected successfully`)
  }, [])

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: {
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': ['.xlsx'],
      'application/vnd.ms-excel': ['.xls'],
    },
    multiple: false,
    onDragEnter: () => setIsDropActive(true),
    onDragLeave: () => setIsDropActive(false),
  })

  const [facultyDetails, setFacultyDetails] = useState(null)

  const getAuthHeaders = () => ({
    headers: {
      Authorization: `Bearer ${localStorage.getItem('token')}`,
      'Content-Type': 'application/json',
    },
  })

  useEffect(() => {
    const fetchUserDetails = async () => {
      try {
        const token = localStorage.getItem('token')
        if (!token) return

        const response = await axios.get('/api/attendance/me', {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        })

        const user = response.data
        if (!user) return

        const role = user.designation_id?.name?.toLowerCase()
        if (role === 'faculty') {
          setFacultyDetails(user)
        }
      } catch (error) {
        console.error('Error fetching user details:', error)
        toast.error('Error loading user details')
      }
    }

    fetchUserDetails()
  }, [])

  useEffect(() => {
    const fetchOptions = async () => {
      try {
        setLoading(true)
        const headers = getAuthHeaders()

        let finalOptions = {
          branches: [],
          years: [],
          divisions: [],
        }

        if (userRole === 'faculty' && facultyDetails?._id) {
          try {
            const allocationsRes = await axios.get(
              `/api/allocations?register_ids=${facultyDetails._id}`,
              headers,
            )

            if (allocationsRes.data && allocationsRes.data.length > 0) {
              const uniqueBranches = new Map()
              const uniqueYears = new Map()
              const uniqueDivisions = new Map()

              allocationsRes.data.forEach((allocation) => {
                if (allocation.branch_id) {
                  uniqueBranches.set(allocation.branch_id._id, allocation.branch_id)
                }
                if (allocation.year_id) {
                  uniqueYears.set(allocation.year_id._id, allocation.year_id)
                }
                if (allocation.division_id) {
                  uniqueDivisions.set(allocation.division_id._id, allocation.division_id)
                }
              })

              finalOptions = {
                branches: Array.from(uniqueBranches.values()),
                years: Array.from(uniqueYears.values()),
                divisions: Array.from(uniqueDivisions.values()),
              }

              if (finalOptions.branches.length > 0) {
                setSelectedBranch(finalOptions.branches[0]._id)
                setSelectedYear(finalOptions.years[0]?._id || '')
                setSelectedDivision(finalOptions.divisions[0]?._id || '')
              }
            }
          } catch (error) {
            console.error('Error fetching faculty allocations:', error)
            toast.error('Error loading faculty allocations')
          }
        } else {
          const [branchRes, yearRes, divisionRes] = await Promise.all([
            axios.get('/api/branches', headers),
            axios.get('/api/years', headers),
            axios.get('/api/divisions', headers),
          ])

          finalOptions = {
            branches: branchRes.data,
            years: yearRes.data,
            divisions: divisionRes.data,
          }
        }

        setBranches(finalOptions.branches)
        setYears(finalOptions.years)
        setDivisions(finalOptions.divisions)
      } catch (error) {
        console.error('Error fetching options:', error)
        toast.error('Error loading form options')
      } finally {
        setLoading(false)
      }
    }

    fetchOptions()
  }, [userRole, facultyDetails])

  useEffect(() => {
    const fetchData = async () => {
      try {
        const token = localStorage.getItem('token')
        if (!token) {
          navigate('/login')
          return
        }

        axios.defaults.headers.common['Authorization'] = `Bearer ${token}`

        const [examResponse, branchResponse, yearResponse, divisionResponse, institutionResponse] =
          await Promise.all([
            axios.get('/api/examCategory'),
            axios.get('/api/branches'),
            axios.get('/api/years'),
            axios.get('/api/divisions'),
            axios.get('/api/institution'),
          ])

        setExamCategories(examResponse.data)
        setBranches(branchResponse.data)
        setYears(yearResponse.data)
        setDivisions(divisionResponse.data)
        setInstitution(institutionResponse.data)
      } catch (error) {
        toast.error('Failed to load required data')
      } finally {
        setLoading(false)
      }
    }

    fetchData()
  }, [navigate])

  const fetchSubjects = async () => {
    console.log('fetchSubjects - Starting with params:', {
      selectedExam,
      selectedBranch,
      selectedYear,
      selectedDivision,
    })

    if (!selectedBranch || !selectedYear || !selectedExam) {
      console.log('fetchSubjects - Missing required fields')
      return
    }

    setIsSubmitting(true)
    try {
      const params = {
        examcategory: selectedExam,
        branch: selectedBranch,
        year: selectedYear,
      }

      const isSupplementary = examCategories
        .find((cat) => cat._id === selectedExam)
        ?.category?.toLowerCase()
        .includes('supplementary')

      if (!isSupplementary && selectedDivision) {
        params.division = selectedDivision
      }

      console.log('fetchSubjects - Making API call with params:', params)

      const response = await axios.get('/api/marks/subjects', {
        params,
        headers: getAuthHeaders().headers,
      })

      console.log('fetchSubjects - API Response:', response.data)

      setSubjectsList(response.data)
      setShowResults(true)
      setTotalPages(Math.ceil(response.data.length / itemsPerPage))
    } catch (error) {
      console.error('fetchSubjects - Error:', error)
      setError(error.response?.data?.message || 'Error fetching subjects')
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleSubmit = (e) => {
    e.preventDefault()
    const isSupplementary = examCategories
      .find((cat) => cat._id === selectedExam)
      ?.category.toLowerCase()
      .includes('supplementary')

    if (!selectedBranch || !selectedYear || !selectedExam) {
      toast.error('Please select Branch, Year, and Exam Category')
      return
    }

    if (!isSupplementary && !selectedDivision) {
      toast.error('Please select Division')
      return
    }

    fetchSubjects()
  }

  const handleCreateClick = async (subject) => {
    setSelectedSubject(subject)
    setLoadingStudents(true)
    try {
      const isSupplementary = examCategories
        .find((exam) => exam._id === selectedExam)
        ?.category.toLowerCase()
        .includes('supplementary')

      let studentsData
      if (isSupplementary) {
        const response = await axios.get('/api/marks/supplementary', {
          params: {
            examcategory: selectedExam,
            branch: selectedBranch,
            year: selectedYear,
          },
        })

        studentsData = response.data
          .filter((mark) => mark.subject._id === subject._id)
          .map((mark) => ({
            _id: mark.student_id._id,
            firstName: mark.student_id.firstName,
            surName: mark.student_id.surName,
            rollNumber: mark.student_id.rollNumber,
          }))
      } else {
        const response = await axios.get('/api/attendance/students', {
          params: {
            branch_id: selectedBranch,
            year_id: selectedYear,
            division_id: selectedDivision,
            subject_id: subject._id,
            category: subject.category,
          },
        })
        studentsData = response.data
      }

      const sortedStudents = studentsData.sort((a, b) => a.rollNumber - b.rollNumber)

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
    console.log('handleEditClick - Starting with subject:', subject)
    setSelectedSubject(subject)
    setLoadingStudents(true)

    try {
      const isSupplementary = examCategories
        .find((exam) => exam._id === selectedExam)
        ?.category.toLowerCase()
        .includes('supplementary')

      let response
      if (isSupplementary) {
        response = await axios.get('/api/marks/supplementary', {
          params: {
            examcategory: selectedExam,
            branch: selectedBranch,
            year: selectedYear,
          },
        })
        // Filter marks for the selected subject
        response.data = response.data.filter((mark) => mark.subject._id === subject._id)
      } else {
        response = await axios.get('/api/marks/subject/display', {
          params: {
            examcategory: selectedExam,
            branch: selectedBranch,
            year: selectedYear,
            division: selectedDivision,
            subject: subject._id,
          },
        })
      }

      console.log('handleEditClick - API Response:', response.data)

      const studentsData = response.data
      setStudents(studentsData)

      // Create marks data object
      const marksObj = {}
      studentsData.forEach((student) => {
        const studentId = isSupplementary ? student.student_id._id : student.student_id?._id
        marksObj[studentId] = {
          theory: {
            marks: student.theory?.marks,
            isAbsent: student.theory?.isAbsent || false,
          },
          practical: {
            marks: student.practical?.marks,
            isAbsent: student.practical?.isAbsent || false,
          },
          assignment: {
            marks: student.assignment?.marks,
            isAbsent: student.assignment?.isAbsent || false,
          },
        }
      })

      console.log('handleEditClick - Processed marks data:', marksObj)

      setMarksData(marksObj)
      setOriginalMarksData(JSON.parse(JSON.stringify(marksObj)))
      setShowCreateForm(true)
    } catch (error) {
      console.error('handleEditClick - Error:', error)
      toast.error(error.response?.data?.message || 'Error fetching marks')
    } finally {
      setLoadingStudents(false)
    }
  }

  const handleViewClick = async (subject) => {
    console.log('handleViewClick - Starting with subject:', subject)
    setSelectedSubject(subject)
    setLoadingStudents(true)
    setViewMode(true)

    try {
      const isSupplementary = examCategories
        .find((exam) => exam._id === selectedExam)
        ?.category.toLowerCase()
        .includes('supplementary')

      let response
      if (isSupplementary) {
        response = await axios.get('/api/marks/supplementary', {
          params: {
            examcategory: selectedExam,
            branch: selectedBranch,
            year: selectedYear,
          },
        })
        response.data = response.data.filter((mark) => mark.subject._id === subject._id)

        response.data = response.data.map((mark) => ({
          student_id: mark.student_id,
          theory: mark.theory,
          practical: mark.practical,
          assignment: mark.assignment,
          total_marks: mark.total_marks,
          result: mark.result,
        }))
      } else {
        response = await axios.get('/api/marks/subject/display', {
          params: {
            examcategory: selectedExam,
            branch: selectedBranch,
            year: selectedYear,
            division: selectedDivision,
            subject: subject._id,
          },
        })
      }

      console.log('handleViewClick - API Response:', response.data)

      const studentsData = response.data
      setStudents(studentsData)

      const marksObj = {}
      studentsData.forEach((student) => {
        const studentId = isSupplementary
          ? student.student_id._id
          : student.student_id?._id || student.student_id
        if (!studentId) {
          console.warn('Missing student ID:', student)
          return
        }

        marksObj[studentId] = {
          theory: {
            marks: student.theory?.marks ?? '', // Use nullish coalescing
            isAbsent: Boolean(student.theory?.isAbsent),
          },
          practical: {
            marks: student.practical?.marks ?? '', // Use nullish coalescing
            isAbsent: Boolean(student.practical?.isAbsent),
          },
          assignment: {
            marks: student.assignment?.marks ?? '', // Use nullish coalescing
            isAbsent: Boolean(student.assignment?.isAbsent),
          },
        }
      })

      console.log('handleViewClick - Processed marks data:', marksObj)

      setMarksData(marksObj)
      setOriginalMarksData(JSON.parse(JSON.stringify(marksObj)))
      setShowCreateForm(true)
    } catch (error) {
      console.error('handleViewClick - Error:', error)
      toast.error(error.response?.data?.message || 'Error fetching marks')
    } finally {
      setLoadingStudents(false)
    }
  }

  const isFieldChanged = (studentId, type) => {
    return changedFields[studentId]?.[type] || false
  }

  const fetchMaxMarks = async (examCategoryId, subjectId) => {
    try {
      console.log(
        `Fetching max marks for Exam Category ID: ${examCategoryId}, Subject ID: ${subjectId}`,
      )
      const response = await axios.get(`/api/exam-minmax/${examCategoryId}/${subjectId}`)
      return response.data
    } catch (error) {
      console.error('Error fetching max marks:', error)
      toast.error('Error fetching max marks')
      return null
    }
  }

  const handleMarkChange = async (studentId, type, field, value) => {
    console.log('handleMarkChange called:', { studentId, type, field, value })

    if (field === 'marks' && value < 0) {
      toast.error('Marks cannot be less than 0')
      return
    }

    let finalValue = value
    if (field === 'marks') {
      try {
        const maxMarks = await fetchMaxMarks(selectedExam, selectedSubject._id)
        if (maxMarks) {
          const maxAllowed = maxMarks[`max${type.charAt(0).toUpperCase() + type.slice(1)}`]
          if (value > maxAllowed) {
            toast.error(
              `${type.charAt(0).toUpperCase() + type.slice(1)} marks cannot exceed ${maxAllowed}`,
            )
            finalValue = maxAllowed.toString()
          }
        }
      } catch (error) {
        console.error('Error validating marks:', error)
      }
    }

    // If it's the isAbsent field being toggled
    if (field === 'isAbsent') {
      console.log('Handling isAbsent toggle:', { currentState: marksData[studentId]?.[type] })

      setMarksData((prev) => {
        const prevData = prev[studentId]?.[type] || {}
        console.log('Previous data:', prevData)

        const newState = {
          ...prev,
          [studentId]: {
            ...prev[studentId],
            [type]: {
              marks: value ? '0' : prevData.marks || '0',
              isAbsent: value,
            },
          },
        }

        console.log('New state:', newState[studentId][type])
        return newState
      })
    } else {
      // Handle marks update
      console.log('Handling marks update:', { currentValue: finalValue })

      setMarksData((prev) => {
        const newState = {
          ...prev,
          [studentId]: {
            ...prev[studentId],
            [type]: {
              marks: finalValue,
              isAbsent: false, // Also unset isAbsent when marks are being entered
            },
          },
        }

        console.log('New marks state:', newState[studentId][type])
        return newState
      })
    }

    // Track changes by comparing with original data
    const originalValue = originalMarksData[studentId]?.[type]?.[field]
    const isChanged = JSON.stringify(originalValue) !== JSON.stringify(finalValue)
    console.log('Change tracking:', { originalValue, finalValue, isChanged })

    setChangedFields((prev) => {
      const newChangedFields = {
        ...prev,
        [studentId]: {
          ...prev[studentId],
          [type]: isChanged,
        },
      }
      console.log('Updated changed fields:', newChangedFields)
      return newChangedFields
    })
  }

  const calculateTotal = (studentId) => {
    const student = marksData[studentId]
    if (!student) return 0

    let total = 0
    if (!student.theory.isAbsent) {
      total += Number(student.theory.marks || 0)
    }
    if (!student.practical.isAbsent) {
      total += Number(student.practical.marks || 0)
    }
    if (!student.assignment.isAbsent) {
      total += Number(student.assignment.marks || 0)
    }

    return total
  }

  const indexOfLastStudent = studentsCurrentPage * studentsPerPage
  const indexOfFirstStudent = indexOfLastStudent - studentsPerPage
  const currentStudents = students.slice(indexOfFirstStudent, indexOfLastStudent)
  const totalStudentPages = Math.ceil(students.length / studentsPerPage)

  const handleStudentPageChange = (pageNumber) => {
    setStudentsCurrentPage(pageNumber)
  }

  const checkPassingCriteria = async (studentId) => {
    const student = marksData[studentId]
    if (!student) return false

    const maxMarks = await fetchMaxMarks(selectedExam, selectedSubject._id)
    if (!maxMarks) return false

    const theoryPass = student.theory.marks >= maxMarks.minTheory
    const practicalPass = student.practical.marks >= maxMarks.minPractical
    const assignmentPass = student.assignment.marks >= maxMarks.minAssignment

    return theoryPass && practicalPass && assignmentPass
  }

  const handleSaveMarks = async () => {
    if (!selectedSubject || students.length === 0) {
      toast.error('No data to save')
      return
    }

    try {
      const changedStudents = students.filter((student) => {
        const studentId = student._id || student.student_id?._id
        return changedFields[studentId] && Object.values(changedFields[studentId]).some(Boolean)
      })

      if (changedStudents.length === 0) {
        toast.info('No changes detected')
        return
      }

      const studentsData = await Promise.all(
        changedStudents.map(async (student) => {
          const studentId = student._id || student.student_id?._id
          const studentMarks = marksData[studentId]

          return {
            student_id: studentId,
            theory: studentMarks.theory,
            practical: studentMarks.practical,
            assignment: studentMarks.assignment,
            changedFields: changedFields[studentId],
          }
        }),
      )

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

      console.log('Saving with payload:', payload)

      if (selectedSubject.hasMarks) {
        await axios.put('/api/marks', payload)
        toast.success('Marks updated successfully')
      } else {
        await axios.post('/api/marks', payload)
        toast.success('Marks created successfully')
      }

      setShowCreateForm(false)
      fetchSubjects()
    } catch (error) {
      console.error('Error saving marks:', error)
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

  const exportToExcel = () => {
    const header = [
      'Roll No',
      'Student Name',
      'Theory Marks',
      'Practical Marks',
      'Assignment Marks',
      'Total',
    ]
    const data = currentStudents.map((student) => [
      student.rollNumber,
      `${student.firstName} ${student.surName}`,
      marksData[student._id]?.theory.isAbsent
        ? 'Absent'
        : marksData[student._id]?.theory.marks || '0',
      marksData[student._id]?.practical.isAbsent
        ? 'Absent'
        : marksData[student._id]?.practical.marks || '0',
      marksData[student._id]?.assignment.isAbsent
        ? 'Absent'
        : marksData[student._id]?.assignment.marks || '0',
      calculateTotal(student._id),
    ])

    const ws = XLSX.utils.aoa_to_sheet([
      [`${institution?.college_name || ''}`],
      [`${institution?.college_address || ''}`],
      ['MARKS SUBMISSION'],
      [],
      header,
      ...data,
    ])

    const wb = XLSX.utils.book_new()
    XLSX.utils.book_append_sheet(wb, ws, 'Marks')

    const max_width = header.map((_, i) =>
      Math.max(
        ...[header[i], ...data.map((row) => String(row[i]))].map((str) => (str ? str.length : 0)),
      ),
    )
    ws['!cols'] = max_width.map((w) => ({ wch: w + 2 }))

    XLSX.writeFile(wb, `marks_${selectedSubject?.subject_code || 'export'}.xlsx`)
  }

  const downloadImportTemplate = () => {
    try {
      const headers = [
        'Roll No',
        'Name',
        'Theory Marks',
        'Practical Marks',
        'Assignment Marks',
      ]

      const sampleData = [
        [
          '1', // Roll No
          'John Doe', // Student Name
          '80', // Theory Marks
          '85', // Practical Marks
          '90', // Assignment Marks
        ],
        [
          '2',
          'Jane Smith',
          'AB', // Use AB for Absent
          '75',
          '80',
        ],
      ]

      const ws = XLSX.utils.aoa_to_sheet([
        [institution?.college_name || ''],
        [institution?.college_address || ''],
        ['MARKS SUBMISSION'],
        [], // Empty row
        headers,
        ...sampleData
      ])

      // Add column widths
      ws['!cols'] = headers.map(() => ({ wch: 15 }))

      const wb = XLSX.utils.book_new()
      XLSX.utils.book_append_sheet(wb, ws, 'Import Template')

      XLSX.writeFile(wb, 'marks_import_template.xlsx')
    } catch (error) {
      console.error('Error generating template:', error)
      toast.error('Error generating template file')
    }
  }

  const renderMarksCreationForm = () => {
    if (!selectedSubject) return null

    return (
      <CCard>
        {!viewMode && !selectedSubject.hasMarks && (
          <CCard className="mb-4 border-0">
            <CCardHeader
              className="d-flex justify-content-between align-items-center"
              onClick={() => setShowImport(!showImport)}
              style={{ cursor: 'pointer' }}
            >
              <strong>Import Marks</strong>
              <CButton color="link" className="p-0 text-decoration-none">
                <CIcon
                  icon={showImport ? cilArrowCircleTop : cilArrowCircleBottom}
                  size="lg"
                  className="transition-icon"
                />
              </CButton>
            </CCardHeader>

            <div
              className={`form-collapse ${showImport ? 'show' : ''}`}
              style={{
                maxHeight: showImport ? '5000px' : '0',
                overflow: 'hidden',
                transition: 'max-height 0.5s ease-in-out',
              }}
            >
              <CCardBody className="p-4">
                <div className="mb-4 bg-light p-3 rounded">
                  <h6 className="mb-3">Import Instructions:</h6>
                  <ol className="mb-3">
                    <li>Download the template file using the button below</li>
                    <li>
                      Fill in the data following these guidelines:
                      <ul className="mt-2">
                        <li>
                          <strong>Roll No:</strong> Must match student roll numbers exactly
                        </li>
                        <li>
                          <strong>Name:</strong> For reference only, not used during import
                        </li>
                        <li>
                          <strong>Theory/Practical/Assignment Marks:</strong>
                          <ul>
                            <li>Enter numeric values between 0-100</li>
                            <li>Use "AB" or "ABS" for absent students</li>
                            <li>Leave empty to skip</li>
                          </ul>
                        </li>
                      </ul>
                    </li>
                    <li>Save the file and upload using the dropzone below</li>
                  </ol>
                  <CButton
                    color="primary"
                    variant="outline"
                    className="d-flex align-items-center gap-2"
                    onClick={downloadImportTemplate}
                  >
                    <CIcon icon={cilCloudDownload} />
                    Download Import Template
                  </CButton>
                </div>

                <div
                  {...getRootProps()}
                  className={`
                    import-box
                    d-flex flex-column align-items-center justify-content-center
                    border-2 border-dashed rounded-3 p-5
                    ${isDragActive ? 'active' : ''}
                    ${selectedFile ? 'has-file' : ''}
                  `}
                  style={{
                    minHeight: '300px',
                    cursor: 'pointer',
                    transition: 'all 0.3s ease',
                    background: isDragActive ? 'rgba(50, 31, 219, 0.05)' : 'rgba(0, 0, 0, 0.02)',
                    borderColor: selectedFile ? '#2eb85c' : isDragActive ? '#321fdb' : '#999',
                  }}
                >
                  <input {...getInputProps()} />
                  <div className="text-center">
                    <CIcon
                      icon={cilCloudUpload}
                      size="3xl"
                      className={`mb-3 ${
                        selectedFile
                          ? 'text-success'
                          : isDragActive
                            ? 'text-primary'
                            : 'text-secondary'
                      }`}
                      style={{
                        width: '64px',
                        height: '64px',
                        transition: 'all 0.3s ease',
                      }}
                    />

                    {selectedFile ? (
                      <>
                        <h3 className="text-success mb-3">Ready to Import</h3>
                        <div className="file-info p-3 rounded">
                          <p className="mb-1">
                            <strong>File:</strong> {selectedFile.name}
                          </p>
                          <p className="mb-0 text-muted">
                            {(selectedFile.size / 1024 / 1024).toFixed(2)} MB
                          </p>
                        </div>
                      </>
                    ) : (
                      <>
                        <h3 className={isDragActive ? 'text-primary mb-3' : 'mb-3'}>
                          {isDragActive ? 'Drop your file here' : 'Upload Excel File'}
                        </h3>
                        <p className="text-muted mb-2">
                          Drag & drop your Excel file here or click to browse
                        </p>
                        <p className="text-muted small">Supported formats: .xlsx, .xls</p>
                      </>
                    )}
                  </div>
                </div>

                {selectedFile && (
                  <div className="d-flex justify-content-center mt-4">
                    <CButton
                      color="primary"
                      size="lg"
                      onClick={handleImportSubmit}
                      disabled={isImporting}
                      className="px-5 py-2"
                      style={{ minWidth: '200px' }}
                    >
                      {isImporting ? (
                        <>
                          <CSpinner size="sm" className="me-2" />
                          Importing...
                        </>
                      ) : (
                        <>
                          <CIcon icon={cilCloudUpload} className="me-2" />
                          Import Marks
                        </>
                      )}
                    </CButton>
                  </div>
                )}
              </CCardBody>
            </div>
          </CCard>
        )}

        <CCardHeader className="d-flex justify-content-between align-items-center">
          <h5 className="mb-0">
            {viewMode ? 'View' : selectedSubject.hasMarks ? 'Edit' : 'Enter'} Marks
          </h5>
          <div className="d-flex gap-2">
            {!viewMode && !selectedSubject.hasMarks && (
              <CButton color="success" onClick={exportToExcel}>
                Export to Excel
              </CButton>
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
              <CCardBody className="bg">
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
                    <CTableRow key={student._id || student.student_id?._id}>
                      <CTableDataCell>
                        {student.rollNumber || student.student_id?.rollNumber}
                      </CTableDataCell>
                      <CTableDataCell>
                        {student.firstName || student.student_id?.firstName}{' '}
                        {student.surName || student.student_id?.surName}
                      </CTableDataCell>

                      {/* Theory Marks Cell */}
                      <CTableDataCell>
                        <div
                          className={`d-flex align-items-center gap-2 ${
                            isFieldChanged(student._id || student.student_id?._id, 'theory')
                              ? 'changed-field'
                              : ''
                          }`}
                        >
                          <CFormInput
                            type="number"
                            value={marksData[student._id || student.student_id?._id]?.theory?.marks}
                            onChange={(e) =>
                              handleMarkChange(
                                student._id || student.student_id?._id,
                                'theory',
                                'marks',
                                e.target.value,
                              )
                            }
                            disabled={
                              viewMode ||
                              marksData[student._id || student.student_id?._id]?.theory?.isAbsent
                            }
                          />
                          <CFormCheck
                            checked={
                              marksData[student._id || student.student_id?._id]?.theory?.isAbsent
                            }
                            onChange={(e) =>
                              handleMarkChange(
                                student._id || student.student_id?._id,
                                'theory',
                                'isAbsent',
                                e.target.checked,
                              )
                            }
                            label="AB"
                            disabled={viewMode}
                          />
                        </div>
                      </CTableDataCell>

                      {/* Practical Marks Cell */}
                      <CTableDataCell>
                        <div
                          className={`d-flex align-items-center gap-2 ${
                            isFieldChanged(student._id || student.student_id?._id, 'practical')
                              ? 'changed-field'
                              : ''
                          }`}
                        >
                          <CFormInput
                            type="number"
                            value={
                              marksData[student._id || student.student_id?._id]?.practical?.marks
                            }
                            onChange={(e) =>
                              handleMarkChange(
                                student._id || student.student_id?._id,
                                'practical',
                                'marks',
                                e.target.value,
                              )
                            }
                            disabled={
                              viewMode ||
                              marksData[student._id || student.student_id?._id]?.practical?.isAbsent
                            }
                          />
                          <CFormCheck
                            checked={
                              marksData[student._id || student.student_id?._id]?.practical?.isAbsent
                            }
                            onChange={(e) =>
                              handleMarkChange(
                                student._id || student.student_id?._id,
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
                        <div
                          className={`d-flex align-items-center gap-2 ${
                            isFieldChanged(student._id || student.student_id?._id, 'assignment')
                              ? 'changed-field'
                              : ''
                          }`}
                        >
                          <CFormInput
                            type="number"
                            value={
                              marksData[student._id || student.student_id?._id]?.assignment?.marks
                            }
                            onChange={(e) =>
                              handleMarkChange(
                                student._id || student.student_id?._id,
                                'assignment',
                                'marks',
                                e.target.value,
                              )
                            }
                            disabled={
                              viewMode ||
                              marksData[student._id || student.student_id?._id]?.assignment
                                ?.isAbsent
                            }
                          />
                          <CFormCheck
                            checked={
                              marksData[student._id || student.student_id?._id]?.assignment
                                ?.isAbsent
                            }
                            onChange={(e) =>
                              handleMarkChange(
                                student._id || student.student_id?._id,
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

                      {/* Total Marks Cell */}
                      <CTableDataCell className="text-center">
                        <strong>{calculateTotal(student._id || student.student_id?._id)}</strong>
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
              <CButton
                color="primary"
                onClick={handleSaveMarks}
                disabled={isSubmitting || Object.keys(changedFields).length === 0}
              >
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

  const renderSubjectActions = (subject) => {
    const isSupplementary = examCategories
      .find((cat) => cat._id === selectedExam)
      ?.category?.toLowerCase()
      .includes('supplementary')

    return (
      <div className="d-flex gap-2">
        {isSupplementary ? (
          <>
            <CButton color="success" size="sm" onClick={() => handleEditClick(subject)}>
              Edit
            </CButton>
            <CButton color="info" size="sm" onClick={() => handleViewClick(subject)}>
              View
            </CButton>
          </>
        ) : !subject.hasMarks ? (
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
  }

  if (loading) {
    return (
      <div className="d-flex justify-content-center p-4">
        <CSpinner />
      </div>
    )
  }

  const formatErrorMessage = (errors, totalRows, processedCount, errorCount) => {
    if (errors.length === 0) return null

    // Group errors by type
    const groupedErrors = errors.reduce((acc, error) => {
      if (error.includes('Invalid Roll Number')) {
        acc.rollNumber = [...(acc.rollNumber || []), error]
      } else if (error.includes('Theory marks')) {
        acc.theory = [...(acc.theory || []), error]
      } else if (error.includes('Practical marks')) {
        acc.practical = [...(acc.practical || []), error]
      } else if (error.includes('Assignment marks')) {
        acc.assignment = [...(acc.assignment || []), error]
      } else {
        acc.other = [...(acc.other || []), error]
      }
      return acc
    }, {})

    // Format error message
    let message = 'Please fix the following issues:\n\n'

    if (groupedErrors.rollNumber?.length) {
      message += `❌ Invalid Roll Numbers (${groupedErrors.rollNumber.length} students)\n`
    }
    if (groupedErrors.theory?.length) {
      message += `❌ Theory Marks Issues (${groupedErrors.theory.length} entries)\n`
    }
    if (groupedErrors.practical?.length) {
      message += `❌ Practical Marks Issues (${groupedErrors.practical.length} entries)\n`
    }
    if (groupedErrors.assignment?.length) {
      message += `❌ Assignment Marks Issues (${groupedErrors.assignment.length} entries)\n`
    }
    if (groupedErrors.other?.length) {
      message += `❌ Other Issues (${groupedErrors.other.length} entries)\n`
    }

    message += `\nSummary:\n✓ ${processedCount} records processed successfully\n✗ ${errorCount} records failed validation`
    return message
  }

  const validateExcelFormat = (excelData) => {
    if (!Array.isArray(excelData) || excelData.length < 3) {
      throw new Error(
        'Unable to process file. Please ensure:\n\n• File is not empty\n• File follows the template format\n• All required columns are present',
      )
    }

    // Find header row
    const headerRowIndex = excelData.findIndex(
      (row) =>
        Array.isArray(row) &&
        row.some((cell) => cell && typeof cell === 'string' && cell.toLowerCase().includes('roll')),
    )

    if (headerRowIndex === -1) {
      throw new Error(
        'Invalid file structure. Please ensure:\n\n• File contains required headers\n• Headers are in the correct format\n• Download template for reference',
      )
    }

    const headerRow = excelData[headerRowIndex].map((h) => h?.toString().toLowerCase().trim())
    const requiredHeaders = [
      'roll no',
      'name',
      'theory marks',
      'practical marks',
      'assignment marks',
    ]
    const missingHeaders = requiredHeaders.filter(
      (header) => !headerRow.some((h) => h?.includes(header)),
    )

    if (missingHeaders.length > 0) {
      throw new Error(
        `Missing required columns:\n\n${missingHeaders.map((h) => '• ' + h.toUpperCase()).join('\n')}\n\nPlease use the template format`,
      )
    }

    return { headerRowIndex, headers: excelData[headerRowIndex] }
  }

  const handleImportSubmit = async () => {
    if (!selectedFile) {
      toast.error('Please select a file first')
      return
    }

    setIsImporting(true)
    try {
      const reader = new FileReader()
      reader.onload = async (e) => {
        try {
          const data = new Uint8Array(e.target.result)
          const workbook = XLSX.read(data, { type: 'array' })
          const firstSheet = workbook.Sheets[workbook.SheetNames[0]]
          const excelData = XLSX.utils.sheet_to_json(firstSheet, { header: 1 })

          // Initial validation
          if (!Array.isArray(excelData) || excelData.length < 3) {
            toast.error('Invalid file format: File is empty or corrupted')
            return
          }

          let validationMessages = []
          let headerRowIndex = -1

          // Find and validate header row
          for (let i = 0; i < Math.min(10, excelData.length); i++) {
            const row = excelData[i]
            if (
              Array.isArray(row) &&
              row.some(
                (cell) => cell && typeof cell === 'string' && cell.toLowerCase().includes('roll'),
              )
            ) {
              const headerRow = row.map((h) => h?.toString().toLowerCase().trim())
              const requiredHeaders = {
                'roll no': false,
                name: false,
                'theory marks': false,
                'practical marks': false,
                'assignment marks': false,
              }

              headerRow.forEach((header) => {
                if (!header) return
                Object.keys(requiredHeaders).forEach((key) => {
                  if (header.includes(key)) requiredHeaders[key] = true
                })
              })

              const missingHeaders = Object.entries(requiredHeaders)
                .filter(([_, found]) => !found)
                .map(([header]) => header)

              if (missingHeaders.length === 0) {
                headerRowIndex = i
                break
              }

              if (missingHeaders.length > 0) {
                validationMessages.push(`Missing required columns: ${missingHeaders.join(', ')}`)
              }
            }
          }

          if (headerRowIndex === -1) {
            toast.error('Invalid file format: Could not find header row with required columns')
            return
          }

          // Process student data
          const importedData = {}
          const newChangedFields = {}
          const errors = []
          const dataRows = excelData.slice(headerRowIndex + 1).filter(row => row && row.length > 0)
          let processedCount = 0
          let errorCount = 0

          for (let i = 0; i < dataRows.length; i++) {
            const row = dataRows[i]
            const rowNum = headerRowIndex + i + 2

            // Roll number validation
            const rollNumber = row[0]?.toString().trim()
            if (!rollNumber) {
              errorCount++
              continue
            }
            const student = students.find(s => s.rollNumber.toString() === rollNumber)
            if (!student) {
              errors.push(`Invalid Roll Number ${rollNumber} at row ${rowNum}`)
              errorCount++
              continue
            }

            // Marks validation
            const validateMark = (mark, type, rowNum) => {
              if (!mark && mark !== 0 && mark !== '0') {
                errors.push(`Empty ${type} marks at row ${rowNum}`)
                return null
              }

              if (
                typeof mark === 'string' &&
                ['ab', 'abs', 'absent'].includes(mark.toLowerCase())
              ) {
                return { isAbsent: true, marks: 0 }
              }

              const numMarks = Number(mark)
              if (isNaN(numMarks)) {
                errors.push(`Invalid ${type} marks '${mark}' at row ${rowNum}`)
                return null
              }

              if (numMarks < 0 || numMarks > 100) {
                errors.push(
                  `${type} marks must be between 0 and 100, found: ${numMarks} at row ${rowNum}`,
                )
                return null
              }

              return { isAbsent: false, marks: numMarks }
            }

            const theory = validateMark(row[2], 'Theory', rowNum)
            const practical = validateMark(row[3], 'Practical', rowNum)
            const assignment = validateMark(row[4], 'Assignment', rowNum)

            if (!theory || !practical || !assignment) {
              errorCount++
              continue
            }

            const studentId = student._id

            // Compare with original data to track changes
            const originalData = originalMarksData[studentId] || {
              theory: { marks: '', isAbsent: false },
              practical: { marks: '', isAbsent: false },
              assignment: { marks: '', isAbsent: false }
            }

            const isTheoryChanged =
              theory.marks !== originalData.theory.marks ||
              theory.isAbsent !== originalData.theory.isAbsent

            const isPracticalChanged =
              practical.marks !== originalData.practical.marks ||
              practical.isAbsent !== originalData.practical.isAbsent

            const isAssignmentChanged =
              assignment.marks !== originalData.assignment.marks ||
              assignment.isAbsent !== originalData.assignment.isAbsent

            if (isTheoryChanged || isPracticalChanged || isAssignmentChanged) {
              newChangedFields[studentId] = {
                theory: isTheoryChanged,
                practical: isPracticalChanged,
                assignment: isAssignmentChanged
              }
            }

            importedData[studentId] = {
              theory,
              practical,
              assignment
            }
            processedCount++
          }

          if (errors.length > 0) {
            const errorMessage = formatErrorMessage(errors, dataRows.length, processedCount, errorCount)
            toast.error(errorMessage, {
              autoClose: 8000,
              position: 'top-center',
              style: { maxWidth: '500px', whiteSpace: 'pre-line' }
            })
            return
          }

          // Update marks data and changed fields
          setMarksData(prevData => ({
            ...prevData,
            ...importedData
          }))

          setChangedFields(prevFields => ({
            ...prevFields,
            ...newChangedFields
          }))

          toast.success(`Successfully imported ${processedCount} student records`)
          setShowImport(false)
          setSelectedFile(null)
        } catch (error) {
          console.error('Error processing file:', error)
          toast.error(`Error processing file: ${error.message}`)
        }
      }

      reader.onerror = () => {
        toast.error('Error reading file')
      }

      reader.readAsArrayBuffer(selectedFile)
    } catch (error) {
      console.error('Import error:', error)
      toast.error(`Failed to import file: ${error.message}`)
    } finally {
      setIsImporting(false)
    }
  }

  // Add export template function
  const downloadTemplate = () => {
    // Create workbook
    const wb = XLSX.utils.book_new()

    // Sample data
    const data = [
      [institution?.college_name || 'College Name'],
      [institution?.college_address || 'College Address'],
      ['MARKS SUBMISSION'],
      [], // Empty row
      ['Roll No', 'Name', 'Theory Marks', 'Practical Marks', 'Assignment Marks'],
      ['1', 'Sample Student', '75', '80', '85'],
      ['2', 'Another Student', 'AB', '70', '75'],
    ]

    const ws = XLSX.utils.aoa_to_sheet(data)

    // Auto-size columns
    const max_width = data[4].map((_, i) =>
      Math.max(...data.map((row) => (row[i] ? String(row[i]).length : 0))),
    )
    ws['!cols'] = max_width.map((w) => ({ wch: w + 2 }))

    XLSX.utils.book_append_sheet(wb, ws, 'Template')
    XLSX.writeFile(wb, 'marks_import_template.xlsx')
  }

  const renderImportSection = () => (
    <CCard className="mb-4 border-0">
      <CCardHeader className="d-flex justify-content-between align-items-center">
        <strong>Import Marks</strong>
        <div className="d-flex gap-2">
          <CButton
            color="info"
            size="sm"
            onClick={downloadTemplate}
            className="d-flex align-items-center gap-2"
          >
            <CIcon icon={cilCloudUpload} size="sm" />
            Download Template
          </CButton>
          <CButton color="link" className="p-0" onClick={() => setShowImport(!showImport)}>
            <CIcon icon={showImport ? cilArrowCircleTop : cilArrowCircleBottom} size="lg" />
          </CButton>
        </div>
      </CCardHeader>

      <div
        className={`form-collapse ${showImport ? 'show' : ''}`}
        style={{
          maxHeight: showImport ? '5000px' : '0',
          overflow: 'hidden',
          transition: 'max-height 0.5s ease-in-out',
        }}
      >
        <CCardBody className="p-4">
          <div
            {...getRootProps()}
            className={`
              import-box
              d-flex flex-column align-items-center justify-content-center
              border-2 border-dashed rounded-3 p-5
              ${isDragActive ? 'active' : ''}
              ${selectedFile ? 'has-file' : ''}
            `}
            style={{
              minHeight: '300px',
              cursor: 'pointer',
              transition: 'all 0.3s ease',
              background: isDragActive ? 'rgba(50, 31, 219, 0.05)' : 'rgba(0, 0, 0, 0.02)',
              borderColor: selectedFile ? '#2eb85c' : isDragActive ? '#321fdb' : '#999',
            }}
          >
            <input {...getInputProps()} />
            <div className="text-center">
              <CIcon
                icon={cilCloudUpload}
                size="3xl"
                className={`mb-3 ${
                  selectedFile ? 'text-success' : isDragActive ? 'text-primary' : 'text-secondary'
                }`}
                style={{
                  width: '64px',
                  height: '64px',
                  transition: 'all 0.3s ease',
                }}
              />

              {selectedFile ? (
                <>
                  <h3 className="text-success mb-3">Ready to Import</h3>
                  <div className="file-info p-3 rounded">
                    <p className="mb-1">
                      <strong>File:</strong> {selectedFile.name}
                    </p>
                    <p className="mb-0 text-muted">
                      {(selectedFile.size / 1024 / 1024).toFixed(2)} MB
                    </p>
                  </div>
                </>
              ) : (
                <>
                  <h3 className={isDragActive ? 'text-primary mb-3' : 'mb-3'}>
                    {isDragActive ? 'Drop your file here' : 'Upload Excel File'}
                  </h3>
                  <p className="text-muted mb-2">
                    Drag & drop your Excel file here or click to browse
                  </p>
                  <p className="text-muted small">Supported formats: .xlsx, .xls</p>
                </>
              )}
            </div>
          </div>

          {selectedFile && (
            <div className="d-flex justify-content-center mt-4">
              <CButton
                color="primary"
                size="lg"
                onClick={handleImportSubmit}
                disabled={isImporting}
                className="px-5 py-2"
                style={{ minWidth: '200px' }}
              >
                {isImporting ? (
                  <>
                    <CSpinner size="sm" className="me-2" />
                    Importing...
                  </>
                ) : (
                  <>
                    <CIcon icon={cilCloudUpload} className="me-2" />
                    Import Marks
                  </>
                )}
              </CButton>
            </div>
          )}
        </CCardBody>
      </div>
    </CCard>
  )

  return (
    <div className="p-4">
      {!showCreateForm ? (
        <>
          <CCard>
            <CCardHeader>
              <strong>Select Exam Details</strong>
            </CCardHeader>
            <CCardBody>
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
                      disabled={
                        selectedExam &&
                        examCategories
                          .find((exam) => exam._id === selectedExam)
                          ?.category.toLowerCase()
                          .includes('supplementary')
                      }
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
                      {'Showing '}
                      {(currentPage - 1) * itemsPerPage + 1} to{' '}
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
