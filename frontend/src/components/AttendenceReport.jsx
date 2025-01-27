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

const AttendenceReport = () => {
  const [loading, setLoading] = useState(false)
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

  useEffect(() => {
    const fetchOptions = async () => {
      try {
        setLoading(true)
        const [branchRes, yearRes, divisionRes] = await Promise.all([
          axios.get('http://localhost:5000/api/branches', getAuthHeaders()),
          axios.get('http://localhost:5000/api/years', getAuthHeaders()),
          axios.get('http://localhost:5000/api/divisions', getAuthHeaders()),
        ])

        setOptions({
          branches: branchRes.data,
          years: yearRes.data,
          divisions: divisionRes.data,
        })
      } catch (error) {
        toast.error('Error loading form options')
      } finally {
        setLoading(false)
      }
    }

    fetchOptions()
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
      // Get the report data - subjects will already be sorted by part and subject_code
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
          <CCardHeader>
            <strong>Attendance Report</strong>
          </CCardHeader>
          <CCardBody style={{ overflowX: 'auto' }}>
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
                          <td key={`${student.rollNumber}-${subject._id}`} className="text-center">
                            {attendance ? `${attendance.present}(${attendance.percentage}%)` : '-'}
                          </td>
                        )
                      })}
                    {reportData.subjects
                      .filter((subject) => subject.part === 'B')
                      .map((subject) => {
                        const attendance = student.subjects[subject.name]
                        return (
                          <td key={`${student.rollNumber}-${subject._id}`} className="text-center">
                            {attendance ? `${attendance.present}(${attendance.percentage}%)` : '-'}
                          </td>
                        )
                      })}
                  </tr>
                ))}
              </tbody>
            </table>
          </CCardBody>
        </CCard>
      )}
    </div>
  )
}

export default AttendenceReport
