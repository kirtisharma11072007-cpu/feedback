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
} from '@coreui/react'
import axios from '../utils'
import { toast } from 'react-toastify'
import { useNavigate } from 'react-router-dom'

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

  const fetchStudentDetails = async (rollNumber) => {
    try {
      const headers = getAuthHeaders()
      // Updated to use the correct endpoint and query parameters
      const response = await axios.get('/api/student-registration/search', {
        ...headers,
        params: {
          rollNumber,
          branch_id: formData.branch,
          year_id: formData.year,
          division_id: formData.division,
          limit: 1,
        },
      })

      const student = response.data.students[0]
      if (!student) {
        return null
      }

      return {
        universityRollNumber: student.universityRollNumber,
        fatherName: student.fatherName,
        motherName: student.motherName,
        name: `${student.firstName} ${student.surName}`.trim(),
      }
    } catch (error) {
      console.error('Error fetching student details:', error)
      return null
    }
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    try {
      const headers = getAuthHeaders()
      const response = await axios.get('/api/marks/consolidated', {
        params: {
          branch: formData.branch,
          year: formData.year,
          division: formData.division,
          examCategory: formData.examCategory,
        },
        headers: headers.headers,
      })

      const studentsWithDetails = await Promise.all(
        response.data.students.map(async (student) => {
          const details = await fetchStudentDetails(student.rollNumber)
          return {
            ...student,
            universityRollNumber: details?.universityRollNumber || 'Not Available',
            fatherName: details?.fatherName || 'Not Available',
            motherName: details?.motherName || 'Not Available',
            studentName: details?.name || student.studentName,
          }
        }),
      )

      setMarksData({
        ...response.data,
        students: studentsWithDetails,
      })
    } catch (error) {
      console.error('Error fetching marks:', error)
      toast.error('Failed to fetch marks data')
    }
  }

  const convertToWords = (num) => {
    return new Intl.NumberFormat('en-IN', { style: 'decimal' }).format(num)
  }

  const renderStudentMarksTable = (student, subjects) => {
    return (
      <CTable bordered responsive className="marks-table mt-4">
        <CTableHead>
          <CTableRow className="text-center bg-light">
            <CTableHeaderCell style={{ width: '25%' }} rowSpan={2}>
              Subject Name
            </CTableHeaderCell>
            <CTableHeaderCell style={{ width: '15%' }} rowSpan={2}>
              Max Marks
            </CTableHeaderCell>
            <CTableHeaderCell colSpan={3}>Marks Obtained</CTableHeaderCell>
            <CTableHeaderCell style={{ width: '15%' }} rowSpan={2}>
              Total
            </CTableHeaderCell>
            <CTableHeaderCell style={{ width: '20%' }} rowSpan={2}>
              In Words
            </CTableHeaderCell>
          </CTableRow>
          <CTableRow className="text-center bg-light">
            <CTableHeaderCell style={{ width: '10%' }}>Theory</CTableHeaderCell>
            <CTableHeaderCell style={{ width: '10%' }}>Practical</CTableHeaderCell>
            <CTableHeaderCell style={{ width: '10%' }}>Assignment</CTableHeaderCell>
          </CTableRow>
        </CTableHead>
        <CTableBody>
          {/* Part A Subjects */}
          <CTableRow className="bg-light">
            <CTableHeaderCell colSpan={7} className="fw-bold">
              Part A - Main Subjects
            </CTableHeaderCell>
          </CTableRow>
          {subjects.A.map((subject) => (
            <CTableRow key={subject._id} className="text-center">
              <CTableDataCell className="text-start">{subject.name}</CTableDataCell>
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
              <CTableDataCell className="fw-bold">
                {student.marks[subject.subject_code]?.total || '-'}
              </CTableDataCell>
              <CTableDataCell>
                {convertToWords(student.marks[subject.subject_code]?.total || 0)}
              </CTableDataCell>
            </CTableRow>
          ))}

          {/* Part B Subjects */}
          {subjects.B.length > 0 && (
            <>
              <CTableRow className="bg-light">
                <CTableHeaderCell colSpan={7} className="fw-bold">
                  Part B - Elective Subjects
                </CTableHeaderCell>
              </CTableRow>
              {subjects.B.map((subject) => (
                <CTableRow key={subject._id} className="text-center">
                  <CTableDataCell className="text-start">{subject.name}</CTableDataCell>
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
                  <CTableDataCell className="fw-bold">
                    {student.marks[subject.subject_code]?.total || '-'}
                  </CTableDataCell>
                  <CTableDataCell>
                    {convertToWords(student.marks[subject.subject_code]?.total || 0)}
                  </CTableDataCell>
                </CTableRow>
              ))}
            </>
          )}

          {/* Summary Row */}
          <CTableRow className="bg-light text-center fw-bold">
            <CTableDataCell colSpan={5}>Grand Total</CTableDataCell>
            <CTableDataCell>{student.totalMarks}</CTableDataCell>
            <CTableDataCell>{convertToWords(student.totalMarks)}</CTableDataCell>
          </CTableRow>
        </CTableBody>
      </CTable>
    )
  }

  const renderStudentDetails = (student) => (
    <div className="student-details p-4 mb-4 border rounded bg-white">
      <CRow className="mb-4">
        <CCol md={12} className="text-center mb-4">
          <h4 className="text-decoration-underline">Student Details</h4>
        </CCol>
        <CCol md={6}>
          <div className="mb-3">
            <strong>Name:</strong> {student.studentName}
          </div>
          <div className="mb-3">
            <strong>Roll Number:</strong> {student.rollNumber}
          </div>
          <div className="mb-3">
            <strong>Father&apos;s Name:</strong> {student.fatherName}
          </div>
        </CCol>
        <CCol md={6}>
          <div className="mb-3">
            <strong>SATS/University Number:</strong> {student.universityRollNumber}
          </div>
          <div className="mb-3">
            <strong>Mother&apos;s Name:</strong> {student.motherName}
          </div>
          <div className="mb-3">
            <strong>Exam Period:</strong> {formData.examPeriod}
          </div>
        </CCol>
      </CRow>
    </div>
  )

  const renderResultSummary = (student) => (
    <div className="result-summary p-4 border rounded bg-light mb-4">
      <CRow>
        <CCol md={12} className="text-center mb-4">
          <h4 className="text-decoration-underline">Result Summary</h4>
        </CCol>
        <CCol md={6}>
          <div className="mb-3">
            <strong>Total Marks Obtained:</strong> {student.totalMarks}/600
          </div>
          <div className="mb-3">
            <strong>Percentage:</strong> {((student.totalMarks / 600) * 100).toFixed(2)}%
          </div>
        </CCol>
        <CCol md={6}>
          <div className="mb-3">
            <strong>Result:</strong>{' '}
            <span className={`badge bg-${student.result === 'Pass' ? 'success' : 'danger'}`}>
              {student.result}
            </span>
          </div>
          <div className="mb-3">
            <strong>Division:</strong>{' '}
            {student.totalMarks >= 480
              ? 'First'
              : student.totalMarks >= 360
                ? 'Second'
                : student.totalMarks >= 300
                  ? 'Third'
                  : 'Fail'}
          </div>
        </CCol>
      </CRow>
    </div>
  )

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
                </CCol>
              </CRow>
            </CForm>

            {marksData && institution && (
              <div className="marks-statement mt-5">
                <div className="institution-header text-center mb-5">
                  <CImage
                    src={institution.logo_path}
                    className="mx-auto d-block mb-3"
                    style={{ width: '120px', height: '120px', objectFit: 'contain' }}
                  />
                  <h3 className="text-uppercase mb-1" style={{ fontSize: '1.2rem' }}>
                    {institution.society_name}
                  </h3>
                  <h2 className="fw-bold mb-1" style={{ fontSize: '1.5rem' }}>
                    {institution.college_name}
                  </h2>
                  <p className="mb-4">{institution.college_address}</p>

                  <div className="certificate-title border border-dark p-2 d-inline-block mb-3">
                    <h4 className="m-0">CERTIFICATE</h4>
                  </div>

                  <p className="certificate-text">
                    This is to certify that the candidate mentioned below has passed the 1st Year
                    Annual Examination with the following details:
                  </p>
                </div>

                {marksData.students.map((student) => (
                  <div key={student.rollNumber} className="student-record mb-5">
                    {renderStudentDetails(student)}
                    {renderStudentMarksTable(student, marksData.subjects)}
                    {renderResultSummary(student)}

                    <div className="signature-section mt-5 d-flex justify-content-between">
                      <div className="text-center">
                        <div className="signature-line">____________________</div>
                        <div className="mt-2">Prepared By</div>
                      </div>
                      <div className="text-center">
                        <div className="signature-line">____________________</div>
                        <div className="mt-2">Checked By</div>
                      </div>
                      <div className="text-center">
                        <div className="signature-line">____________________</div>
                        <div className="mt-2">Principal</div>
                        <div>(With Seal)</div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CContainer>
        </CCardBody>
      </CCard>
    </div>
  )
}

export default MarksStatement
