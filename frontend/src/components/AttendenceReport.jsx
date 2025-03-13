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
  const [attendanceCriteria, setAttendanceCriteria] = useState('') // Added state for criteria

  const getAuthHeaders = () => ({
    headers: {
      Authorization: `Bearer ${localStorage.getItem('token')}`,
      'Content-Type': 'application/json',
    },
  })

  const prepareExcelData = () => {
    if (!reportData) return []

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
      [''],
    ]

    const headerRow1 = ['Roll No', 'Full Name']
    if (partASubjects.length > 0) {
      headerRow1.push('Part A')
      headerRow1.push(...Array(partASubjects.length * 3 - 1).fill(''))
    }
    if (partBSubjects.length > 0) {
      headerRow1.push('Part B')
      headerRow1.push(...Array(partBSubjects.length * 3 - 1).fill(''))
    }
    headerRow1.push('Overall %')
    const headerRow2 = ['', '']
    partASubjects.forEach((subject) => {
      headerRow2.push(`${subject.name}\n${subject.subject_code}`)
      headerRow2.push('', '')
    })
    partBSubjects.forEach((subject) => {
      headerRow2.push(`${subject.name}\n${subject.subject_code}`)
      headerRow2.push('', '')
    })
    headerRow2.push('')

    const headerRow3 = ['', '']
    const addTPTColumns = () => ['T', 'P', 'Tot']
    partASubjects.forEach(() => {
      headerRow3.push(...addTPTColumns())
    })
    partBSubjects.forEach(() => {
      headerRow3.push(...addTPTColumns())
    })
    headerRow3.push('')

    const totalRow = ['Total Classes →', '']
    partASubjects.forEach((subject) => {
      const classData = reportData.totalClasses[subject._id] || {
        theory: 0,
        practical: 0,
        total: 0,
      }
      totalRow.push(classData.theory || 0, classData.practical || 0, classData.total || 0)
    })
    partBSubjects.forEach((subject) => {
      const classData = reportData.totalClasses[subject._id] || {
        theory: 0,
        practical: 0,
        total: 0,
      }
      totalRow.push(classData.theory || 0, classData.practical || 0, classData.total || 0)
    })
    totalRow.push('-')

    const studentRows = reportData.students.map((student) => {
      const row = [student.rollNumber, student.fullName]

      partASubjects.forEach((subject) => {
        const attendance = student.subjects[subject.name]
        if (!attendance) {
          row.push('-', '-', '-')
        } else {
          row.push(
            attendance.theory.present,
            attendance.practical.present,
            `${attendance.total.present} (${attendance.total.percentage}%)`,
          )
        }
      })

      partBSubjects.forEach((subject) => {
        const attendance = student.subjects[subject.name]
        if (!attendance) {
          row.push('-', '-', '-')
        } else {
          row.push(
            attendance.theory.present,
            attendance.practical.present,
            `${attendance.total.present} (${attendance.total.percentage}%)`,
          )
        }
      })

      let totalPercentageSum = 0
      let subjectCount = 0

      partASubjects.forEach((subject) => {
        const attendance = student.subjects[subject.name]
        if (attendance && attendance.total.total > 0) {
          totalPercentageSum += attendance.total.percentage
          subjectCount++
        }
      })

      partBSubjects.forEach((subject) => {
        const attendance = student.subjects[subject.name]
        if (attendance && attendance.total.total > 0) {
          totalPercentageSum += attendance.total.percentage
          subjectCount++
        }
      })

      const calculatedOverallPercentage =
        subjectCount > 0 ? Math.round(totalPercentageSum / subjectCount) : 0

      row.push(`${calculatedOverallPercentage}%`)
      return row
    })

    return [...headers, headerRow1, headerRow2, headerRow3, totalRow, ...studentRows]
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
          setFacultyDetails(user)
        }
      } catch (error) {
        console.error('Error fetching user details:', error)
        toast.error('Error loading user details')
      }
    }

    fetchUserDetails()
  }, [])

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
    return (
      <th key={subject._id} colSpan="3" className="text-center">
        <div>{subject.name}</div>
        <div>{subject.subject_code}</div>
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
        <CCol md={3}>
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
        <CCol md={3}>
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
        <CCol md={3}>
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
        <CCol md={3}>
          <CFormLabel>Attendance Criteria (%)</CFormLabel>
          <input
            type="number"
            className="form-control"
            min="0"
            max="100"
            value={attendanceCriteria}
            onChange={(e) => setAttendanceCriteria(e.target.value)}
            placeholder="Optional"
          />
        </CCol>
        <CCol xs={12}>
          <CButton type="submit" color="primary">
            Generate Report
          </CButton>
        </CCol>
      </CRow>
    </CForm>
  )

  // Helper function to check if attendance meets criteria
  const meetsAttendanceCriteria = (percentage) => {
    if (!attendanceCriteria) return true
    return percentage >= Number(attendanceCriteria)
  }

  // Update the table cell rendering to include conditional styling
  const renderAttendanceCell = (percentage, isTotal = false) => {
    const style = {
      color: meetsAttendanceCriteria(percentage) ? 'inherit' : 'red',
      fontWeight: isTotal ? 'bold' : 'normal',
    }
    return <span style={style}>{percentage}%</span>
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
                      <th rowSpan="3" className="align-middle text-center">
                        Roll No
                      </th>
                      <th rowSpan="3" className="align-middle text-center">
                        Full Name
                      </th>
                      {reportData.subjects.A?.length > 0 && (
                        <th
                          colSpan={reportData.subjects.A.length * 3}
                          className="text-center fw-bold bg-light"
                        >
                          Part A
                        </th>
                      )}
                      {reportData.subjects.B?.length > 0 && (
                        <th
                          colSpan={reportData.subjects.B.length * 3}
                          className="text-center fw-bold bg-light"
                        >
                          Part B
                        </th>
                      )}
                      <th rowSpan="3" className="text-center align-middle fw-bold bg-light">
                        Overall %
                      </th>
                    </tr>
                    <tr>
                      {reportData.subjects.A?.map(renderSubjectHeader)}
                      {reportData.subjects.B?.map(renderSubjectHeader)}
                    </tr>
                    <tr>
                      {reportData.subjects.A?.flatMap((subject) => {
                        return [
                          <th key={`theory-${subject._id}`} className="text-center small">
                            T
                          </th>,
                          <th key={`practical-${subject._id}`} className="text-center small">
                            P
                          </th>,
                          <th key={`total-${subject._id}`} className="text-center small">
                            Tot
                          </th>,
                        ]
                      })}
                      {reportData.subjects.B?.flatMap((subject) => {
                        return [
                          <th key={`theory-${subject._id}`} className="text-center small">
                            T
                          </th>,
                          <th key={`practical-${subject._id}`} className="text-center small">
                            P
                          </th>,
                          <th key={`total-${subject._id}`} className="text-center small">
                            Tot
                          </th>,
                        ]
                      })}
                    </tr>
                    <tr>
                      <th colSpan="2" className="text-center">
                        Total Classes →
                      </th>
                      {reportData.subjects.A?.flatMap((subject) => {
                        const classData = reportData.totalClasses[subject._id]
                        return [
                          <td key={`theory-total-${subject._id}`} className="text-center small">
                            {classData?.theory || 0}
                          </td>,
                          <td key={`practical-total-${subject._id}`} className="text-center small">
                            {classData?.practical || 0}
                          </td>,
                          <td key={`total-total-${subject._id}`} className="text-center small">
                            {classData?.total || 0}
                          </td>,
                        ]
                      })}
                      {reportData.subjects.B?.flatMap((subject) => {
                        const classData = reportData.totalClasses[subject._id]
                        return [
                          <td key={`theory-total-${subject._id}`} className="text-center small">
                            {classData?.theory || 0}
                          </td>,
                          <td key={`practical-total-${subject._id}`} className="text-center small">
                            {classData?.practical || 0}
                          </td>,
                          <td key={`total-total-${subject._id}`} className="text-center small">
                            {classData?.total || 0}
                          </td>,
                        ]
                      })}
                      <td className="text-center fw-bold">-</td>
                    </tr>
                  </thead>
                  <tbody>
                    {reportData.students.map((student) => {
                      // Calculate overall percentage for verification
                      let totalPercentageSum = 0
                      let subjectCount = 0

                      // Calculate from Part A subjects
                      reportData.subjects.A?.forEach((subject) => {
                        const attendance = student.subjects[subject.name]
                        if (attendance && attendance.total.total > 0) {
                          totalPercentageSum += attendance.total.percentage
                          subjectCount++
                        }
                      })

                      // Calculate from Part B subjects
                      reportData.subjects.B?.forEach((subject) => {
                        const attendance = student.subjects[subject.name]
                        if (attendance && attendance.total.total > 0) {
                          totalPercentageSum += attendance.total.percentage
                          subjectCount++
                        }
                      })

                      // Calculate overall percentage
                      const calculatedOverallPercentage =
                        subjectCount > 0 ? Math.round(totalPercentageSum / subjectCount) : 0

                      return (
                        <tr key={student.rollNumber}>
                          <td>{student.rollNumber}</td>
                          <td>{student.fullName}</td>
                          {reportData.subjects.A?.map((subject) => {
                            const attendance = student.subjects[subject.name]
                            const classData = reportData.totalClasses[subject._id]
                            return attendance ? (
                              <>
                                <td
                                  key={`theory-${student.rollNumber}-${subject._id}`}
                                  className="text-center"
                                >
                                  {classData?.theory > 0 ? attendance.theory.present : '-'}
                                </td>
                                <td
                                  key={`practical-${student.rollNumber}-${subject._id}`}
                                  className="text-center"
                                >
                                  {classData?.practical > 0 ? attendance.practical.present : '-'}
                                </td>
                                <td
                                  key={`total-${student.rollNumber}-${subject._id}`}
                                  className="text-center"
                                >
                                  {classData?.total > 0
                                    ? `${attendance.total.present} (${attendance.total.percentage}%)`
                                    : '-'}
                                </td>
                              </>
                            ) : (
                              <>
                                <td className="text-center">-</td>
                                <td className="text-center">-</td>
                                <td className="text-center">-</td>
                              </>
                            )
                          })}
                          {reportData.subjects.B?.map((subject) => {
                            const attendance = student.subjects[subject.name]
                            const classData = reportData.totalClasses[subject._id]
                            return attendance ? (
                              <>
                                <td
                                  key={`theory-${student.rollNumber}-${subject._id}`}
                                  className="text-center"
                                >
                                  {classData?.theory > 0 ? attendance.theory.present : '-'}
                                </td>
                                <td
                                  key={`practical-${student.rollNumber}-${subject._id}`}
                                  className="text-center"
                                >
                                  {classData?.practical > 0 ? attendance.practical.present : '-'}
                                </td>
                                <td
                                  key={`total-${student.rollNumber}-${subject._id}`}
                                  className="text-center"
                                >
                                  {classData?.total > 0
                                    ? `${attendance.total.present} (${attendance.total.percentage}%)`
                                    : '-'}
                                </td>
                              </>
                            ) : (
                              <>
                                <td className="text-center">-</td>
                                <td className="text-center">-</td>
                                <td className="text-center">-</td>
                              </>
                            )
                          })}
                          <td className="text-center fw-bold bg-light">
                            {calculatedOverallPercentage}%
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

export default AttendenceReport
