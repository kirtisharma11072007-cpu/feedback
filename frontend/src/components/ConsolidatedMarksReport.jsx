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

const formatMarks = (marks, criteria = null) => {
  if (!marks || typeof marks !== 'object') {
    return { theory: '-', practical: '-', assignment: '-', total: '-' }
  }

  const result = {
    theory: marks.theory !== undefined ? marks.theory : '-',
    practical: marks.practical !== undefined ? marks.practical : '-',
    assignment: marks.assignment !== undefined ? marks.assignment : '-',
    total: marks.total !== undefined ? marks.total : '-',
  }

  if (criteria) {
    result.theoryFailed = marks.theory !== '-' && Number(marks.theory) < criteria.minTheory
    result.practicalFailed =
      marks.practical !== '-' && Number(marks.practical) < criteria.minPractical
    result.assignmentFailed =
      marks.assignment !== '-' && Number(marks.assignment) < criteria.minAssignment
    result.totalFailed = marks.total !== '-' && Number(marks.total) < criteria.minSubjectPass
  }

  return result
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

  const isPassingPercentage = (percentage) => {
    return parseFloat(percentage) >= 35
  }

  const prepareExcelData = () => {
    if (!reportData?.students?.length || !reportData?.subjects) {
      console.warn('No data available for Excel export')
      return []
    }

    const branch = options.branches.find((b) => b._id === formData.branch)?.name || ''
    const year = options.years.find((y) => y._id === formData.year)?.name || ''
    const division = options.divisions.find((d) => d._id === formData.division)?.name || ''
    const examCategory =
      options.examCategories.find((e) => e._id === formData.examCategory)?.category || ''
    const details = `${branch} • ${year} • Division ${division} • ${examCategory}`

    const baseColumns = 7
    const partAColumns = (reportData.subjects.A?.length || 0) * 4
    const partBColumns = (reportData.subjects.B?.length || 0) * 4
    const totalColumns = baseColumns + partAColumns + partBColumns + 4

    const headerRows = [
      [
        {
          v: `Details: ${details}`,
          s: { alignment: { horizontal: 'center' }, font: { bold: true } },
          mergeAcross: totalColumns - 1,
        },
      ],
      Array(totalColumns).fill(''),
      [
        {
          v: 'Roll No',
          s: { font: { bold: true } },
          mergeDown: 1,
        },
        {
          v: 'University Roll No',
          s: { font: { bold: true } },
          mergeDown: 1,
        },
        {
          v: 'University Additional Number',
          s: { font: { bold: true } },
          mergeDown: 1,
        },
        {
          v: 'Full Name',
          s: { font: { bold: true } },
          mergeDown: 1,
        },
        {
          v: "Father's Name",
          s: { font: { bold: true } },
          mergeDown: 1,
        },
        {
          v: "Mother's Name",
          s: { font: { bold: true } },
          mergeDown: 1,
        },
        {
          v: 'Student Mobile Number',
          s: { font: { bold: true } },
          mergeDown: 1,
        },
        ...(reportData.subjects.A?.flatMap((subject) => [
          { v: `${subject.name}-${subject.subject_code} (T)`, s: { font: { bold: true } } },
          { v: `${subject.name}-${subject.subject_code} (P)`, s: { font: { bold: true } } },
          { v: `${subject.name}-${subject.subject_code} (A)`, s: { font: { bold: true } } },
          { v: `${subject.name}-${subject.subject_code} (Tot)`, s: { font: { bold: true } } },
        ]) || []),
        ...(reportData.subjects.A?.length
          ? [{ v: 'Part A Total', s: { font: { bold: true } } }]
          : []),
        ...(reportData.subjects.B?.flatMap((subject) => [
          { v: `${subject.name}-${subject.subject_code} (T)`, s: { font: { bold: true } } },
          { v: `${subject.name}-${subject.subject_code} (P)`, s: { font: { bold: true } } },
          { v: `${subject.name}-${subject.subject_code} (A)`, s: { font: { bold: true } } },
          { v: `${subject.name}-${subject.subject_code} (Tot)`, s: { font: { bold: true } } },
        ]) || []),
        ...(reportData.subjects.B?.length
          ? [{ v: 'Part B Total', s: { font: { bold: true } } }]
          : []),
        { v: 'Grand Total', s: { font: { bold: true } } },
        { v: 'Percentage', s: { font: { bold: true } } },
        { v: 'Result', s: { font: { bold: true } } },
      ],
    ]

    const studentRows = reportData.students
      .sort((a, b) => Number(a.rollNumber) - Number(b.rollNumber))
      .map((student) => {
        const partA = reportData.subjects.A?.length || 0
        const partB = reportData.subjects.B?.length || 0
        const totalSubjects = partA + partB
        const studentPercent = calculatePercentage(student.totalMarks, totalSubjects * 100)
        const displayClass = student.result === 'FAIL' ? 'FAIL' : student.class
        console.log('Student data received:', reportData.students)
        return [
          student.rollNumber || '-',
          student.universityRollNumber || '-',
          student.universityAdditionalNumber || '-',
          student.studentName,
          student.fatherName || '-',
          student.motherName || '-',
          student.mobileNumber || '-',
          ...(reportData.subjects.A?.flatMap((subject) => {
            const subjectCriteria = reportData.examCriteria[subject.subject_code]
            const marksObj = formatMarks(student.marks[subject.subject_code], subjectCriteria)
            return [
              marksObj.theoryFailed
                ? { v: marksObj.theory, s: { font: { color: { rgb: 'FF0000' }, bold: true } } }
                : marksObj.theory,
              marksObj.practicalFailed
                ? { v: marksObj.practical, s: { font: { color: { rgb: 'FF0000' }, bold: true } } }
                : marksObj.practical,
              marksObj.assignmentFailed
                ? { v: marksObj.assignment, s: { font: { color: { rgb: 'FF0000' }, bold: true } } }
                : marksObj.assignment,
              marksObj.totalFailed
                ? { v: marksObj.total, s: { font: { color: { rgb: 'FF0000' }, bold: true } } }
                : marksObj.total,
            ]
          }) || []),
          ...(reportData.subjects.A?.length ? [student.partATotal || 0] : []),
          ...(reportData.subjects.B?.flatMap((subject) => {
            const subjectCriteria = reportData.examCriteria[subject.subject_code]
            const marksObj = formatMarks(student.marks[subject.subject_code], subjectCriteria)
            return [
              marksObj.theoryFailed
                ? { v: marksObj.theory, s: { font: { color: { rgb: 'FF0000' }, bold: true } } }
                : marksObj.theory,
              marksObj.practicalFailed
                ? { v: marksObj.practical, s: { font: { color: { rgb: 'FF0000' }, bold: true } } }
                : marksObj.practical,
              marksObj.assignmentFailed
                ? { v: marksObj.assignment, s: { font: { color: { rgb: 'FF0000' }, bold: true } } }
                : marksObj.assignment,
              marksObj.totalFailed
                ? { v: marksObj.total, s: { font: { color: { rgb: 'FF0000' }, bold: true } } }
                : marksObj.total,
            ]
          }) || []),
          ...(reportData.subjects.B?.length ? [student.partBTotal || 0] : []),
          student.totalMarks,
          studentPercent,
          {
            v: displayClass,
            s: {
              font: { color: { rgb: displayClass === 'FAIL' ? 'FF0000' : '006100' }, bold: true },
            },
          },
        ]
      })

    return [...headerRows, ...studentRows]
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
    setError(null)
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    try {
      setLoading(true)
      setError(null)

      const selectedCategory = options.examCategories.find(
        (cat) => cat._id === formData.examCategory,
      )
      const isSupplementary = selectedCategory?.category.toLowerCase().includes('supplementary')

      const requiredFields = ['branch', 'year', 'examCategory']
      if (!isSupplementary) {
        requiredFields.push('division')
      }

      const missingFields = requiredFields.filter((field) => !formData[field])
      if (missingFields.length > 0) {
        throw new Error(`Missing required fields: ${missingFields.join(', ')}`)
      }

      const params = {
        ...formData,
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

      const examCriteria = {}

      const allSubjects = []
      if (response.data.subjects.A) allSubjects.push(...response.data.subjects.A)
      if (response.data.subjects.B) allSubjects.push(...response.data.subjects.B)

      try {
        console.log('Fetching criteria for exam category:', formData.examCategory)
        const criteriaResponse = await axios.get(
          `/api/exam-minmax/examcategory/${formData.examCategory}`,
          getAuthHeaders(),
        )

        const criteriaData = criteriaResponse.data || []
        console.log('Criteria data received:', criteriaData)

        if (criteriaData.length === 0) {
          console.warn('No exam criteria found for this exam category')
          toast.warning(
            'No criteria found for this exam category. Failing marks will not be highlighted.',
          )
        } else {
          criteriaData.forEach((criterion) => {
            if (criterion.subject && criterion.subject.subject_code) {
              examCriteria[criterion.subject.subject_code] = {
                minTheory: criterion.minTheory,
                maxTheory: criterion.maxTheory,
                minPractical: criterion.minPractical,
                maxPractical: criterion.maxPractical,
                minAssignment: criterion.minAssignment,
                maxAssignment: criterion.maxAssignment,
                minSubjectPass: criterion.minSubjectPass,
                maxSubject: criterion.maxSubject,
              }
            }
          })
          console.log('Subject criteria mapping created:', examCriteria)
        }
      } catch (error) {
        console.error('Failed to fetch criteria:', error)
        toast.warning('Unable to load exam criteria. Failing marks will not be highlighted.')
      }

      const studentsWithPartTotals = response.data.students.map((student) => {
        let partATotal = 0
        let partBTotal = 0

        if (response.data.subjects.A) {
          response.data.subjects.A.forEach((subject) => {
            const mark = student.marks[subject.subject_code]
            if (mark && mark.total && mark.total !== '-') {
              partATotal += parseFloat(mark.total) || 0
            }
          })
        }

        if (response.data.subjects.B) {
          response.data.subjects.B.forEach((subject) => {
            const mark = student.marks[subject.subject_code]
            if (mark && mark.total && mark.total !== '-') {
              partBTotal += parseFloat(mark.total) || 0
            }
          })
        }

        return {
          ...student,
          partATotal,
          partBTotal,
        }
      })

      const enhancedData = {
        ...response.data,
        students: studentsWithPartTotals,
        examCriteria,
      }

      console.log('Enhanced Report Data:', enhancedData)
      setReportData(enhancedData)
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
                  disabled={
                    userRole === 'student' ||
                    (formData.examCategory &&
                      options.examCategories
                        .find((cat) => cat._id === formData.examCategory)
                        ?.category.toLowerCase()
                        .includes('supplementary'))
                  }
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
                        style={{ width: '150px' }}
                      >
                        University Roll No
                      </th>
                      <th
                        rowSpan="3"
                        className="align-middle text-center"
                        style={{ width: '200px' }}
                      >
                        University Additional Number
                      </th>

                      <th
                        rowSpan="3"
                        className="align-middle text-center"
                        style={{ width: '200px' }}
                      >
                        Full Name
                      </th>
                      <th
                        rowSpan="3"
                        className="align-middle text-center"
                        style={{ width: '200px' }}
                      >
                        Father&apos;s Name
                      </th>
                      <th
                        rowSpan="3"
                        className="align-middle text-center"
                        style={{ width: '200px' }}
                      >
                        Mother&apos;s Name
                      </th>
                      <th
                        rowSpan="3"
                        className="align-middle text-center"
                        style={{ width: '200px' }}
                      >
                        Student Mobile Number
                      </th>
                      {reportData.subjects.A?.length > 0 && (
                        <>
                          <th
                            colSpan={reportData.subjects.A.length * 4}
                            className="text-center fw-bold bg-light"
                          >
                            Part A
                          </th>
                          <th
                            rowSpan="3"
                            className="align-middle text-center bg-light"
                            style={{ width: '80px' }}
                          >
                            Part A Total
                          </th>
                        </>
                      )}
                      {reportData.subjects.B?.length > 0 && (
                        <>
                          <th
                            colSpan={reportData.subjects.B.length * 4}
                            className="text-center fw-bold bg-light"
                          >
                            Part B
                          </th>
                          <th
                            rowSpan="3"
                            className="align-middle text-center bg-light"
                            style={{ width: '80px' }}
                          >
                            Part B Total
                          </th>
                        </>
                      )}
                      <th
                        rowSpan="3"
                        className="align-middle text-center bg-light"
                        style={{ width: '100px' }}
                      >
                        Grand Total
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
                        <th key={`code-${subject._id}`} className="text-center fw-bold" colSpan="4">
                          {`${subject.name}-${subject.subject_code}`}
                        </th>
                      ))}
                      {reportData.subjects.B?.map((subject) => (
                        <th key={`code-${subject._id}`} className="text-center fw-bold" colSpan="4">
                          {`${subject.name}-${subject.subject_code}`}
                        </th>
                      ))}
                    </tr>
                    <tr>
                      {reportData.subjects.A?.flatMap((subject) => [
                        <th key={`theory-${subject._id}`} className="text-center small">
                          T
                        </th>,
                        <th key={`practical-${subject._id}`} className="text-center small">
                          P
                        </th>,
                        <th key={`assignment-${subject._id}`} className="text-center small">
                          A
                        </th>,
                        <th key={`total-${subject._id}`} className="text-center small">
                          Tot
                        </th>,
                      ])}
                      {reportData.subjects.B?.flatMap((subject) => [
                        <th key={`theory-${subject._id}`} className="text-center small">
                          T
                        </th>,
                        <th key={`practical-${subject._id}`} className="text-center small">
                          P
                        </th>,
                        <th key={`assignment-${subject._id}`} className="text-center small">
                          A
                        </th>,
                        <th key={`total-${subject._id}`} className="text-center small">
                          Tot
                        </th>,
                      ])}
                    </tr>
                  </thead>
                  <tbody>
                    {reportData.students
                      .sort((a, b) => Number(a.rollNumber) - Number(b.rollNumber))
                      .map((student) => {
                        const studentPercent = calculatePercentage(
                          student.totalMarks,
                          (reportData.subjects.A.length + reportData.subjects.B.length) * 100,
                        )
                        const displayClass = student.class || 'FAIL'

                        return (
                          <tr key={student.rollNumber}>
                            <td className="text-center">{student.rollNumber || '-'}</td>
                            <td className="text-center">{student.universityRollNumber || '-'}</td>
                            <td className="text-center">
                              {student.universityAdditionalNumber || '-'}
                            </td>
                            <td>{student.studentName}</td>
                            <td>{student.fatherName || '-'}</td>
                            <td>{student.motherName || '-'}</td>
                            <td className="text-center">{student.mobileNumber || '-'}</td>
                            {/* Part A Subjects */}
                            {reportData.subjects.A?.flatMap((subject) => {
                              const subjectCriteria = reportData.examCriteria[subject.subject_code]
                              const marksObj = formatMarks(
                                student.marks[subject.subject_code],
                                subjectCriteria,
                              )
                              return [
                                <td
                                  key={`theory-${student.rollNumber}-${subject._id}`}
                                  className={`text-center ${marksObj.theoryFailed ? 'text-danger fw-bold' : ''}`}
                                >
                                  {marksObj.theory}
                                </td>,
                                <td
                                  key={`practical-${student.rollNumber}-${subject._id}`}
                                  className={`text-center ${marksObj.practicalFailed ? 'text-danger fw-bold' : ''}`}
                                >
                                  {marksObj.practical}
                                </td>,
                                <td
                                  key={`assignment-${student.rollNumber}-${subject._id}`}
                                  className={`text-center ${marksObj.assignmentFailed ? 'text-danger fw-bold' : ''}`}
                                >
                                  {marksObj.assignment}
                                </td>,
                                <td
                                  key={`total-${student.rollNumber}-${subject._id}`}
                                  className={`text-center fw-bold ${marksObj.totalFailed ? 'text-danger' : ''}`}
                                >
                                  {marksObj.total}
                                </td>,
                              ]
                            })}
                            {/* Part A Total */}
                            <td className="text-center fw-bold bg-light">{student.partATotal}</td>

                            {reportData.subjects.B?.flatMap((subject) => {
                              const subjectCriteria = reportData.examCriteria[subject.subject_code]
                              const marksObj = formatMarks(
                                student.marks[subject.subject_code],
                                subjectCriteria,
                              )
                              return [
                                <td
                                  key={`theory-${student.rollNumber}-${subject._id}`}
                                  className={`text-center ${marksObj.theoryFailed ? 'text-danger fw-bold' : ''}`}
                                >
                                  {marksObj.theory}
                                </td>,
                                <td
                                  key={`practical-${student.rollNumber}-${subject._id}`}
                                  className={`text-center ${marksObj.practicalFailed ? 'text-danger fw-bold' : ''}`}
                                >
                                  {marksObj.practical}
                                </td>,
                                <td
                                  key={`assignment-${student.rollNumber}-${subject._id}`}
                                  className={`text-center ${marksObj.assignmentFailed ? 'text-danger fw-bold' : ''}`}
                                >
                                  {marksObj.assignment}
                                </td>,
                                <td
                                  key={`total-${student.rollNumber}-${subject._id}`}
                                  className={`text-center fw-bold ${marksObj.totalFailed ? 'text-danger' : ''}`}
                                >
                                  {marksObj.total}
                                </td>,
                              ]
                            })}
                            <td className="text-center fw-bold bg-light">{student.partBTotal}</td>

                            <td className="text-center fw-bold bg-light">{student.totalMarks}</td>
                            <td className="text-center fw-bold">{studentPercent}%</td>
                            <td
                              className={`text-center fw-bold ${
                                !isPassingPercentage(studentPercent) || student.result === 'FAIL'
                                  ? 'text-danger'
                                  : 'text-success'
                              }`}
                            >
                              <span
                                className={
                                  displayClass === 'FAIL' || student.result === 'FAIL'
                                    ? 'text-danger'
                                    : 'text-success'
                                }
                              >
                                {displayClass}
                              </span>
                            </td>
                          </tr>
                        )
                      })}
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
