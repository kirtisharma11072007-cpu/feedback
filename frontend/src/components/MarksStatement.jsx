import React, { useState, useEffect } from 'react'
import {
  CCard,
  CCardBody,
  CCardHeader,
  CForm,
  CFormSelect,
  CFormInput,
  CCol,
  CRow,
  CButton,
  CAlert,
  CImage,
  CContainer,
  CTable,
  CTableHead,
  CTableBody,
  CTableRow,
  CTableHeaderCell,
  CTableDataCell,
  CPagination,
  CPaginationItem,
} from '@coreui/react'
import axios from '../utils'
import { toast } from 'react-toastify'
import { useNavigate } from 'react-router-dom'
import html2canvas from 'html2canvas'
import jsPDF from 'jspdf'

const MarksStatement = () => {
  const [options, setOptions] = useState({
    examCategories: [],
    branches: [],
    years: [],
    divisions: [],
  })
  const [formData, setFormData] = useState({
    examCategory: '',
    branch: '',
    year: '',
    division: '',
    examPeriod: '',
  })
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [institution, setInstitution] = useState(null)
  const [marksData, setMarksData] = useState(null)
  const navigate = useNavigate()
  const [studentDetails, setStudentDetails] = useState({})
  const [currentPage, setCurrentPage] = useState(1)
  const [totalPages, setTotalPages] = useState(0)
  const [pageSize] = useState(1) // Show one student per page

  const getAuthHeaders = () => {
    const token = localStorage.getItem('token')
    if (!token) {
      throw new Error('Authentication token not found')
    }
    return {
      headers: {
        'x-auth-token': token,
        'Content-Type': 'application/json',
      },
    }
  }

  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true)
        setError(null)

        const headers = getAuthHeaders()
        const [branchRes, yearRes, divisionRes, examCatRes, institutionRes] = await Promise.all([
          axios.get('/api/branches', headers),
          axios.get('/api/years', headers),
          axios.get('/api/divisions', headers),
          axios.get('/api/examcategory', headers),
          axios.get('/api/institution', headers),
        ])

        setOptions({
          examCategories: examCatRes.data,
          branches: branchRes.data,
          years: yearRes.data,
          divisions: divisionRes.data,
        })
        setInstitution(institutionRes.data)
      } catch (error) {
        console.error('Error fetching data:', error)
        const errorMessage = error.response?.data?.message || error.message
        setError(errorMessage)
        if (error.response?.status === 401) {
          navigate('/login')
          toast.error('Please login to continue')
        } else {
          toast.error('Error loading form options: ' + errorMessage)
        }
      } finally {
        setLoading(false)
      }
    }

    fetchData()
  }, [navigate])

  const handleInputChange = (e) => {
    const { name, value } = e.target
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }))
  }
  const handleSubmit = async (e) => {
    e.preventDefault()
    setCurrentPage(1) // Reset to first page on new search
    try {
      await fetchMarksData(1)
    } catch (error) {
      console.error('Error fetching marks:', error)
      toast.error('Failed to fetch marks data')
    }
  }

  const fetchStudentDetails = async (rollNumber) => {
    const defaultDetails = {
      universityRollNumber: 'Not Available',
      fatherName: 'Not Available',
      motherName: 'Not Available',
      name: 'Not Available',
      rollNumber,
    }

    try {
      const headers = getAuthHeaders()
      const response = await axios.get('/api/student-registration/search', {
        headers: headers.headers,
        params: {
          rollNumber,
          branch_id: formData.branch,
          year_id: formData.year,
          division_id: formData.division,
        },
      })

      if (!response.data || !Array.isArray(response.data) || response.data.length === 0) {
        console.log(`No student found for Roll Number ${rollNumber}`)
        return defaultDetails
      }

      const student = response.data[0]
      return {
        universityRollNumber: student.universityRollNumber || 'Not Available',
        fatherName: student.fatherName || 'Not Available',
        motherName: student.motherName || 'Not Available',
        name:
          student.firstName && student.surName
            ? `${student.firstName} ${student.surName}`.trim()
            : 'Not Available',
        rollNumber,
      }
    } catch (error) {
      return defaultDetails
    }
  }

  const fetchMarksData = async (pageNumber) => {
    try {
      const headers = getAuthHeaders()
      const response = await axios.get('/api/marks/consolidated', {
        params: {
          branch: formData.branch,
          year: formData.year,
          division: formData.division,
          examCategory: formData.examCategory,
          page: pageNumber,
        },
        headers: headers.headers,
      })

      const studentsWithDetails = response.data.students.map((student) => ({
        ...student,
        universityRollNumber: student.universityRollNumber || 'Not Available',
        fatherName: student.fatherName || 'Not Available',
        motherName: student.motherName || 'Not Available',
        studentName: student.studentName || 'Not Available',
        rollNumber: student.rollNumber,
        marks: student.marks || {},
      }))

      setMarksData({
        ...response.data,
        students: studentsWithDetails,
      })
      setTotalPages(response.data.totalPages || 1)
    } catch (error) {
      toast.error('Failed to fetch marks data')
    }
  }

  const handlePageChange = async (newPage) => {
    if (newPage === currentPage) return
    setCurrentPage(newPage)
    try {
      await fetchMarksData(newPage)
    } catch (error) {
      toast.error('Failed to fetch student data')
    }
  }

  const convertToWords = (num) => {
    if (num === 'AB') return 'Absent'

    const ones = ['', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine']
    const tens = [
      '',
      '',
      'Twenty',
      'Thirty',
      'Forty',
      'Fifty',
      'Sixty',
      'Seventy',
      'Eighty',
      'Ninety',
    ]
    const teens = [
      'Ten',
      'Eleven',
      'Twelve',
      'Thirteen',
      'Fourteen',
      'Fifteen',
      'Sixteen',
      'Seventeen',
      'Eighteen',
      'Nineteen',
    ]

    num = parseInt(num)
    if (isNaN(num)) return 'Zero'
    if (num === 0) return 'Zero'
    if (num < 0) return 'Negative ' + convertToWords(Math.abs(num))

    let words = ''

    if (num >= 1000) {
      words += convertToWords(Math.floor(num / 1000)) + ' Thousand '
      num %= 1000
    }

    if (num >= 100) {
      words += ones[Math.floor(num / 100)] + ' Hundred '
      num %= 100
    }

    if (num > 0) {
      if (words !== '') {
        words += 'and '
      }

      if (num < 10) {
        words += ones[num]
      } else if (num < 20) {
        words += teens[num - 10]
      } else {
        words += tens[Math.floor(num / 10)]
        if (num % 10 > 0) {
          words += ' ' + ones[num % 10]
        }
      }
    }

    return words.trim()
  }

  const calculateTotalForSubject = (marks) => {
    if (!marks) return '0'
    if (marks.theory === 'AB' || marks.practical === 'AB' || marks.assignment === 'AB') return 'AB'

    const theory = isNaN(parseInt(marks.theory)) ? 0 : parseInt(marks.theory)
    const practical = isNaN(parseInt(marks.practical)) ? 0 : parseInt(marks.practical)
    const assignment = isNaN(parseInt(marks.assignment)) ? 0 : parseInt(marks.assignment)

    return (theory + practical + assignment).toString()
  }

  const calculateClassObtained = (percentage) => {
    if (percentage >= 85) return 'DISTINCTION'
    if (percentage >= 60) return 'FIRST CLASS'
    if (percentage >= 50) return 'SECOND CLASS'
    if (percentage >= 35) return 'PASS'
    return 'FAIL'
  }

  const renderStudentMarksTable = (student, subjects) => {
    const totalMaxMarks = (subjects.A.length + subjects.B.length) * 100
    const studentTotalMarks = student.totalMarks || 0
    const percentage =
      totalMaxMarks > 0 ? ((studentTotalMarks / totalMaxMarks) * 100).toFixed(2) : '0.00'
    const classObtained = calculateClassObtained(percentage)

    return (
      <>
        <CTable bordered responsive className="marks-table mt-4">
          <CTableHead>
            <CTableRow className="text-center">
              <CTableHeaderCell rowSpan={2}>Subjects</CTableHeaderCell>
              <CTableHeaderCell rowSpan={2}>Month/ Year</CTableHeaderCell>
              <CTableHeaderCell rowSpan={2}>Max Marks</CTableHeaderCell>
              <CTableHeaderCell rowSpan={2}>Theory Marks</CTableHeaderCell>
              <CTableHeaderCell rowSpan={2}>IA/ Practical Marks</CTableHeaderCell>
              <CTableHeaderCell rowSpan={2}>Assignment Marks</CTableHeaderCell>
            </CTableRow>
            <CTableRow className="text-center">
              <CTableHeaderCell>In Figures</CTableHeaderCell>
              <CTableHeaderCell>In Words</CTableHeaderCell>
            </CTableRow>
          </CTableHead>

          <CTableBody>
            <CTableRow className="">
              <CTableHeaderCell colSpan={1} className="fw-bold">
                Part A - Language
              </CTableHeaderCell>
            </CTableRow>
            {subjects.A.map((subject) => {
              const subjectMarks = student.marks[subject.subject_code] || {}
              const total = calculateTotalForSubject(subjectMarks)

              return (
                <CTableRow key={subject._id} className="text-center">
                  <CTableDataCell className="text-start fw-bold">{subject.name}</CTableDataCell>
                  <CTableDataCell>{formData.examPeriod}</CTableDataCell>
                  <CTableDataCell>100</CTableDataCell>
                  <CTableDataCell>
                    {subjectMarks.theory === 'AB' ? 'AB' : subjectMarks.theory || '-'}
                  </CTableDataCell>
                  <CTableDataCell>
                    {subjectMarks.practical === 'AB' ? 'AB' : subjectMarks.practical || '-'}
                  </CTableDataCell>
                  <CTableDataCell>
                    {subjectMarks.assignment === 'AB' ? 'AB' : subjectMarks.assignment || '-'}
                  </CTableDataCell>
                  <CTableDataCell>{total}</CTableDataCell>
                  <CTableDataCell>{convertToWords(total === 'AB' ? 0 : total)}</CTableDataCell>
                </CTableRow>
              )
            })}

            <CTableRow className="">
              <CTableHeaderCell colSpan={1} className="fw-bold">
                Part B - Optionals
              </CTableHeaderCell>
            </CTableRow>
            {subjects.B.map((subject) => (
              <CTableRow key={subject._id} className="text-center">
                <CTableDataCell className="text-start fw-bold">{subject.name}</CTableDataCell>
                <CTableDataCell>{formData.examPeriod}</CTableDataCell>
                <CTableDataCell>100</CTableDataCell>
                <CTableDataCell>
                  {student.marks[subject.subject_code]?.theory === 'AB'
                    ? 'AB'
                    : student.marks[subject.subject_code]?.theory || '-'}
                </CTableDataCell>
                <CTableDataCell>
                  {student.marks[subject.subject_code]?.practical === 'AB'
                    ? 'AB'
                    : student.marks[subject.subject_code]?.practical || '-'}
                </CTableDataCell>
                <CTableDataCell>
                  {student.marks[subject.subject_code]?.assignment === 'AB'
                    ? 'AB'
                    : student.marks[subject.subject_code]?.assignment || '-'}
                </CTableDataCell>
                <CTableDataCell>{student.marks[subject.subject_code]?.total || '0'}</CTableDataCell>
                <CTableDataCell>
                  {convertToWords(student.marks[subject.subject_code]?.total || 0)}
                </CTableDataCell>
              </CTableRow>
            ))}

            <CTableRow className="">
              <CTableDataCell colSpan={1} className="text-start fw-bold   ">
                Enrollment No. {student.universityRollNumber}
              </CTableDataCell>
              <CTableDataCell colSpan={1} className="text-start fw-bold">
                Total Marks
              </CTableDataCell>
              <CTableDataCell colSpan={1} className="text-start fw-bold">
                {totalMaxMarks}
              </CTableDataCell>
              <CTableDataCell colSpan={3} className="text-start"></CTableDataCell>
              <CTableDataCell colSpan={1} className="text-start fw-bold">
                {studentTotalMarks}
              </CTableDataCell>
              <CTableDataCell colSpan={1} className="text-start fw-bold">
                Percentage: {percentage}%
              </CTableDataCell>
            </CTableRow>

            <CTableRow className="">
              <CTableDataCell colSpan={5} className="text-start fw-bold">
                Marks in Words
              </CTableDataCell>
              <CTableDataCell colSpan={2} className="text-start fw-bold">
                Class Obtained
              </CTableDataCell>
              <CTableDataCell colSpan={4} className="text-start fw-bold">
                {classObtained}
              </CTableDataCell>
            </CTableRow>

            <CTableRow className="">
              <CTableDataCell colSpan={1} className="text-start fw-bold">
                College Code No:
              </CTableDataCell>
              <CTableDataCell colSpan={2} className="text-start fw-bold">
                {institution?.college_code || 'N/A'}
              </CTableDataCell>
              <CTableDataCell colSpan={1} className="text-start fw-bold">
                College Address:
              </CTableDataCell>
              <CTableDataCell colSpan={4} className="text-start fw-bold">
                {institution?.college_address || 'N/A'}
              </CTableDataCell>
            </CTableRow>
          </CTableBody>
        </CTable>

        <div className="d-flex justify-content-between">
          <div>
            <span className="fw-bold">Student Type:</span>{' '}
            <span className="fw-bold">{student.studentType || 'FRESHER'}</span>
          </div>
          <div>
            <span className="fw-bold">Medium:</span>{' '}
            <span className="fw-bold">{student.medium || 'ENGLISH'}</span>
          </div>
        </div>
      </>
    )
  }

  const renderStudentDetails = (student) => {
    console.log('Rendering details for student:', {
      name: student.studentName,
      universityRollNumber: student.universityRollNumber,
      motherName: student.motherName,
      fatherName: student.fatherName,
    })

    const studentDetails = {
      universityRollNumber: student.universityRollNumber || 'Not Available',
      fatherName: student.fatherName || 'Not Available',
      motherName: student.motherName || 'Not Available',
      studentName: student.studentName || 'Not Available',
      rollNumber: student.rollNumber,
      marks: student.marks || {},
    }

    return (
      <div className="student-details p-4 mb-4">
        <CRow>
          <CCol md={12} className="text-center mb-4">
            <CImage
              src={institution?.logo_path || '/assets/custom/logo.jpg'}
              className="mx-auto d-block mb-3"
              style={{ width: '100px', height: '100px', objectFit: 'contain' }}
              onError={(e) => {
                e.target.onerror = null
                e.target.src = '/assets/custom/logo.jpg'
              }}
            />
            <h3 className="society-name fw-bold mb-2">
              {institution?.marks_statement?.society_name || institution?.society_name}
            </h3>
            <h2 className="institution-name fw-bold mb-2" style={{ fontSize: '1.8rem' }}>
              {institution?.marks_statement?.college_name || institution?.college_name}
            </h2>
            <p
              className="address mb-3"
              style={{
                fontSize: '1rem',
                fontWeight: 'bold',
              }}
            >
              {institution?.marks_statement?.full_address || institution?.college_address}
            </p>
            <div className="certificate-title my-4">
              <h3 className="fw-bold">CERTIFICATE</h3>
            </div>
            <p className="certificate-text text-justify mb-4" style={{ fontSize: '1.1rem' }}>
              This is to certify that the candidate mentioned below has passed the Annual
              Examination with the following details:
            </p>
          </CCol>
          <CCol md={6}>
            <div className="detail-row mb-3" style={{ display: 'flex' }}>
              <span className="detail-label" style={{ width: '150px' }}>
                Candidate&apos;s Name:
              </span>
              <span className="detail-value fw-bold">{studentDetails.studentName}</span>
            </div>
            <div className="detail-row mb-3" style={{ display: 'flex' }}>
              <span className="detail-label" style={{ width: '150px' }}>
                Mother&apos;s Name:
              </span>
              <span className="detail-value fw-bold">{studentDetails.motherName}</span>
            </div>
            <div className="detail-row mb-3" style={{ display: 'flex' }}>
              <span className="detail-label" style={{ width: '150px' }}>
                Father&apos;s Name:
              </span>
              <span className="detail-value  fw-bold">{studentDetails.fatherName}</span>
            </div>
          </CCol>
          <CCol md={6}>
            <div className="detail-row mb-3" style={{ display: 'flex' }}>
              <span className="detail-label" style={{ width: '150px' }}>
                SATS Number:
              </span>
              <span className="detail-value fw-bold">{studentDetails.universityRollNumber}</span>
            </div>
            <div className="detail-row mb-3" style={{ display: 'flex' }}>
              <span className="detail-label" style={{ width: '150px' }}>
                Exam Year/Month:
              </span>
              <span className="detail-value  fw-bold">{formData.examPeriod}</span>
            </div>
            <div className="detail-row mb-3" style={{ display: 'flex' }}>
              <span className="detail-label" style={{ width: '150px' }}>
                Roll Number:
              </span>
              <span className="detail-value  fw-bold">{studentDetails.rollNumber}</span>
            </div>
          </CCol>
        </CRow>
      </div>
    )
  }

  const renderPagination = () => {
    if (!marksData || !marksData.totalPages || marksData.totalPages <= 1) return null

    const MAX_VISIBLE_PAGES = 5
    let startPage = Math.max(1, currentPage - Math.floor(MAX_VISIBLE_PAGES / 2))
    let endPage = Math.min(marksData.totalPages, startPage + MAX_VISIBLE_PAGES - 1)

    if (endPage - startPage + 1 < MAX_VISIBLE_PAGES) {
      startPage = Math.max(1, endPage - MAX_VISIBLE_PAGES + 1)
    }

    const pages = Array.from({ length: endPage - startPage + 1 }, (_, i) => startPage + i)

    return (
      <CPagination className="mt-4 justify-content-center" aria-label="Page navigation">
        <CPaginationItem
          aria-label="Previous"
          onClick={() => handlePageChange(currentPage - 1)}
          disabled={currentPage === 1}
        >
          <span aria-hidden="true">&laquo;</span>
        </CPaginationItem>

        {startPage > 1 && (
          <>
            <CPaginationItem onClick={() => handlePageChange(1)}>1</CPaginationItem>
            {startPage > 2 && <CPaginationItem disabled>...</CPaginationItem>}
          </>
        )}

        {pages.map((pageNum) => (
          <CPaginationItem
            key={pageNum}
            active={currentPage === pageNum}
            onClick={() => handlePageChange(pageNum)}
          >
            {pageNum}
          </CPaginationItem>
        ))}

        {endPage < marksData.totalPages && (
          <>
            {endPage < marksData.totalPages - 1 && <CPaginationItem disabled>...</CPaginationItem>}
            <CPaginationItem onClick={() => handlePageChange(marksData.totalPages)}>
              {marksData.totalPages}
            </CPaginationItem>
          </>
        )}

        <CPaginationItem
          aria-label="Next"
          onClick={() => handlePageChange(currentPage + 1)}
          disabled={currentPage === marksData.totalPages}
        >
          <span aria-hidden="true">&raquo;</span>
        </CPaginationItem>
      </CPagination>
    )
  }

  const generatePDF = async () => {
    if (!marksData || !marksData.students.length) {
      toast.error('No data available to generate PDF')
      return
    }
    try {
      toast.info('Generating PDF for all students, please wait...', { autoClose: false })
      const pdf = new jsPDF({
        orientation: 'portrait',
        unit: 'mm',
        format: 'a4',
        compress: true,
        precision: 16,
      })

      const allStudentsResponse = await axios.get('/api/marks/consolidated', {
        params: {
          branch: formData.branch,
          year: formData.year,
          division: formData.division,
          examCategory: formData.examCategory,
          downloadAll: true,
        },
        headers: getAuthHeaders().headers,
      })

      const processedStudents = new Set()

      for (let i = 0; i < allStudentsResponse.data.students.length; i++) {
        const student = allStudentsResponse.data.students[i]

        if (processedStudents.has(student.rollNumber)) {
          continue
        }
        processedStudents.add(student.rollNumber)

        const studentData = allStudentsResponse.data.students[i]
        // const details = await fetchStudentDetails(studentData.rollNumber)
        const studentsWithDetails = allStudentsResponse.data.students.map((student) => ({
          ...student,
          universityRollNumber: student.universityRollNumber || 'Not Available',
          fatherName: student.fatherName || 'Not Available',
          motherName: student.motherName || 'Not Available',
          studentName: student.studentName || 'Not Available',
          rollNumber: student.rollNumber,
          marks: student.marks || {},
        }))
        setMarksData({
          ...allStudentsResponse.data,
          students: [studentsWithDetails],
        })

        await new Promise((resolve) => setTimeout(resolve, 1))

        const studentRecord = document.querySelector('.student-record')
        if (!studentRecord) continue

        if (i > 0) {
          pdf.addPage()
        }

        const canvas = await html2canvas(studentRecord, {
          scale: 4,
          useCORS: true,
          logging: false,
          allowTaint: true,
          backgroundColor: '#ffffff',
          onclone: (clonedDoc) => {
            const element = clonedDoc.querySelector('.student-record')
            if (element) {
              element.style.border = 'none'
              element.querySelectorAll('.institution-header').forEach((header) => {
                header.style.borderBottom = 'none'
                header.style.marginBottom = '0'
                header.style.paddingBottom = '0'
              })

              element.querySelectorAll('table').forEach((table) => {
                table.style.borderCollapse = 'collapse'
                table.style.width = '100%'
                table.querySelectorAll('th, td').forEach((cell) => {
                  cell.style.border = '1px solid #000'
                  cell.style.padding = '8px'
                })
              })

              element.querySelectorAll('hr').forEach((hr) => hr.remove())
            }
          },
        })

        const imgData = canvas.toDataURL('image/jpeg', 1.0)
        const pdfWidth = pdf.internal.pageSize.getWidth()
        const pdfHeight = pdf.internal.pageSize.getHeight()
        const imgWidth = canvas.width
        const imgHeight = canvas.height
        const ratio = Math.min(pdfWidth / imgWidth, pdfHeight / imgHeight)
        const imgX = (pdfWidth - imgWidth * ratio) / 2
        const imgY = (pdfHeight - imgHeight * ratio) / 2

        pdf.addImage(imgData, 'JPEG', imgX, imgY, imgWidth * ratio, imgHeight * ratio, '', 'FAST')
      }
      await fetchMarksData(currentPage)

      pdf.save(`marks_statement_${formData.examPeriod}.pdf`)
      toast.dismiss()
      toast.success('PDF generated successfully!')
    } catch (error) {
      console.error('Error generating PDF:', error)
      toast.dismiss()
      toast.error('Failed to generate PDF')
    }
  }

  const renderGeneratePDFButton = () => {
    if (!marksData || !marksData.students.length) return null

    return (
      <CCol xs={12} className="text-center mt-4">
        <CButton
          onClick={generatePDF}
          color="success"
          size="lg"
          style={{
            minWidth: '200px',
            marginLeft: '10px',
          }}
        >
          Generate PDF
        </CButton>
      </CCol>
    )
  }

  if (loading) {
    return <div>Loading...</div>
  }

  return (
    <div className="p-4">
      <CCard className="border-2">
        <CCardHeader>
          <strong>Generate Marks Statement</strong>
        </CCardHeader>
        <CCardBody>
          {error && <CAlert color="danger">{error}</CAlert>}

          <CContainer className="certificate-container p-4">
            <CForm onSubmit={handleSubmit} className="mt-4">
              <CRow className="g-3">
                <CCol md={6}>
                  <CFormSelect
                    name="examCategory"
                    value={formData.examCategory}
                    onChange={handleInputChange}
                    label="Exam Category"
                    required
                    className="form-select"
                  >
                    <option value="">Select Exam Category</option>
                    {options.examCategories.map((category) => (
                      <option key={category._id} value={category._id}>
                        {category.category}
                      </option>
                    ))}
                  </CFormSelect>
                </CCol>

                <CCol md={6}>
                  <CFormSelect
                    name="branch"
                    value={formData.branch}
                    onChange={handleInputChange}
                    label="Branch"
                    required
                  >
                    <option value="">Select Branch</option>
                    {options.branches.map((branch) => (
                      <option key={branch._id} value={branch._id}>
                        {branch.name}
                      </option>
                    ))}
                  </CFormSelect>
                </CCol>

                <CCol md={6}>
                  <CFormSelect
                    name="year"
                    value={formData.year}
                    onChange={handleInputChange}
                    label="Year"
                    required
                  >
                    <option value="">Select Year</option>
                    {options.years.map((year) => (
                      <option key={year._id} value={year._id}>
                        {year.name}
                      </option>
                    ))}
                  </CFormSelect>
                </CCol>

                <CCol md={6}>
                  <CFormSelect
                    name="division"
                    value={formData.division}
                    onChange={handleInputChange}
                    label="Division"
                    required
                  >
                    <option value="">Select Division</option>
                    {options.divisions.map((division) => (
                      <option key={division._id} value={division._id}>
                        {division.name}
                      </option>
                    ))}
                  </CFormSelect>
                </CCol>

                <CCol md={6}>
                  <CFormInput
                    type="text"
                    name="examPeriod"
                    value={formData.examPeriod}
                    onChange={handleInputChange}
                    label="Exam Year/Month"
                    placeholder="e.g., Apr. 2023-24"
                    required
                  />
                </CCol>

                <CCol xs={12} className="text-center mt-4">
                  <CButton
                    type="submit"
                    color="primary"
                    size="lg"
                    style={{
                      minWidth: '200px',
                      backgroundColor: '#1a237e',
                    }}
                  >
                    Generate Statement
                  </CButton>
                  {renderGeneratePDFButton()}
                </CCol>
              </CRow>
            </CForm>

            {marksData && institution && (
              <div className="marks-statement mt-5">
                <div className="institution-header text-center mb-5"></div>

                {marksData.students.map((student) => (
                  <div key={student.rollNumber} className="student-record mb-5">
                    {renderStudentDetails(student)}
                    {renderStudentMarksTable(student, marksData.subjects)}
                    <div
                      className="d-flex justify-content-end mt-5 me-4 p-3"
                      style={{
                        borderRadius: '0 0 15px 15px',
                      }}
                    >
                      <div className="text-center" style={{ minWidth: '200px' }}>
                        <div className="mt-2 fw-bold">Signature of Principal</div>
                        <div className="fw-bold">(With Seal)</div>
                      </div>
                    </div>
                  </div>
                ))}

                {renderPagination()}
              </div>
            )}
          </CContainer>
        </CCardBody>
      </CCard>{' '}
    </div>
  )
}

export default MarksStatement
