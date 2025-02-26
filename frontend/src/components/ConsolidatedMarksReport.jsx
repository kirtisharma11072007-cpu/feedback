import React, { useState, useEffect } from 'react'
import {
  CCard,
  CCardBody,
  CCardHeader,
  CCol,
  CForm,
  CFormLabel,
  CFormSelect,
  CButton,
  CRow,
  CSpinner,
} from '@coreui/react'
import axios from 'axios'
import { toast } from 'react-toastify'
import ExportButtons from './ExportButtons'
import ErrorBoundary from './ErrorBoundary'

const formatMarks = (marks) => {
  console.log('Formatting Marks:', marks)
  if (typeof marks === 'object') {
    return marks.total !== undefined ? marks.total : '-'
  }
  return marks
}

const ConsolidatedMarksReport = () => {
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)
  const [institution, setInstitution] = useState(null)
  const [options, setOptions] = useState({
    branches: [],
    years: [],
    divisions: [],
    examCategories: [],
  })
  const [formData, setFormData] = useState({
    branch: '',
    year: '',
    division: '',
    examCategory: '',
  })
  const [reportData, setReportData] = useState(null)
  const [userRole, setUserRole] = useState(null)
  const [studentDetails, setStudentDetails] = useState(null)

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

  const calculatePercentage = (totalMarks, maxMarks) => {
    if (!totalMarks || !maxMarks) return '0.00'
    return ((totalMarks / maxMarks) * 100).toFixed(2)
  }

  const prepareExcelData = () => {
    if (!reportData?.students?.length || !reportData?.subjects) {
      console.warn('No data available for Excel export')
      return []
    }

    const subjects = []
    if (reportData.subjects.A) subjects.push(...reportData.subjects.A)
    if (reportData.subjects.B) subjects.push(...reportData.subjects.B)

    const branch = options.branches.find((b) => b._id === formData.branch)?.name || ''
    const year = options.years.find((y) => y._id === formData.year)?.name || ''
    const division = options.divisions.find((d) => d._id === formData.division)?.name || ''
    const examCategory =
      options.examCategories.find((e) => e._id === formData.examCategory)?.category || ''
    const details = `${branch} • ${year} • Division ${division} • ${examCategory}`

    const headers = [
      [
        {
          v: `Details: ${details}`,
          s: { alignment: { horizontal: 'center' }, font: { bold: true } },
          mergeAcross: subjects.length + 4,
        },
      ],
      ['', '', ...subjects.map((s) => s.subject_code)],
      ['', '', ...subjects.map((s) => s.name)],
      [
        'Roll No',
        'Full Name',
        ...subjects.map(() => 'Total'),
        'Total Marks',
        'Percentage',
        'Class Obtained',
      ],
    ]

    const studentRows = reportData.students
      .sort((a, b) => Number(a.rollNumber) - Number(b.rollNumber))
      .map((student) => [
        student.rollNumber,
        student.studentName,
        ...subjects.map((subject) => {
          const marks = student.marks[subject.subject_code]
          console.log('Marks for subject:', subject.subject_code, marks)
          return formatMarks(marks)
        }),
        student.totalMarks,
        calculatePercentage(student.totalMarks, subjects.length * 100),
        student.result,
      ])

    return [...headers, ...studentRows]
  }

  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true)
        setError(null)

        const endpoints = {
          branches: '/api/branches',
          years: '/api/years',
          divisions: '/api/divisions',
          institution: '/api/institution',
          examCategories: '/api/examcategory',
        }

        const headers = getAuthHeaders()
        const requests = Object.entries(endpoints).map(([key, url]) =>
          axios.get(url, headers).catch((error) => {
            console.error(`Error fetching ${key}:`, error)
            throw new Error(
              `Failed to load ${key}: ${error.response?.data?.message || error.message}`,
            )
          }),
        )

        const responses = await Promise.all(requests)

        setOptions({
          branches: responses[0].data,
          years: responses[1].data,
          divisions: responses[2].data,
          examCategories: responses[4].data,
        })
        setInstitution(responses[3].data)
      } catch (error) {
        const errorMessage = error.response?.data?.message || error.message
        console.error('Error loading form options:', error)
        setError(errorMessage)
        toast.error('Error loading form options: ' + errorMessage)
      } finally {
        setLoading(false)
      }
    }

    fetchData()
  }, [])

  useEffect(() => {
    const fetchUserDetails = async () => {
      try {
        const headers = getAuthHeaders()
        const authResponse = await axios.get('/api/auth/me', headers)
        const userRole = authResponse.data.role.toLowerCase()
        setUserRole(userRole)

        if (userRole === 'student') {
          try {
            const studentResponse = await axios.get('/api/attendance/me', headers)
            const studentDetails = studentResponse.data
            setStudentDetails(studentDetails)
            setFormData((prev) => ({
              ...prev,
              branch: studentDetails.branch_id?._id,
              year: studentDetails.year_id?._id,
              division: studentDetails.division_id?._id,
            }))
          } catch (error) {
            console.error('Error fetching student details:', error)
            toast.error('Error loading student details')
          }
        }
      } catch (error) {
        console.error('Error fetching user role:', error)
        // Set a default role if auth fails
        setUserRole('admin')
      }
    }
    fetchUserDetails()
  }, [])

  const handleInputChange = (e) => {
    const { name, value } = e.target
    setFormData((prev) => ({
      ...prev,
      [name]: value.trim(),
    }))
    setError(null) // Clear any previous errors
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    try {
      setLoading(true)
      setError(null)

      const missingFields = Object.entries(formData)
        .filter(([_, value]) => !value)
        .map(([key, _]) => key)

      if (missingFields.length > 0) {
        throw new Error(`Missing required fields: ${missingFields.join(', ')}`)
      }

      const params = {
        ...formData,
        // Add student_id only for student role
        ...(userRole === 'student' &&
          studentDetails?._id && {
            student_id: studentDetails._id,
          }),
      }

      const response = await axios.get('/api/marks/consolidated', {
        params,
        ...getAuthHeaders(),
      })

      if (!response?.data?.students?.length) {
        toast.info('No marks data found for the selected criteria')
      }

      console.log('Report Data:', response.data)
      setReportData(response.data)
    } catch (error) {
      const errorMessage = error.response?.data?.message || error.message
      console.error('Report generation error:', error)
      setError(errorMessage)
      toast.error(errorMessage)
      setReportData(null)
    } finally {
      setLoading(false)
    }
  }

  if (loading) {
    return (
      <div className="d-flex justify-content-center p-4">
        <CSpinner />
      </div>
    )
  }

  return (
    <div className="p-4">
      <CCard>
        <CCardHeader>
          <strong>
            {userRole === 'student' ? 'My Marks Report' : 'Consolidated Marks Report'}
          </strong>
        </CCardHeader>
        <CCardBody>
          {error && (
            <div className="alert alert-danger" role="alert">
              {error}
            </div>
          )}
          <CForm onSubmit={handleSubmit}>
            <CRow className="g-3">
              <CCol md={6}>
                <CFormLabel>Exam Category</CFormLabel>
                <CFormSelect
                  name="examCategory"
                  value={formData.examCategory}
                  onChange={handleInputChange}
                  required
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
                <CFormLabel>Branch</CFormLabel>
                <CFormSelect
                  name="branch"
                  value={formData.branch}
                  onChange={handleInputChange}
                  required
                  disabled={userRole === 'student'}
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
                <CFormLabel>Year</CFormLabel>
                <CFormSelect
                  name="year"
                  value={formData.year}
                  onChange={handleInputChange}
                  required
                  disabled={userRole === 'student'}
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
                <CFormLabel>Division</CFormLabel>
                <CFormSelect
                  name="division"
                  value={formData.division}
                  onChange={handleInputChange}
                  required
                  disabled={userRole === 'student'}
                >
                  <option value="">Select Division</option>
                  {options.divisions.map((division) => (
                    <option key={division._id} value={division._id}>
                      {division.name}
                    </option>
                  ))}
                </CFormSelect>
              </CCol>

              <CCol xs={12}>
                <CButton type="submit" color="primary">
                  {userRole === 'student' ? 'View My Marks' : 'Generate Report'}
                </CButton>
              </CCol>
            </CRow>
          </CForm>
        </CCardBody>
      </CCard>

      {reportData && (
        <CCard className="mt-4">
          <CCardBody>
            <div className="d-flex justify-content-between align-items-center mb-3">
              <ExportButtons
                elementId="marks-table"
                filename="marks-report"
                excelData={prepareExcelData()}
                institution={institution}
                reportTitle="MARKS REPORT"
              />
            </div>

            <div id="marks-table">
              <div className="mb-4 p-3 rounded">
                <div className="text-center">
                  <h5 className="mb-1 fw-bold text-primary">{institution?.college_name}</h5>
                  <p className="small text-muted mb-3">{institution?.college_address}</p>
                  <h3 className="small mb-4">Consolidated Marks Report</h3>
                </div>

                <p className="mb-1">
                  <strong>Details:</strong>{' '}
                  {`${options.branches.find((b) => b._id === formData.branch)?.name || ''} •
                    ${options.years.find((y) => y._id === formData.year)?.name || ''} •
                    Division ${options.divisions.find((d) => d._id === formData.division)?.name || ''} •
                    ${options.examCategories.find((e) => e._id === formData.examCategory)?.category || ''}`}
                </p>
              </div>

              <div className="table-responsive">
                <table className="table table-bordered table-hover">
                  <thead className="table">
                    <tr>
                      <th
                        rowSpan="3"
                        className="align-middle text-center"
                        style={{ width: '80px' }}
                      >
                        Roll No
                      </th>
                      <th
                        rowSpan="3"
                        className="align-middle text-center"
                        style={{ width: '200px' }}
                      >
                        Full Name
                      </th>
                      {reportData.subjects.A?.length > 0 && (
                        <th colSpan={reportData.subjects.A.length} className="text-center  fw-bold">
                          Part A
                        </th>
                      )}
                      {reportData.subjects.B?.length > 0 && (
                        <th colSpan={reportData.subjects.B.length} className="text-center  fw-bold">
                          Part B
                        </th>
                      )}
                      <th
                        rowSpan="3"
                        className="align-middle text-center"
                        style={{ width: '100px' }}
                      >
                        Total Marks
                      </th>
                      <th
                        rowSpan="3"
                        className="align-middle text-center"
                        style={{ width: '100px' }}
                      >
                        Percentage
                      </th>
                      <th
                        rowSpan="3"
                        className="align-middle text-center"
                        style={{ width: '100px' }}
                      >
                        Class Obtained
                      </th>
                    </tr>
                    <tr>
                      {reportData.subjects.A?.map((subject) => (
                        <th key={`code-${subject._id}`} className="text-center fw-bold">
                          {subject.subject_code}
                        </th>
                      ))}
                      {reportData.subjects.B?.map((subject) => (
                        <th key={`code-${subject._id}`} className="text-center fw-bold">
                          {subject.subject_code}
                        </th>
                      ))}
                    </tr>
                    <tr>
                      {/* Subject Names */}
                      {reportData.subjects.A?.map((subject) => (
                        <th key={`name-${subject._id}`} className="text-center small">
                          {subject.name}
                        </th>
                      ))}
                      {reportData.subjects.B?.map((subject) => (
                        <th key={`name-${subject._id}`} className="text-center small">
                          {subject.name}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {reportData.students
                      .sort((a, b) => Number(a.rollNumber) - Number(b.rollNumber))
                      .map((student) => (
                        <tr key={student.rollNumber}>
                          <td className="text-center">{student.rollNumber}</td>
                          <td>{student.studentName}</td>
                          {reportData.subjects.A?.map((subject) => (
                            <td
                              key={`marks-${student.rollNumber}-${subject._id}`}
                              className="text-center fw-bold"
                            >
                              {console.log('Student Marks:', student.marks)}
                              {formatMarks(student.marks[subject.subject_code])}
                            </td>
                          ))}
                          {reportData.subjects.B?.map((subject) => (
                            <td
                              key={`marks-${student.rollNumber}-${subject._id}`}
                              className="text-center fw-bold"
                            >
                              {formatMarks(student.marks[subject.subject_code])}
                            </td>
                          ))}
                          <td className="text-center fw-bold">{student.totalMarks}</td>
                          <td className="text-center fw-bold">
                            {calculatePercentage(
                              student.totalMarks,
                              (reportData.subjects.A.length + reportData.subjects.B.length) * 100,
                            )}
                            %
                          </td>
                          <td
                            className={`text-center fw-bold ${
                              student.result === 'Pass' ? 'text-success' : 'text-danger'
                            }`}
                          >
                            <span
                              className={student.class === 'FAIL' ? 'text-danger' : 'text-success'}
                            >
                              {student.class}
                            </span>
                          </td>
                        </tr>
                      ))}
                  </tbody>
                </table>
              </div>
            </div>
          </CCardBody>
        </CCard>
      )}
    </div>
  )
}

const WrappedConsolidatedMarksReport = () => (
  <ErrorBoundary>
    <ConsolidatedMarksReport />
  </ErrorBoundary>
)

export default WrappedConsolidatedMarksReport
