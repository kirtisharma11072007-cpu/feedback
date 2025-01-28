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

const AttendenceReport = () => {
  const [loading, setLoading] = useState(false)
  const [institution, setInstitution] = useState(null)
  const [options, setOptions] = useState({
    branches: [],
    years: [],
    divisions: [],
  })
  const [formData, setFormData] = useState({
    startDate: '',
    endDate: '',
    branch: '',
    year: '',
    division: '',
  })
  const [reportData, setReportData] = useState(null)

  const getAuthHeaders = () => ({
    headers: {
      'x-auth-token': localStorage.getItem('token'),
      'Content-Type': 'application/json',
    },
  })

  const prepareExcelData = () => {
    if (!reportData) return []

    const partASubjects = reportData.subjects.filter((s) => s.part === 'A')
    const partBSubjects = reportData.subjects.filter((s) => s.part === 'B')

    const branch = options.branches.find((b) => b._id === formData.branch)?.name || ''
    const year = options.years.find((y) => y._id === formData.year)?.name || ''
    const division = options.divisions.find((d) => d._id === formData.division)?.name || ''
    const details = `${branch} • ${year} • Division ${division}`

    const headers = [
      ['ATTENDANCE REPORT'],
      [`Period: ${formData.startDate} to ${formData.endDate}`],
      [`Details: ${details}`],
      [
        'Roll No',
        'Full Name',
        ...partASubjects.map((s) => s.subject_code),
        ...partBSubjects.map((s) => s.subject_code),
      ],
      ['', '', ...partASubjects.map((s) => s.name), ...partBSubjects.map((s) => s.name)],
      [
        '',
        'Total Classes →',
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
      try {
        setLoading(true)
        const [branchRes, yearRes, divisionRes, institutionRes] = await Promise.all([
          axios.get('http://localhost:5000/api/branches', getAuthHeaders()),
          axios.get('http://localhost:5000/api/years', getAuthHeaders()),
          axios.get('http://localhost:5000/api/divisions', getAuthHeaders()),
          axios.get('http://localhost:5000/api/institution', getAuthHeaders()),
        ])

        setOptions({
          branches: branchRes.data,
          years: yearRes.data,
          divisions: divisionRes.data,
        })
        setInstitution(institutionRes.data)
      } catch (error) {
        toast.error('Error loading form options')
      } finally {
        setLoading(false)
      }
    }

    fetchData()
  }, [])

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
      const reportRes = await axios.get('http://localhost:5000/api/attendance/single-report', {
        params: {
          startDate: formData.startDate,
          endDate: formData.endDate,
          branch_id: formData.branch,
          year_id: formData.year,
          division_id: formData.division,
        },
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
          <strong>Attendance Report</strong>
        </CCardHeader>
        <CCardBody>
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
        </CCardBody>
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
              <div className="mb-4 bg-light p-3 rounded">
                <div className="text-center">
                  <h5 className="mb-1 fw-bold text-primary">{institution?.college_name}</h5>
                  <p className="small text-muted mb-3">{institution?.college_address}</p>
                  <h3 className="mb-1 fw-bold small text-bold">ATTENDANCE REPORT</h3>
                </div>
                <p className="mb-1">
                  <strong>Period:</strong> {formData.startDate} to {formData.endDate}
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
                      {reportData.subjects.some((s) => s.part === 'A') && (
                        <th
                          colSpan={reportData.subjects.filter((s) => s.part === 'A').length}
                          className="text-center bg-light"
                        >
                          Part A
                        </th>
                      )}
                      {reportData.subjects.some((s) => s.part === 'B') && (
                        <th
                          colSpan={reportData.subjects.filter((s) => s.part === 'B').length}
                          className="text-center bg-light"
                        >
                          Part B
                        </th>
                      )}
                    </tr>
                    <tr>
                      {reportData.subjects
                        .filter((subject) => subject.part === 'A')
                        .map(renderSubjectHeader)}
                      {reportData.subjects
                        .filter((subject) => subject.part === 'B')
                        .map(renderSubjectHeader)}
                    </tr>
                  </thead>
                  <tbody>
                    {reportData.students.map((student) => (
                      <tr key={student.rollNumber}>
                        <td>{student.rollNumber}</td>
                        <td>{student.fullName}</td>
                        {reportData.subjects
                          .filter((subject) => subject.part === 'A')
                          .map((subject) => {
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
                        {reportData.subjects
                          .filter((subject) => subject.part === 'B')
                          .map((subject) => {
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
                    ))}{' '}
                  </tbody>{' '}
                </table>{' '}
              </div>
            </div>
          </CCardBody>
        </CCard>
      )}
    </div>
  )
}

export default AttendenceReport
