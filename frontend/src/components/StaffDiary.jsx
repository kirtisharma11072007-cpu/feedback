import React, { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  CCard,
  CCardBody,
  CTable,
  CSpinner,
  CForm,
  CFormSelect,
  CButton,
  CCol,
  CAlert,
  CFormLabel,
  CTooltip,
} from '@coreui/react'
import axios from 'axios'
import { toast } from 'react-toastify'
import ExportButtons from './ExportButtons'

class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props)
    this.state = { hasError: false }
  }

  static getDerivedStateFromError(error) {
    return { hasError: true }
  }

  render() {
    if (this.state.hasError) {
      return <CAlert color="danger">Something went wrong displaying the results.</CAlert>
    }
    return this.props.children
  }
}

const ProctorNotes = () => {
  const navigate = useNavigate()
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [results, setResults] = useState([])

  const [userRole, setUserRole] = useState(null)
  const [studentDetails, setStudentDetails] = useState(null)
  const [facultyDetails, setFacultyDetails] = useState(null)

  const today = new Date()
  const yesterday = new Date(today)
  yesterday.setDate(yesterday.getDate() - 1)

  const formatDateForInput = (date) => {
    return date.toISOString().split('T')[0]
  }

  const [filterData, setFilterData] = useState({
    fromDate: formatDateForInput(yesterday),
    toDate: formatDateForInput(today),
    facultyName: '',
    branch: '',
    subject: '',
    division: '',
    year: '',
  })

  const [options, setOptions] = useState({
    facultyList: [],
    branches: [],
    subjects: [],
    divisions: [],
    years: [],
  })

  const [institutionDetails, setInstitutionDetails] = useState({
    college_name: 'Institution Name',
    college_address: 'Institution Address',
    report_title: 'Proctor Notes Report',
  })

  const getAuthHeaders = () => {
    try {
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
    } catch (error) {
      toast.error('Please login to continue')
      navigate('/login')
      throw error
    }
  }

  useEffect(() => {
    const fetchOptions = async () => {
      try {
        setLoading(true)
        const headers = getAuthHeaders()

        let finalOptions = {
          facultyList: [],
          branches: [],
          years: [],
          divisions: [],
          subjects: [],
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
              const uniqueSubjects = new Map()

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
                if (allocation.subject_id) {
                  uniqueSubjects.set(allocation.subject_id._id, allocation.subject_id)
                }
              })

              finalOptions = {
                facultyList: [facultyDetails],
                branches: Array.from(uniqueBranches.values()),
                years: Array.from(uniqueYears.values()),
                divisions: Array.from(uniqueDivisions.values()),
                subjects: Array.from(uniqueSubjects.values()),
              }

              if (finalOptions.branches.length > 0) {
                setFilterData((prev) => ({
                  ...prev,
                  facultyName: facultyDetails._id,
                  branch: finalOptions.branches[0]._id,
                  year: finalOptions.years[0]?._id || '',
                  division: finalOptions.divisions[0]?._id || '',
                  subject: finalOptions.subjects[0]?._id || '',
                }))
              }
            }
          } catch (error) {
            console.error('Error fetching faculty allocations:', error)
            toast.error('Error loading faculty allocations')
          }
        } else {
          const [facultyRes, branchRes, yearRes, divisionRes, subjectRes] = await Promise.all([
            userRole === 'admin'
              ? axios.get('/api/faculty', headers)
              : Promise.resolve({ data: [] }),
            axios.get('/api/branches', headers),
            axios.get('/api/years', headers),
            axios.get('/api/divisions', headers),
            axios.get('/api/subjects', headers),
          ])

          finalOptions = {
            facultyList: facultyRes.data,
            branches: branchRes.data,
            years: yearRes.data,
            divisions: divisionRes.data,
            subjects: subjectRes.data,
          }
        }

        setOptions(finalOptions)
      } catch (error) {
        console.error('Error fetching options:', error)
        if (error.response?.status === 401 || error.message.includes('token')) {
          toast.error('Please login to continue')
          navigate('/login')
        } else {
          setError(`Failed to load filter options: ${error.message}`)
          toast.error('Error loading filter options')
        }
      } finally {
        setLoading(false)
      }
    }

    fetchOptions()
  }, [navigate, userRole, facultyDetails])

  useEffect(() => {
    const fetchInstitutionDetails = async () => {
      try {
        const headers = getAuthHeaders()
        const response = await axios.get('/api/institution', headers)

        if (response.data) {
          setInstitutionDetails({
            college_name: response.data.college_name || 'Institution Name',
            college_address: response.data.college_address || 'Institution Address',
            report_title: 'Proctor Notes Report',
          })
        }
      } catch (error) {
        console.error('Error fetching institution details:', error)
        toast.error('Using default institution details')
      }
    }

    fetchInstitutionDetails()
  }, [])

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

        if (role === 'faculty') {
          setFacultyDetails(user)
          setFilterData((prev) => ({
            ...prev,
            facultyName: user._id,
          }))
        } else if (role === 'student') {
          setFilterData((prev) => ({
            ...prev,
            branch: user.branch_id._id,
            year: user.year_id._id,
            division: user.division_id._id,
          }))
          setStudentDetails(user)
        }
      } catch (error) {
        console.error('Error fetching user details:', error)
        toast.error('Error loading user details')
      }
    }

    fetchUserDetails()
  }, [])

  const handleFilterChange = (e) => {
    setFilterData((prev) => ({
      ...prev,
      [e.target.name]: e.target.value,
    }))
  }

  const handleSubmit = async () => {
    try {
      if (!filterData.fromDate || !filterData.toDate) {
        toast.error('Please select both From Date and To Date')
        return
      }

      // Validate date range
      const fromDate = new Date(filterData.fromDate)
      const toDate = new Date(filterData.toDate)
      if (fromDate > toDate) {
        toast.error('From Date cannot be later than To Date')
        return
      }

      setLoading(true)
      const headers = getAuthHeaders()

      const response = await axios.get('/api/conducted-classes/proctor-notes', {
        ...headers,
        params: filterData,
      })

      if (response.data && Array.isArray(response.data)) {
        setResults(response.data)
        if (response.data.length === 0) {
          toast.info('No proctor notes found for the selected criteria')
        }
      } else {
        throw new Error('Invalid response format')
      }
    } catch (error) {
      console.error('Error fetching results:', error)
      if (error.response) {
        switch (error.response.status) {
          case 400:
            toast.error(error.response.data.message || 'Invalid search parameters')
            break
          case 401:
            toast.error('Please login to continue')
            navigate('/login')
            break
          case 404:
            toast.info('No proctor notes found for the selected criteria')
            setResults([])
            break
          default:
            toast.error('Error loading results. Please try again.')
        }
      } else {
        toast.error('Network error. Please check your connection.')
      }
    } finally {
      setLoading(false)
    }
  }

  const formatDisplayDate = (dateString) => {
    if (!dateString) return 'N/A'
    const date = new Date(dateString)
    return date.toLocaleDateString('en-GB', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
    })
  }

  const prepareExcelData = () => {
    if (!results.length) return []

    const branch = options.branches.find((b) => b._id === filterData.branch)?.name || ''
    const year = options.years.find((y) => y._id === filterData.year)?.name || ''
    const division = options.divisions.find((d) => d._id === filterData.division)?.name || ''
    const details = branch && year && division ? `${branch} • ${year} • Division ${division}` : ''

    const headerRows = [
      ['PROCTOR NOTES REPORT'],
      [
        `Period: ${formatDisplayDate(new Date(filterData.fromDate))} to ${formatDisplayDate(new Date(filterData.toDate))}`,
      ],
      details ? [`Class Details: ${details}`] : [],
      [
        'Date',
        'Title',
        'Content',
        'Assignment',
        'Faculty Name',
        'Subject',
        'Class Details',
        'Attendance %',
      ],
    ]

    const dataRows = results.map((note) => [
      note.date ? formatDisplayDate(note.date) : 'N/A',
      note.proctorNotes?.title || 'N/A',
      note.proctorNotes?.content || 'N/A',
      note.proctorNotes?.assignment || 'N/A',
      note.faculty_id?.fullName || note.faculty_id?.name || 'N/A',
      note.subject_id?.name || 'N/A',
      `${note.branch_id?.name || 'N/A'} - ${note.year_id?.name || 'N/A'} - ${note.division_id?.name || 'N/A'}`,
      note.presentPercentage ? `${note.presentPercentage.toFixed(2)}%` : 'N/A',
    ])

    return [...headerRows, ...dataRows]
  }

  const RequiredLabel = ({ children }) => (
    <CFormLabel className="flex items-center gap-1">
      {children}
      <span className="text-danger">*</span>
    </CFormLabel>
  )

  const ErrorAlert = () =>
    error && (
      <CAlert color="danger" dismissible onClose={() => setError(null)}>
        {error}
      </CAlert>
    )

  const truncateText = (text, limit = 200) => {
    if (!text) return 'N/A'
    return text.length > limit ? `${text.substring(0, limit)}.....` : text
  }

  const tooltipStyle = {
    '--cui-tooltip-max-width': '800px',
    whiteSpace: 'pre-wrap',
    wordBreak: 'break-word',
  }

  if (loading) {
    return (
      <div
        className="d-flex justify-content-center align-items-center"
        style={{ minHeight: '200px' }}
      >
        <CSpinner />
      </div>
    )
  }

  return (
    <div className="p-4">
      <h4 className="mb-4">Proctor Notes</h4>
      <ErrorAlert />

      <CCard className="mb-4">
        <CCardBody>
          <CForm className="row g-3">
            <CCol md={6}>
              <RequiredLabel>From Date</RequiredLabel>
              <input
                type="date"
                className="form-control"
                name="fromDate"
                value={filterData.fromDate}
                onChange={handleFilterChange}
                required
              />
            </CCol>

            <CCol md={6}>
              <RequiredLabel>To Date</RequiredLabel>
              <input
                type="date"
                className="form-control"
                name="toDate"
                value={filterData.toDate}
                onChange={handleFilterChange}
                required
              />
            </CCol>

            <CCol md={4}>
              <CFormLabel>Faculty Name</CFormLabel>
              <CFormSelect
                name="facultyName"
                value={filterData.facultyName}
                onChange={handleFilterChange}
                disabled={userRole === 'faculty'}
              >
                <option value="">Select Faculty</option>
                {userRole === 'faculty' ? (
                  <option value={facultyDetails?._id}>
                    {facultyDetails?.fullName ||
                      `${facultyDetails?.firstName} ${facultyDetails?.surName}`.trim()}
                  </option>
                ) : (
                  options.facultyList.map((faculty) => (
                    <option key={faculty._id} value={faculty._id}>
                      {faculty.fullName || `${faculty.firstName} ${faculty.surName}`.trim()}
                    </option>
                  ))
                )}
              </CFormSelect>
            </CCol>

            <CCol md={4}>
              <CFormLabel>Branch</CFormLabel>
              <CFormSelect
                name="branch"
                value={filterData.branch}
                onChange={handleFilterChange}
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
              <CFormLabel>Subject</CFormLabel>
              <CFormSelect name="subject" value={filterData.subject} onChange={handleFilterChange}>
                <option value="">Select Subject</option>
                {options.subjects.map((subject) => (
                  <option key={subject._id} value={subject._id}>
                    {subject.name}
                  </option>
                ))}
              </CFormSelect>
            </CCol>

            <CCol md={6}>
              <CFormLabel>Division</CFormLabel>
              <CFormSelect
                name="division"
                value={filterData.division}
                onChange={handleFilterChange}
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

            <CCol md={6}>
              <CFormLabel>Year</CFormLabel>
              <CFormSelect
                name="year"
                value={filterData.year}
                onChange={handleFilterChange}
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

            <CCol xs={12}>
              <CButton
                color="primary"
                onClick={handleSubmit}
                disabled={!filterData.fromDate || !filterData.toDate}
              >
                View Results
              </CButton>
            </CCol>
          </CForm>
        </CCardBody>
      </CCard>

      {results.length > 0 && (
        <CCard className="mt-4">
          <CCardBody>
            <div className="d-flex justify-content-end mb-3">
              <ExportButtons
                elementId="proctorNotesTable"
                filename="proctor-notes-report"
                reportTitle={institutionDetails.report_title}
                excelData={prepareExcelData()}
                institution={{
                  college_name: institutionDetails.college_name,
                  college_address: institutionDetails.college_address,
                }}
              />
            </div>
            <ErrorBoundary>
              <div id="proctorNotesTable">
                <div className="text-center mb-4">
                  <h5 className="mb-1 fw-bold text-primary">{institutionDetails.college_name}</h5>
                  <p className="small text-muted mb-3">{institutionDetails.college_address}</p>
                  <h3 className="mb-1 fw-bold small text-bold">
                    {institutionDetails.report_title}
                  </h3>
                  <p className="mb-1 text-start">
                    <strong>Period:</strong> {formatDisplayDate(new Date(filterData.fromDate))} to{' '}
                    {formatDisplayDate(new Date(filterData.toDate))}
                  </p>
                  {filterData.branch && filterData.year && filterData.division && (
                    <p className="mb-1 text-start">
                      <strong>Class Details:</strong>{' '}
                      {`${options.branches.find((b) => b._id === filterData.branch)?.name || ''} •
                        ${options.years.find((y) => y._id === filterData.year)?.name || ''} •
                        Division ${options.divisions.find((d) => d._id === filterData.division)?.name || ''}`}
                    </p>
                  )}
                </div>
                <CTable responsive>
                  <thead>
                    <tr>
                      <th>Date</th>
                      <th>Title</th>
                      <th>Content</th>
                      <th>Assignment</th>
                      <th>Faculty Name</th>
                      <th>Subject</th>
                      <th>Class Details</th>
                      <th>Attendance %</th>
                    </tr>
                  </thead>
                  <tbody>
                    {results.map((note) => {
                      const date = note.date ? formatDisplayDate(note.date) : 'N/A'
                      const faculty = note.faculty_id?.fullName || note.faculty_id?.name || 'N/A'
                      const subject = note.subject_id?.name || 'N/A'
                      const classDetails = `${note.branch_id?.name || 'N/A'} - ${note.year_id?.name || 'N/A'} - ${note.division_id?.name || 'N/A'}`

                      const title = note.proctorNotes?.title || 'N/A'
                      const content = note.proctorNotes?.content || 'N/A'
                      const assignment = note.proctorNotes?.assignment || 'N/A'
                      const attendance = note.presentPercentage
                        ? `${note.presentPercentage.toFixed(2)}%`
                        : 'N/A'

                      return (
                        <tr key={note._id || `row-${Math.random()}`}>
                          <td>{date}</td>
                          <td>
                            <CTooltip content={title} placement="top" style={tooltipStyle}>
                              <span>{truncateText(title)}</span>
                            </CTooltip>
                          </td>
                          <td>
                            <CTooltip content={content} placement="top" style={tooltipStyle}>
                              <span>{truncateText(content)}</span>
                            </CTooltip>
                          </td>
                          <td>
                            <CTooltip content={assignment} placement="top" style={tooltipStyle}>
                              <span>{truncateText(assignment)}</span>
                            </CTooltip>
                          </td>
                          <td>{faculty}</td>
                          <td>{subject}</td>
                          <td>{classDetails}</td>
                          <td>{attendance}</td>
                        </tr>
                      )
                    })}
                  </tbody>
                </CTable>
              </div>
            </ErrorBoundary>
          </CCardBody>
        </CCard>
      )}
    </div>
  )
}

export default ProctorNotes
