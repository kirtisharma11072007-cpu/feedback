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
  const [pageSize] = useState(1)

  const getAuthHeaders = () => {
    const token = localStorage.getItem('token')
    if (!token) {
      throw new Error('Authentication token not found')
    }
    return {
      headers: {
        Authorization: `Bearer ${token}`,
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
    setCurrentPage(1)
    try {
      await fetchMarksData(1)
    } catch (error) {
      console.error('Error fetching marks:', error)
      toast.error('Failed to fetch marks data')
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
    if (marks.theory === 'AB' && marks.practical === 'AB' && marks.assignment === 'AB') return 'AB'

    const theory =
      marks.theory === 'AB' ? 0 : isNaN(parseInt(marks.theory)) ? 0 : parseInt(marks.theory)
    const practical =
      marks.practical === 'AB'
        ? 0
        : isNaN(parseInt(marks.practical))
          ? 0
          : parseInt(marks.practical)
    const assignment =
      marks.assignment === 'AB'
        ? 0
        : isNaN(parseInt(marks.assignment))
          ? 0
          : parseInt(marks.assignment)

    return (theory + practical + assignment).toString()
  }

  const renderStudentMarksTable = (student, subjects) => {
    if (!student || !subjects) {
      return null
    }
    console.log('Rendering marks table for student:', student, subjects)
    console.log('Student:', student)
    const totalMaxMarks = (subjects.A.length + subjects.B.length) * 100
    const studentTotalMarks = student.totalMarks || 0

    console.log('Total Max Marks:', totalMaxMarks, 'Student Total Marks:', studentTotalMarks)
    const percentage =
      totalMaxMarks > 0 ? ((studentTotalMarks / totalMaxMarks) * 100).toFixed(2) : '0.00'

    const isPassingPercentage = parseFloat(percentage) >= 35
    const classObtained = student.class || 'FAIL'

    return (
      <>
        <CTable bordered responsive className="marks-table mt-4">
          <CTableHead>
            <CTableRow className="text-center">
              <CTableHeaderCell>Subject Code</CTableHeaderCell>
              <CTableHeaderCell>Subject Name</CTableHeaderCell>
              <CTableHeaderCell>Theory</CTableHeaderCell>
              <CTableHeaderCell>Practical</CTableHeaderCell>
              <CTableHeaderCell>Assignment</CTableHeaderCell>
              <CTableHeaderCell>Total</CTableHeaderCell>
              <CTableHeaderCell>In Words</CTableHeaderCell>
            </CTableRow>
          </CTableHead>

          <CTableBody>
            <CTableRow className="">
              <CTableHeaderCell colSpan={7} className="fw-bold">
                Part A - Language
              </CTableHeaderCell>
            </CTableRow>
            {subjects.A.map((subject) => {
              const subjectMarks = student.marks?.[subject.subject_code] || {}
              console.log('Subject Marks:', subjectMarks)
              const total = calculateTotalForSubject(subjectMarks)

              return (
                <CTableRow key={subject._id} className="text-center">
                  <CTableDataCell className="text-start fw-bold">
                    {subject.subject_code}
                  </CTableDataCell>
                  <CTableDataCell className="text-start">{subject.name}</CTableDataCell>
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
              <CTableHeaderCell colSpan={7} className="fw-bold">
                Part B - Optionals
              </CTableHeaderCell>
            </CTableRow>
            {subjects.B.map((subject) => {
              const subjectMarks = student.marks?.[subject.subject_code] || {}
              console.log('Subject Marks:', subjectMarks)
              const total = calculateTotalForSubject(subjectMarks)
              return (
                <CTableRow key={subject._id} className="text-center">
                  <CTableDataCell className="text-start fw-bold">
                    {subject.subject_code}
                  </CTableDataCell>
                  <CTableDataCell className="text-start">{subject.name}</CTableDataCell>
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
              <CTableDataCell colSpan={1} className="text-start fw-bold">
                Enrollment No. {student.universityRollNumber}
              </CTableDataCell>
              <CTableDataCell colSpan={1} className="text-start fw-bold">
                Total Marks
              </CTableDataCell>
              <CTableDataCell colSpan={1} className="text-start fw-bold">
                {totalMaxMarks}
              </CTableDataCell>
              <CTableDataCell colSpan={2} className="text-start"></CTableDataCell>
              <CTableDataCell colSpan={1} className="text-start fw-bold">
                {studentTotalMarks}
              </CTableDataCell>
              <CTableDataCell colSpan={1} className="text-start fw-bold">
                Percentage: {percentage}%
              </CTableDataCell>
            </CTableRow>

            <CTableRow className="">
              <CTableDataCell colSpan={5} className="text-start fw-bold">
                Total Marks in Words: {convertToWords(studentTotalMarks)}
              </CTableDataCell>
              <CTableDataCell colSpan={1} className="text-start fw-bold">
                Class Obtained:
              </CTableDataCell>
              <CTableDataCell
                colSpan={1}
                className={`text-start fw-bold ${
                  classObtained === 'FAIL' ? 'text-danger' : 'text-success'
                }`}
              >
                {classObtained}
              </CTableDataCell>
            </CTableRow>

            <CTableRow className="">
              <CTableDataCell colSpan={2} className="text-start fw-bold">
                College Code No: {institution?.college_code || 'N/A'}
              </CTableDataCell>
              <CTableDataCell colSpan={5} className="text-start fw-bold">
                College Address: {institution?.college_address || 'N/A'}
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
              <span className="detail-value fw-bold">{student.studentName}</span>
            </div>
            <div className="detail-row mb-3" style={{ display: 'flex' }}>
              <span className="detail-label" style={{ width: '150px' }}>
                Mother&lsquo;s Name:
              </span>
              <span className="detail-value fw-bold">{student.motherName}</span>
            </div>
            <div className="detail-row mb-3" style={{ display: 'flex' }}>
              <span className="detail-label" style={{ width: '150px' }}>
                Father&apos;s Name:
              </span>
              <span className="detail-value fw-bold">{student.fatherName}</span>
            </div>
          </CCol>
          <CCol md={6}>
            <div className="detail-row mb-3" style={{ display: 'flex' }}>
              <span className="detail-label" style={{ width: '150px' }}>
                SATS Number:
              </span>
              <span className="detail-value fw-bold">{student.universityRollNumber}</span>
            </div>
            <div className="detail-row mb-3" style={{ display: 'flex' }}>
              <span className="detail-label" style={{ width: '150px' }}>
                Exam Year/Month:
              </span>
              <span className="detail-value fw-bold">{formData.examPeriod}</span>
            </div>
            <div className="detail-row mb-3" style={{ display: 'flex' }}>
              <span className="detail-label" style={{ width: '150px' }}>
                Roll Number:
              </span>
              <span className="detail-value fw-bold">{student.rollNumber}</span>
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

      // Create a hidden container with specific width for PDF generation
      const hiddenContainer = document.createElement('div')
      hiddenContainer.style.position = 'absolute'
      hiddenContainer.style.left = '-9999px'
      hiddenContainer.style.top = '-9999px'
      hiddenContainer.style.width = '794px' // A4 width in pixels at 96 DPI
      document.body.appendChild(hiddenContainer)

      const processedStudents = new Set()

      // Process students one by one
      for (let i = 0; i < allStudentsResponse.data.students.length; i++) {
        const student = allStudentsResponse.data.students[i]

        if (processedStudents.has(student.rollNumber)) {
          continue
        }
        processedStudents.add(student.rollNumber)

        // Create a student record with fixed width and proper styling
        const studentRecord = document.createElement('div')
        studentRecord.className = 'student-record-pdf'
        studentRecord.style.width = '794px' // A4 width in pixels
        studentRecord.style.padding = '20px'
        studentRecord.style.backgroundColor = '#ffffff'
        studentRecord.style.color = '#000000'
        studentRecord.style.fontFamily = 'Arial, sans-serif'

        // Format student data with enhanced styling
        const studentWithDetails = {
          ...student,
          universityRollNumber: student.universityRollNumber || 'Not Available',
          fatherName: student.fatherName || 'Not Available',
          motherName: student.motherName || 'Not Available',
          studentName: student.studentName || 'Not Available',
          rollNumber: student.rollNumber,
          marks: student.marks || {},
        }

        // Enhanced header styling
        studentRecord.innerHTML = `
          <div class="student-details" style="margin-bottom: 20px;">
            <div style="text-align: center; margin-bottom: 20px;">
              <img
                src="${institution?.logo_path || '/assets/custom/logo.jpg'}"
                style="width: 100px; height: 100px; object-fit: contain; margin: 0 auto;"
              />
              <h3 style="margin: 10px 0; font-size: 18px; font-weight: bold;">
                ${institution?.marks_statement?.society_name || institution?.society_name || ''}
              </h3>
              <h2 style="margin: 10px 0; font-size: 22px; font-weight: bold;">
                ${institution?.marks_statement?.college_name || institution?.college_name || ''}
              </h2>
              <p style="margin: 10px 0; font-size: 14px; font-weight: bold;">
                ${institution?.marks_statement?.full_address || institution?.college_address || ''}
              </p>
              <div style="margin: 20px 0;">
                <h3 style="font-weight: bold; font-size: 20px;">CERTIFICATE</h3>
              </div>
              <p style="margin: 15px 0; font-size: 14px; text-align: justify;">
                This is to certify that the candidate mentioned below has passed the Annual
                Examination with the following details:
              </p>
            </div>

            <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 20px; margin-bottom: 20px;">
              <div>
                <div style="margin-bottom: 10px;">
                  <span style="font-weight: bold; width: 150px; display: inline-block;">Candidate's Name:</span>
                  <span>${studentWithDetails.studentName}</span>
                </div>
                <div style="margin-bottom: 10px;">
                  <span style="font-weight: bold; width: 150px; display: inline-block;">Mother's Name:</span>
                  <span>${studentWithDetails.motherName}</span>
                </div>
                <div style="margin-bottom: 10px;">
                  <span style="font-weight: bold; width: 150px; display: inline-block;">Father's Name:</span>
                  <span>${studentWithDetails.fatherName}</span>
                </div>
              </div>
              <div>
                <div style="margin-bottom: 10px;">
                  <span style="font-weight: bold; width: 150px; display: inline-block;">SATS Number:</span>
                  <span>${studentWithDetails.universityRollNumber}</span>
                </div>
                <div style="margin-bottom: 10px;">
                  <span style="font-weight: bold; width: 150px; display: inline-block;">Exam Period:</span>
                  <span>${formData.examPeriod}</span>
                </div>
                <div style="margin-bottom: 10px;">
                  <span style="font-weight: bold; width: 150px; display: inline-block;">Roll Number:</span>
                  <span>${studentWithDetails.rollNumber}</span>
                </div>
              </div>
            </div>
          </div>
        `

        // Create table with enhanced styling
        const tableContainer = document.createElement('div')
        tableContainer.style.marginTop = '20px'
        const tableHtml = renderMarksTableHTML(
          studentWithDetails,
          allStudentsResponse.data.subjects,
          true, // Pass true to indicate PDF mode
        )
        tableContainer.innerHTML = tableHtml

        // Enhanced signature section
        const signatureSection = document.createElement('div')
        signatureSection.style.textAlign = 'right'
        signatureSection.style.marginTop = '40px'
        signatureSection.style.marginRight = '20px'
        signatureSection.style.paddingTop = '20px'
        signatureSection.innerHTML = `
          <div style="text-align: center; min-width: 200px; display: inline-block;">
            <div style="margin-top: 10px; font-weight: bold;">Signature of Principal</div>
            <div style="font-weight: bold;">(With Seal)</div>
          </div>
        `

        // Append all parts
        studentRecord.appendChild(tableContainer)
        studentRecord.appendChild(signatureSection)

        // Add to hidden container
        hiddenContainer.innerHTML = ''
        hiddenContainer.appendChild(studentRecord)

        // Wait for rendering
        await new Promise((resolve) => setTimeout(resolve, 200))

        // Generate PDF page
        if (i > 0) {
          pdf.addPage()
        }

        // Capture with high quality settings
        const canvas = await html2canvas(studentRecord, {
          scale: 2,
          useCORS: true,
          backgroundColor: '#ffffff',
          logging: false,
          allowTaint: true,
          letterRendering: true,
          imageTimeout: 0,
        })

        // Calculate dimensions to fit A4 page
        const imgData = canvas.toDataURL('image/jpeg', 1.0)
        const pdfWidth = pdf.internal.pageSize.getWidth()
        const pdfHeight = pdf.internal.pageSize.getHeight()
        const imgWidth = canvas.width
        const imgHeight = canvas.height
        const ratio = Math.min(pdfWidth / imgWidth, pdfHeight / imgHeight)
        const imgX = (pdfWidth - imgWidth * ratio) / 2
        const imgY = 10 // Fixed top margin

        pdf.addImage(imgData, 'JPEG', imgX, imgY, imgWidth * ratio, imgHeight * ratio, '', 'FAST')
      }

      // Cleanup
      document.body.removeChild(hiddenContainer)

      pdf.save(`marks_statement_${formData.examPeriod}.pdf`)
      toast.dismiss()
      toast.success('PDF generated successfully!')
    } catch (error) {
      console.error('Error generating PDF:', error)
      toast.dismiss()
      toast.error('Failed to generate PDF')
    }
  }

  const renderMarksTableHTML = (student, subjects, isPDF = false) => {
    if (!student || !subjects) {
      return ''
    }

    const totalMaxMarks = (subjects.A.length + subjects.B.length) * 100
    const studentTotalMarks = student.totalMarks || 0
    const percentage =
      totalMaxMarks > 0 ? ((studentTotalMarks / totalMaxMarks) * 100).toFixed(2) : '0.00'
    const classObtained = student.class || 'FAIL'

    // Enhanced table styling for PDF
    const tableStyle = isPDF
      ? `
        width: 100%;
        border-collapse: collapse;
        margin-top: 20px;
        font-size: 12px;
        `
      : ''

    const cellStyle = isPDF
      ? `
        border: 1px solid #000;
        padding: 6px;
        text-align: left;
        font-size: 12px;
        `
      : ''

    const headerCellStyle = isPDF
      ? `
        ${cellStyle}
        background-color: #f5f5f5;
        font-weight: bold;
        `
      : ''

    // Build HTML table with enhanced styling
    let tableHtml = `
      <table style="${tableStyle}">
        <thead>
          <tr>
            <th style="${headerCellStyle}">Subject Code</th>
            <th style="${headerCellStyle}">Subject Name</th>
            <th style="${headerCellStyle}">Theory</th>
            <th style="${headerCellStyle}">Practical</th>
            <th style="${headerCellStyle}">Assignment</th>
            <th style="${headerCellStyle}">Total</th>
            <th style="${headerCellStyle}">In Words</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td colspan="7" style="${headerCellStyle}">Part A - Language</td>
          </tr>
    `

    // Add Part A subjects
    subjects.A.forEach((subject) => {
      const subjectMarks = student.marks?.[subject.subject_code] || {}
      const total = calculateTotalForSubject(subjectMarks)

      tableHtml += `
        <tr>
          <td style="${cellStyle}">${subject.subject_code}</td>
          <td style="${cellStyle}">${subject.name}</td>
          <td style="${cellStyle}">${subjectMarks.theory === 'AB' ? 'AB' : subjectMarks.theory || '-'}</td>
          <td style="${cellStyle}">${subjectMarks.practical === 'AB' ? 'AB' : subjectMarks.practical || '-'}</td>
          <td style="${cellStyle}">${subjectMarks.assignment === 'AB' ? 'AB' : subjectMarks.assignment || '-'}</td>
          <td style="${cellStyle}">${total}</td>
          <td style="${cellStyle}">${convertToWords(total === 'AB' ? 0 : total)}</td>
        </tr>
      `
    })

    // Add Part B header
    tableHtml += `
      <tr>
        <td colspan="7" style="${headerCellStyle}">Part B - Optionals</td>
      </tr>
    `

    // Add Part B subjects
    subjects.B.forEach((subject) => {
      const subjectMarks = student.marks?.[subject.subject_code] || {}
      const total = calculateTotalForSubject(subjectMarks)

      tableHtml += `
        <tr>
          <td style="${cellStyle}">${subject.subject_code}</td>
          <td style="${cellStyle}">${subject.name}</td>
          <td style="${cellStyle}">${subjectMarks.theory === 'AB' ? 'AB' : subjectMarks.theory || '-'}</td>
          <td style="${cellStyle}">${subjectMarks.practical === 'AB' ? 'AB' : subjectMarks.practical || '-'}</td>
          <td style="${cellStyle}">${subjectMarks.assignment === 'AB' ? 'AB' : subjectMarks.assignment || '-'}</td>
          <td style="${cellStyle}">${total}</td>
          <td style="${cellStyle}">${convertToWords(total === 'AB' ? 0 : total)}</td>
        </tr>
      `
    })

    // Add summary rows
    tableHtml += `
      <tr>
        <td colspan="2" style="${cellStyle}">Enrollment No. ${student.universityRollNumber}</td>
        <td style="${cellStyle}">Total Marks:</td>
        <td style="${cellStyle}">${totalMaxMarks}</td>
        <td style="${cellStyle}">Obtained:</td>
        <td style="${cellStyle}">${studentTotalMarks}</td>
        <td style="${cellStyle}">Percentage: ${percentage}%</td>
      </tr>
      <tr>
        <td colspan="5" style="${cellStyle}">Total Marks in Words: ${convertToWords(studentTotalMarks)}</td>
        <td style="${cellStyle}">Class:</td>
        <td style="${cellStyle} color: ${classObtained === 'FAIL' ? '#ff0000' : '#008000'};">
          ${classObtained}
        </td>
      </tr>
      <tr>
        <td colspan="3" style="${cellStyle}">College Code No: ${institution?.college_code || 'N/A'}</td>
        <td colspan="4" style="${cellStyle}">College Address: ${institution?.college_address || 'N/A'}</td>
      </tr>
    </tbody>
    </table>

    <div style="margin-top: 20px; display: flex; justify-content: space-between;">
      <div>
        <span style="font-weight: bold;">Student Type: </span>
        <span>${student.studentType || 'FRESHER'}</span>
      </div>
      <div>
        <span style="font-weight: bold;">Medium: </span>
        <span>${student.medium || 'ENGLISH'}</span>
      </div>
    </div>
    `

    return tableHtml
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

                {marksData.students.map((student, index) => (
                  <div key={student.rollNumber || index} className="student-record mb-5">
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
