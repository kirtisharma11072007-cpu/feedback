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
  CTable,
  CTableHead,
  CTableRow,
  CTableHeaderCell,
  CTableBody,
  CTableDataCell,
  CFormCheck,
  CModal,
  CModalHeader,
  CModalBody,
  CModalFooter,
  CFormTextarea,
} from '@coreui/react'
import axios from 'axios'
import { toast } from 'react-toastify'
import { useNavigate } from 'react-router-dom'
import { formatDate } from '../utils'

const CreateAttendence = () => {
  const [formData, setFormData] = useState({
    date: new Date().toISOString().split('T')[0],
    branch: '',
    year: '',
    division: '',
  })
  const [loading, setLoading] = useState(true) // Add this line
  const [error, setError] = useState(null) // Add this line
  const [options, setOptions] = useState({
    branches: [],
    years: [],
    divisions: [],
  })
  const [allocations, setAllocations] = useState([])
  const [showResults, setShowResults] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [showAttendanceForm, setShowAttendanceForm] = useState(false)
  const [students, setStudents] = useState([])
  const [attendanceData, setAttendanceData] = useState({
    absentStudents: [],
    comments: {},
    proctorNotes: {
      title: '',
      content: '',
      assignment: '',
    },
  })
  const [selectedAllocationDetails, setSelectedAllocationDetails] = useState(null)
  const [showSubmitConfirmation, setShowSubmitConfirmation] = useState(false)
  const [facultyDetails, setFacultyDetails] = useState(null) // Add this line
  const [userRole, setUserRole] = useState(localStorage.getItem('userRole'))
  const navigate = useNavigate()

  // Add this useEffect for fetching user details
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
        }
      } catch (error) {
        console.error('Error fetching user details:', error)
        toast.error('Error loading user details')
      }
    }

    fetchUserDetails()
  }, [])

  const getAuthHeaders = () => {
    const token = localStorage.getItem('token')
    if (!token) {
      toast.error('Authentication token missing. Please login again.')
      return null
    }
    return {
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
    }
  }

  useEffect(() => {
    const checkAuth = () => {
      const role = localStorage.getItem('userRole')
      setUserRole(role)
      if (!role) {
        navigate('/login')
      }
    }

    checkAuth()
  }, [navigate])

  useEffect(() => {
    const fetchOptions = async () => {
      try {
        setLoading(true)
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
          const [branchRes, yearRes, divisionRes] = await Promise.all([
            axios.get('/api/branches', headers),
            axios.get('/api/years', headers),
            axios.get('/api/divisions', headers),
          ])

          finalOptions = {
            branches: branchRes.data,
            years: yearRes.data,
            divisions: divisionRes.data,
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
    const fetchTodaysAllocations = async () => {
      if (userRole === 'faculty') {
        try {
          const headers = getAuthHeaders()
          if (!headers) return

          const today = new Date().toISOString().split('T')[0]
          setFormData((prev) => ({ ...prev, date: today }))

          const response = await axios.get('/api/attendance/allocations', {
            ...headers,
            params: {
              date: today,
              register_ids: facultyDetails?._id,
            },
          })

          setAllocations(response.data)
          setShowResults(true)

          if (response.data.length === 0) {
            toast.info('No classes scheduled for you today')
          }
        } catch (error) {
          console.error("Error fetching today's allocations:", error)
          toast.error("Failed to load today's schedule")
        }
      }
    }

    if (facultyDetails && userRole === 'faculty') {
      fetchTodaysAllocations()
    }
  }, [facultyDetails, userRole])

  const handleInputChange = (e) => {
    const { name, value } = e.target
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }))
  }

  const fetchAllocations = async () => {
    setIsSubmitting(true)
    console.log('Fetching allocations with params:', formData)

    try {
      const headers = getAuthHeaders()
      if (!headers) return

      const queryParams = {
        branch_id: formData.branch,
        year_id: formData.year,
        division_id: formData.division,
        date: formData.date,
      }
      console.log('Request params:', queryParams)

      const response = await axios.get('/api/attendance/allocations', {
        ...headers,
        params: queryParams,
      })
      console.log('Allocation response:', {
        count: response.data.length,
        data: response.data,
        firstItem: response.data[0],
      })

      if (!Array.isArray(response.data)) {
        console.error('Invalid response format:', response.data)
        throw new Error('Invalid response format from server')
      }

      // Log each allocation's key details
      response.data.forEach((allocation, index) => {
        console.log(`Allocation ${index + 1}:`, {
          id: allocation._id,
          subject: allocation.subject_name,
          faculty: allocation.register_ids?.name || 'Not Assigned',
          time: `${formatTime(allocation.startTime)} - ${formatTime(allocation.endTime)}`,
          batch: allocation.batch_id?.name || 'All',
        })
      })

      setAllocations(response.data)
      setShowResults(true)

      // Show appropriate messages based on role
      if (!showAttendanceForm) {
        if (response.data.length === 0) {
          toast.info(
            userRole === 'faculty'
              ? 'No classes scheduled for you during this time'
              : 'No allocations found for the selected criteria',
          )
        } else {
          toast.success(
            `Found ${response.data.length} allocation${response.data.length > 1 ? 's' : ''}`,
          )
        }
      }
    } catch (error) {
      console.error('Allocation fetch error:', {
        message: error.message,
        response: error.response?.data,
        status: error.response?.status,
      })
      toast.error(error.response?.data?.message || 'Failed to search allocations')
      setAllocations([])
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    await fetchAllocations()
  }

  if (loading) {
    return (
      <div className="d-flex justify-content-center p-4">
        <CSpinner />
      </div>
    )
  }

  const handleMarkAttendanceClick = async (allocation) => {
    console.log('Starting attendance marking for:', allocation)
    try {
      const headers = getAuthHeaders()
      if (!headers) return

      const params = {
        branch_id: formData.branch,
        year_id: formData.year,
        division_id: formData.division,
        subject_id: allocation.subject_id,
        batch_id: allocation.batch_id || undefined,
      }
      console.log('Fetching students with params:', params)

      const response = await axios.get('/api/attendance/students', {
        ...headers,
        params,
      })
      console.log('Students response:', response.data)

      const sortedStudents = [...response.data].sort((a, b) => a.rollNumber - b.rollNumber)
      console.log('Sorted students:', sortedStudents)

      setStudents(sortedStudents)
      setSelectedAllocationDetails({
        ...allocation,
        branch: options.branches.find((b) => b._id === formData.branch)?.name,
        year: options.years.find((y) => y._id === formData.year)?.name,
        division: options.divisions.find((d) => d._id === formData.division)?.name,
        date: formData.date,
      })
      setShowAttendanceForm(true)
    } catch (error) {
      console.error('Student fetch error:', {
        message: error.message,
        response: error.response?.data,
        status: error.response?.status,
      })
      toast.error('Failed to fetch students')
    }
  }

  const RequiredLabel = ({ children }) => (
    <CFormLabel className="flex items-center gap-1">
      {children}
      <span className="text-danger">*</span>
    </CFormLabel>
  )

  const formatTime = (time) => {
    if (!time) return '00:00'
    const hours = time.hours?.toString().padStart(2, '0') || '00'
    const minutes = time.minutes?.toString().padStart(2, '0') || '00'
    return `${hours}:${minutes}`
  }

  const getDayName = (dateStr) => {
    const days = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']
    const date = new Date(dateStr)
    return days[date.getDay()]
  }

  const AttendanceMarkingForm = () => {
    const handleAbsentToggle = (studentId) => {
      setAttendanceData((prev) => ({
        ...prev,
        absentStudents: prev.absentStudents.includes(studentId)
          ? prev.absentStudents.filter((id) => id !== studentId)
          : [...prev.absentStudents, studentId],
      }))
    }

    const handleMarkAllAbsent = (e) => {
      const isChecked = e.target.checked
      setAttendanceData((prev) => ({
        ...prev,
        absentStudents: isChecked ? students.map((student) => student._id) : [],
      }))
    }

    const handleCommentChange = (studentId, comment) => {
      setAttendanceData((prev) => ({
        ...prev,
        comments: { ...prev.comments, [studentId]: comment },
      }))
    }

    const handleShowSubmitConfirmation = () => {
      const totalStudents = students.length
      const absentCount = attendanceData.absentStudents.length
      const presentCount = totalStudents - absentCount
      setShowSubmitConfirmation(true)
    }

    const handleSubmitAttendance = async () => {
      try {
        const headers = getAuthHeaders()
        if (!headers) return

        const allStudentIds = students.map((student) => student._id)
        const presentStudentIds = allStudentIds.filter(
          (id) => !attendanceData.absentStudents.includes(id),
        )

        const conductedClassData = {
          date: selectedAllocationDetails.date,
          branch_id: formData.branch,
          year_id: formData.year,
          division_id: formData.division,
          subject_id: selectedAllocationDetails.subject_id,
          faculty_id: selectedAllocationDetails.register_ids._id,
          batch_id: selectedAllocationDetails.batch_id,
          allocation_id: selectedAllocationDetails._id,
          category: selectedAllocationDetails.category,
          presentStudentIds,
          comments: attendanceData.comments,
          startTime: selectedAllocationDetails.startTime,
          endTime: selectedAllocationDetails.endTime,
          proctorNotes: attendanceData.proctorNotes, // This is correct
        }
        console.log('Submitting attendance data:', conductedClassData)

        const response = await axios.post('/api/conducted-classes', conductedClassData, headers)
        console.log('Attendance submission response:', response.data)

        toast.success('Attendance marked successfully')
        setShowSubmitConfirmation(false)
        setShowAttendanceForm(false)
        setSelectedAllocationDetails(null)
        setAttendanceData({
          absentStudents: [],
          comments: {},
          proctorNotes: { title: '', content: '', assignment: '' },
        })
        setStudents([])

        await fetchAllocations()
      } catch (error) {
        console.error('Attendance submission error:', {
          message: error.message,
          response: error.response?.data,
          status: error.response?.status,
        })
        toast.error(error.response?.data?.message || 'Failed to mark attendance')
      }
    }

    const SubmitConfirmationModal = () => {
      const totalStudents = students.length
      const absentCount = attendanceData.absentStudents.length
      const presentCount = totalStudents - absentCount

      return (
        <CModal visible={showSubmitConfirmation} onClose={() => setShowSubmitConfirmation(false)}>
          <CModalHeader closeButton>
            <h5>Confirm Attendance Submission</h5>
          </CModalHeader>
          <CModalBody>
            <div className="p-3">
              <h6 className="mb-4">Attendance Summary</h6>
              <div className="d-flex flex-column gap-2">
                <div className="d-flex justify-content-between">
                  <strong>Total Students:</strong>
                  <span>{totalStudents}</span>
                </div>
                <div className="d-flex justify-content-between text-success">
                  <strong>Present Students:</strong>
                  <span>{presentCount}</span>
                </div>
                <div className="d-flex justify-content-between text-danger">
                  <strong>Absent Students:</strong>
                  <span>{absentCount}</span>
                </div>
              </div>
            </div>
            <p className="mt-3 mb-0">Are you sure you want to submit this attendance?</p>
          </CModalBody>
          <CModalFooter>
            <CButton color="secondary" onClick={() => setShowSubmitConfirmation(false)}>
              Cancel
            </CButton>
            <CButton color="primary" onClick={handleSubmitAttendance}>
              Submit
            </CButton>
          </CModalFooter>
        </CModal>
      )
    }

    return (
      <CCard>
        <CCardHeader>
          <div className="d-flex justify-content-between align-items-center">
            <strong>Mark Attendance</strong>
            <CButton color="secondary" onClick={() => setShowAttendanceForm(false)}>
              Back
            </CButton>
          </div>
        </CCardHeader>
        <CCardBody>
          <div className="p-3 mb-4 rounded">
            <h5 className="mb-3">Class Details:</h5>
            <div className="row g-3">
              <div className="col-md-3">
                <strong>Date:</strong> {formatDate(selectedAllocationDetails.date)} (
                {getDayName(selectedAllocationDetails.date)})
              </div>
              <div className="col-md-3">
                <strong>Branch:</strong> {selectedAllocationDetails.branch}
              </div>
              <div className="col-md-3">
                <strong>Year:</strong> {selectedAllocationDetails.year}
              </div>
              <div className="col-md-3">
                <strong>Division:</strong> {selectedAllocationDetails.division}
              </div>
              <div className="col-md-3">
                <strong>Subject:</strong> {selectedAllocationDetails.subject_name}
              </div>
              <div className="col-md-3">
                <strong>Faculty:</strong>{' '}
                {selectedAllocationDetails.faculty_name ||
                  (selectedAllocationDetails.register_ids &&
                    (selectedAllocationDetails.register_ids.fullName ||
                      `${selectedAllocationDetails.register_ids.firstName || ''} ${selectedAllocationDetails.register_ids.surName || ''}`.trim())) ||
                  'Not Assigned'}
              </div>
              <div className="col-md-3">
                <strong>Time:</strong> {formatTime(selectedAllocationDetails.startTime)} -{' '}
                {formatTime(selectedAllocationDetails.endTime)}
              </div>
              <div className="col-md-3">
                <strong>Batch:</strong> {selectedAllocationDetails.batch_id?.name || 'All'}
              </div>
            </div>
          </div>

          <div className="mb-4 p-3 border rounded">
            <h5 className="mb-3">Proctor Notes</h5>
            <CRow className="g-3">
              <CCol md={12}>
                <CFormLabel>Title</CFormLabel>
                <input
                  type="text"
                  className="form-control"
                  value={attendanceData.proctorNotes.title}
                  onChange={(e) =>
                    setAttendanceData((prev) => ({
                      ...prev,
                      proctorNotes: { ...prev.proctorNotes, title: e.target.value },
                    }))
                  }
                  placeholder="Enter title"
                />
              </CCol>
              <CCol md={12}>
                <CFormLabel>Content</CFormLabel>
                <CFormTextarea
                  value={attendanceData.proctorNotes.content}
                  onChange={(e) =>
                    setAttendanceData((prev) => ({
                      ...prev,
                      proctorNotes: { ...prev.proctorNotes, content: e.target.value },
                    }))
                  }
                  placeholder="Enter content"
                  rows={3}
                />
              </CCol>
              <CCol md={12}>
                <CFormLabel>Assignment</CFormLabel>
                <CFormTextarea
                  value={attendanceData.proctorNotes.assignment}
                  onChange={(e) =>
                    setAttendanceData((prev) => ({
                      ...prev,
                      proctorNotes: { ...prev.proctorNotes, assignment: e.target.value },
                    }))
                  }
                  placeholder="Enter assignment details"
                  rows={3}
                />
              </CCol>
            </CRow>
          </div>

          <CTable bordered hover responsive>
            <CTableHead>
              <CTableRow className="">
                <CTableHeaderCell style={{ width: '10%' }}>Roll No</CTableHeaderCell>
                <CTableHeaderCell style={{ width: '30%' }}>Name</CTableHeaderCell>
                <CTableHeaderCell style={{ width: '10%' }} className="text-center">
                  <div className="d-flex align-items-center justify-content-center gap-2">
                    Absent
                    <CFormCheck
                      checked={
                        students.length > 0 &&
                        attendanceData.absentStudents.length === students.length
                      }
                      onChange={handleMarkAllAbsent}
                    />
                  </div>
                </CTableHeaderCell>
                <CTableHeaderCell style={{ width: '35%' }}>Comment</CTableHeaderCell>
              </CTableRow>
            </CTableHead>
            <CTableBody>
              {students.map((student) => (
                <CTableRow key={student._id}>
                  <CTableDataCell>{student.rollNumber}</CTableDataCell>
                  <CTableDataCell>{`${student.firstName} ${student.surName}`}</CTableDataCell>
                  <CTableDataCell className="text-center">
                    <CFormCheck
                      checked={attendanceData.absentStudents.includes(student._id)}
                      onChange={() => handleAbsentToggle(student._id)}
                    />
                  </CTableDataCell>
                  <CTableDataCell>
                    <CFormTextarea
                      className="form-control border-0 shadow-none hover:bg-gray-50 focus:ring-2 focus:ring-blue-500"
                      placeholder="Add comment (optional)"
                      value={attendanceData.comments[student._id] || ''}
                      onChange={(e) => handleCommentChange(student._id, e.target.value)}
                      rows={1}
                      style={{
                        minHeight: '38px',
                        resize: 'none',
                        transition: 'all 0.2s ease-in-out',
                      }}
                    />
                  </CTableDataCell>
                </CTableRow>
              ))}
            </CTableBody>
          </CTable>

          <div className="d-flex justify-content-end mt-3">
            <CButton color="primary" onClick={handleShowSubmitConfirmation}>
              Submit Attendance
            </CButton>
          </div>

          <SubmitConfirmationModal />
        </CCardBody>
      </CCard>
    )
  }

  return (
    <div className="p-4">
      {!showAttendanceForm ? (
        <>
          {/* Show search form only for admin */}
          {userRole !== 'faculty' && (
            <CCard>
              <CCardHeader>
                <strong>Search Attendance</strong>
              </CCardHeader>
              <CCardBody>
                <CForm onSubmit={handleSubmit}>
                  <CRow className="g-3">
                    <CCol md={6}>
                      <RequiredLabel>Date</RequiredLabel>
                      <input
                        type="date"
                        className="form-control"
                        name="date"
                        value={formData.date}
                        onChange={handleInputChange}
                      />
                    </CCol>

                    <CCol md={6}>
                      <RequiredLabel>Branch</RequiredLabel>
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

                    <CCol md={6}>
                      <RequiredLabel>Year</RequiredLabel>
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

                    <CCol md={6}>
                      <RequiredLabel>Division</RequiredLabel>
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
                      <CButton type="submit" color="primary" disabled={isSubmitting}>
                        {isSubmitting ? (
                          <>
                            <CSpinner size="sm" className="me-2" />
                            Searching...
                          </>
                        ) : (
                          'Search Attendance'
                        )}
                      </CButton>
                    </CCol>
                  </CRow>
                </CForm>
              </CCardBody>
            </CCard>
          )}

          {/* Show allocations table */}
          {(showResults || userRole === 'faculty') && (
            <CCard className={userRole !== 'faculty' ? 'mt-4' : ''}>
              <CCardHeader>
                <strong>
                  {userRole === 'faculty'
                    ? `Today's Classes (${formatDate(new Date())})`
                    : 'Matching Allocations'}
                </strong>
              </CCardHeader>
              <CCardBody>
                <CTable bordered hover>
                  <CTableHead>
                    <CTableRow>
                      <CTableHeaderCell>Branch</CTableHeaderCell>
                      <CTableHeaderCell>Year</CTableHeaderCell>
                      <CTableHeaderCell>Division</CTableHeaderCell>
                      <CTableHeaderCell>Subject</CTableHeaderCell>
                      <CTableHeaderCell>Faculty</CTableHeaderCell>
                      <CTableHeaderCell>Date & Day</CTableHeaderCell>
                      <CTableHeaderCell>Category</CTableHeaderCell>
                      <CTableHeaderCell>Time</CTableHeaderCell>
                      <CTableHeaderCell>Batch</CTableHeaderCell>
                      <CTableHeaderCell>Hall</CTableHeaderCell>
                      <CTableHeaderCell>Actions</CTableHeaderCell>
                    </CTableRow>
                  </CTableHead>
                  <CTableBody>
                    {allocations.length > 0 ? (
                      allocations.map((allocation) => (
                        <CTableRow key={allocation._id}>
                          <CTableDataCell>
                            {options.branches.find((b) => b._id === formData.branch)?.name || '-'}
                          </CTableDataCell>
                          <CTableDataCell>
                            {options.years.find((y) => y._id === formData.year)?.name || '-'}
                          </CTableDataCell>
                          <CTableDataCell>
                            {options.divisions.find((d) => d._id === formData.division)?.name || '-'}
                          </CTableDataCell>
                          <CTableDataCell>{allocation.subject_name}</CTableDataCell>
                          <CTableDataCell>
                            {allocation.faculty_name ||
                              (allocation.register_ids &&
                                (allocation.register_ids.fullName ||
                                  `${allocation.register_ids.firstName || ''} ${
                                    allocation.register_ids.surName || ''
                                  }`.trim())) ||
                              'Not Assigned'}
                          </CTableDataCell>
                          <CTableDataCell>
                            {formatDate(formData.date)} ({getDayName(formData.date)})
                          </CTableDataCell>
                          <CTableDataCell>{allocation.category}</CTableDataCell>
                          <CTableDataCell>
                            {formatTime(allocation.startTime)} - {formatTime(allocation.endTime)}
                          </CTableDataCell>
                          <CTableDataCell>{allocation.batch_id?.name || 'All'}</CTableDataCell>
                          <CTableDataCell>{allocation.hall}</CTableDataCell>
                          <CTableDataCell>
                            <CButton
                              color="primary"
                              size="sm"
                              onClick={() => handleMarkAttendanceClick(allocation)}
                            >
                              Mark Attendance
                            </CButton>
                          </CTableDataCell>
                        </CTableRow>
                      ))
                    ) : (
                      <CTableRow>
                        <CTableDataCell colSpan="11" className="text-center">
                          No matching allocations found
                        </CTableDataCell>
                      </CTableRow>
                    )}
                  </CTableBody>
                </CTable>
              </CCardBody>
            </CCard>
          )}
        </>
      ) : (
        <AttendanceMarkingForm />
      )}
    </div>
  )
}

export default CreateAttendence
