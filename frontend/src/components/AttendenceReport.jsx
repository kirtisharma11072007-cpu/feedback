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
import ExportButtons from './ExportButtons'
import axios from 'axios'
import { toast } from 'react-toastify'

const formatDateForDisplay = (date) => {
  return date.toLocaleDateString('en-GB')
}

const formatDateForInput = (date) => {
  return date.toISOString().split('T')[0]
}

const getDefaultDates = () => {
  const endDate = new Date()
  const startDate = new Date()
  startDate.setDate(endDate.getDate() - 1)
  return {
    startDate: formatDateForInput(startDate),
    endDate: formatDateForInput(endDate),
  }
}

const AttendenceReport = () => {
  const [loading, setLoading] = useState(false)
  const [institution, setInstitution] = useState(null)
  const [options, setOptions] = useState({
    branches: [],
    years: [],
    divisions: [],
  })
  const [formData, setFormData] = useState({
    ...getDefaultDates(),
    branch: '',
    year: '',
    division: '',
  })
  const [reportData, setReportData] = useState(null)
  const [userRole, setUserRole] = useState(null)
  const [studentDetails, setStudentDetails] = useState(null)
  const [facultyDetails, setFacultyDetails] = useState(null)

  const getAuthHeaders = () => ({
    headers: {
      Authorization: `Bearer ${localStorage.getItem('token')}`,
      'Content-Type': 'application/json',
    },
  })

  const prepareExcelData = () => {
    if (!reportData) return []

    // Flatten subjects from A and B parts
    const partASubjects = reportData.subjects.A || []
    const partBSubjects = reportData.subjects.B || []

    const branch = options.branches.find((b) => b._id === formData.branch)?.name || ''
    const year = options.years.find((y) => y._id === formData.year)?.name || ''
    const division = options.divisions.find((d) => d._id === formData.division)?.name || ''
    const details = `${branch} • ${year} • Division ${division}`

    const headers = [
      ['ATTENDANCE REPORT'],
      [
        `Period: ${formatDateForDisplay(new Date(formData.startDate))} to ${formatDateForDisplay(new Date(formData.endDate))}`,
      ],
      [`Details: ${details}`],
      [
        'Roll No',
        'Full Name',
        ...partASubjects.map((s) => s.subject_code),
        ...partBSubjects.map((s) => s.subject_code),
      ],
      ['', '', ...partASubjects.map((s) => s.name), ...partBSubjects.map((s) => s.name)],
      [
        'Total Classes →',
        '',
        ...partASubjects.map((s) => reportData.totalClasses[s._id] || 0),
        ...partBSubjects.map((s) => reportData.totalClasses[s._id] || 0),
      ],
    ]

    // Student data
    const studentRows = reportData.students.map((student) => [
      student.rollNumber,
      student.fullName,
      ...partASubjects.map((subject) => {
        const attendance = student.subjects[subject.name]
        return attendance ? `${attendance.present} (${attendance.percentage}%)` : '-'
      }),
      ...partBSubjects.map((subject) => {
        const attendance = student.subjects[subject.name]
        return attendance ? `${attendance.present} (${attendance.percentage}%)` : '-'
      }),
    ])

    return [...headers, ...studentRows]
  }

  useEffect(() => {
    const fetchData = async () => {
      setLoading(true)
      try {
        const headers = getAuthHeaders()
        let finalOptions = {
          branches: [],
          years: [],
          divisions: [],
        }

        // If faculty user, fetch only their allocations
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

              // Set default values if options are available
              if (finalOptions.branches.length > 0) {
                setFormData((prev) => ({
                  ...prev,
                  branch: finalOptions.branches[0]._id,
                  year: finalOptions.years[0]?._id || '',
                  division: finalOptions.divisions[0]?._id || '',
                }))
              }
            }
          } catch (error) {
            console.error('Error fetching faculty allocations:', error)
            toast.error('Error loading faculty allocations')
          }
        } else {
          // For non-faculty users, fetch all options
          const [branchRes, yearRes, divisionRes, institutionRes] = await Promise.all([
            axios.get('/api/branches', headers),
            axios.get('/api/years', headers),
            axios.get('/api/divisions', headers),
            axios.get('/api/institution', headers),
          ])

          finalOptions = {
            branches: branchRes.data,
            years: yearRes.data,
            divisions: divisionRes.data,
          }
          setInstitution(institutionRes.data)
        }

        setOptions(finalOptions)
      } catch (error) {
        toast.error('Error loading form options')
      } finally {
        setLoading(false)
      }
    }

    fetchData()
  }, [userRole, facultyDetails])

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
        setUserRole(role)

        // For students, pre-fill and disable the form fields
        if (role === 'student') {
          setFormData((prev) => ({
            ...prev,
            branch: user.branch_id._id,
            year: user.year_id._id,
            division: user.division_id._id,
          }))
          setStudentDetails(user)
        }
        // For faculty, pre-fill the form fields but allow changes
        else if (role === 'faculty') {
          // You might want to load the faculty's default branch/year/division
          // but still allow them to change it to view other classes they teach
          setFacultyDetails(user)
        }
      } catch (error) {
        console.error('Error fetching user details:', error)
        toast.error('Error loading user details')
      }
    }

    fetchUserDetails()
  }, [])

  // Add a function to get the page title based on role
  const getPageTitle = () => {
    switch (userRole) {
      case 'student':
        return 'My Attendance Report'
      case 'faculty':
        return 'Class Attendance Report'
      default:
        return 'Attendance Report'
    }
  }

  const handleInputChange = (e) => {
    const { name, value } = e.target
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }))
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    try {
      setLoading(true)
      const endpoint =
        userRole === 'student' ? '/api/attendance/student-report' : '/api/attendance/single-report'

      const params = {
        startDate: formData.startDate,
        endDate: formData.endDate,
        branch_id: formData.branch,
        year_id: formData.year,
        division_id: formData.division,
      }

      // Add student_id if user is a student
      if (userRole === 'student' && studentDetails?._id) {
        params.student_id = studentDetails._id
      }

      const reportRes = await axios.get(endpoint, {
        params,
        ...getAuthHeaders(),
      })

      setReportData(reportRes.data)
    } catch (error) {
      toast.error('Error generating report')
    } finally {
      setLoading(false)
    }
  }

  const renderSubjectHeader = (subject) => {
    const totalClasses = reportData.totalClasses[subject._id] || 0
    return (
      <th key={subject._id} className="text-center">
        <div>{subject.subject_code}</div>
        <div>{subject.name}</div>
        <div>({totalClasses})</div>
      </th>
    )
  }

  const renderForm = () => (
    <CForm onSubmit={handleSubmit}>
      <CRow className="g-3">
        <CCol md={6}>
          <CFormLabel>Start Date</CFormLabel>
          <input
            type="date"
            className="form-control"
            name="startDate"
            value={formData.startDate}
            onChange={handleInputChange}
            required
          />
        </CCol>
        <CCol md={6}>
          <CFormLabel>End Date</CFormLabel>
          <input
            type="date"
            className="form-control"
            name="endDate"
            value={formData.endDate}
            onChange={handleInputChange}
            required
          />
        </CCol>
        <CCol md={4}>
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
        <CCol md={4}>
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
        <CCol md={4}>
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
            Generate Report
          </CButton>
        </CCol>
      </CRow>
    </CForm>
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
      <CCard>
        <CCardHeader>
          <strong>{getPageTitle()}</strong>
          {userRole === 'faculty' && (
            <div className="small text-muted">Showing attendance for classes you teach</div>
          )}
        </CCardHeader>
        <CCardBody>{renderForm()}</CCardBody>
      </CCard>
      {reportData && (
        <CCard className="mt-4">
          <CCardBody>
            <div className="d-flex justify-content-between align-items-center mb-3">
              <ExportButtons
                elementId="attendance-table"
                filename="attendance-report"
                excelData={prepareExcelData()}
                institution={institution}
              />
            </div>

            <div id="attendance-table">
              <div className="mb-4 bg p-3 rounded">
                <div className="text-center">
                  <h5 className="mb-1 fw-bold text-primary">{institution?.college_name}</h5>
                  <p className="small text-muted mb-3">{institution?.college_address}</p>
                  <h3 className="mb-1 fw-bold small text-bold">ATTENDANCE REPORT</h3>
                </div>
                <p className="mb-1">
                  <strong>Period:</strong> {formatDateForDisplay(new Date(formData.startDate))} to{' '}
                  {formatDateForDisplay(new Date(formData.endDate))}
                </p>
                <p className="mb-1">
                  <strong>Details:</strong>{' '}
                  {`${options.branches.find((b) => b._id === formData.branch)?.name || ''} •
                    ${options.years.find((y) => y._id === formData.year)?.name || ''} •
                    Division ${options.divisions.find((d) => d._id === formData.division)?.name || ''}`}
                </p>
              </div>
              <div className="table-responsive">
                <table className="table table-bordered">
                  <thead>
                    <tr>
                      <th rowSpan="2">Roll No</th>
                      <th rowSpan="2">Full Name</th>
                      {reportData.subjects.A?.length > 0 && (
                        <th colSpan={reportData.subjects.A.length} className="text-center ">
                          Part A
                        </th>
                      )}
                      {reportData.subjects.B?.length > 0 && (
                        <th colSpan={reportData.subjects.B.length} className="text-center">
                          Part B
                        </th>
                      )}
                    </tr>
                    <tr>
                      {reportData.subjects.A?.map(renderSubjectHeader)}
                      {reportData.subjects.B?.map(renderSubjectHeader)}
                    </tr>
                  </thead>
                  <tbody>
                    {reportData.students.map((student) => (
                      <tr key={student.rollNumber}>
                        <td>{student.rollNumber}</td>
                        <td>{student.fullName}</td>
                        {reportData.subjects.A?.map((subject) => {
                          const attendance = student.subjects[subject.name]
                          return (
                            <td
                              key={`${student.rollNumber}-${subject._id}`}
                              className="text-center"
                            >
                              {attendance
                                ? `${attendance.present}(${attendance.percentage}%)`
                                : '-'}
                            </td>
                          )
                        })}
                        {reportData.subjects.B?.map((subject) => {
                          const attendance = student.subjects[subject.name]
                          return (
                            <td
                              key={`${student.rollNumber}-${subject._id}`}
                              className="text-center"
                            >
                              {attendance
                                ? `${attendance.present}(${attendance.percentage}%)`
                                : '-'}
                            </td>
                          )
                        })}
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

export default AttendenceReport
