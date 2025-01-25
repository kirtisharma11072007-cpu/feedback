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
  CAlert,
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

const CreateAttendence = () => {
  const [formData, setFormData] = useState({
    date: new Date().toISOString().split('T')[0],
    branch: '',
    year: '',
    division: '',
  })

  const [options, setOptions] = useState({
    branches: [],
    years: [],
    divisions: [],
  })

  const [allocations, setAllocations] = useState([])
  const [showResults, setShowResults] = useState(false)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [showConfirmation, setShowConfirmation] = useState(false)
  const [selectedAllocation, setSelectedAllocation] = useState(null)
  const [showAttendanceForm, setShowAttendanceForm] = useState(false)
  const [students, setStudents] = useState([])
  const [attendanceData, setAttendanceData] = useState({
    absentStudents: [],
    comments: {},
  })
  const [selectedAllocationDetails, setSelectedAllocationDetails] = useState(null)
  const [showSubmitConfirmation, setShowSubmitConfirmation] = useState(false)

  const getAuthHeaders = () => {
    const token = localStorage.getItem('token')
    if (!token) {
      toast.error('Authentication token missing. Please login again.')
      return null
    }
    return {
      headers: {
        'x-auth-token': token,
        'Content-Type': 'application/json',
      },
    }
  }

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
        console.error('Error fetching options:', error)
        setError('Failed to load form options')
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

  const fetchAllocations = async () => {
    setIsSubmitting(true)
    setError(null)

    try {
      const headers = getAuthHeaders()
      if (!headers) return

      const queryParams = {
        branch_id: formData.branch,
        year_id: formData.year,
        division_id: formData.division,
        date: formData.date,
      }

      const response = await axios.get('http://localhost:5000/api/attendance/allocations', {
        ...headers,
        params: queryParams,
      })

      if (!Array.isArray(response.data)) {
        throw new Error('Invalid response format from server')
      }

      // Set allocations data regardless of length
      setAllocations(response.data)
      setShowResults(true)

      // Only show toast on search, not on refresh after marking attendance
      if (!showAttendanceForm) {
        if (response.data.length === 0) {
          setError('No allocations found for the selected criteria')
          toast.info('No allocations found for the selected criteria')
        } else {
          toast.success(
            `Found ${response.data.length} allocation${response.data.length > 1 ? 's' : ''}`,
          )
        }
      }
    } catch (error) {
      console.error('Error details:', error)
      const errorMessage =
        error.response?.data?.message || error.message || 'Failed to search allocations'
      setError(errorMessage)
      toast.error(errorMessage)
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

  const RequiredLabel = ({ children }) => (
    <CFormLabel className="flex items-center gap-1">
      {children}
      <span className="text-danger">*</span>
    </CFormLabel>
  )

  const handleMarkAttendanceClick = async (allocation) => {
    try {
      const headers = getAuthHeaders()
      if (!headers) return

      const response = await axios.get('http://localhost:5000/api/attendance/students', {
        ...headers,
        params: {
          branch_id: formData.branch,
          year_id: formData.year,
          division_id: formData.division,
          subject_id: allocation.subject_id,
          batch_id: allocation.batch_id || undefined,
        },
      })

      setStudents(response.data)
      setSelectedAllocation(allocation)
      setSelectedAllocationDetails({
        ...allocation,
        branch: options.branches.find((b) => b._id === formData.branch)?.name,
        year: options.years.find((y) => y._id === formData.year)?.name,
        division: options.divisions.find((d) => d._id === formData.division)?.name,
        date: formData.date,
      })
      setShowConfirmation(true)
    } catch (error) {
      console.error('Error fetching students:', error)
      toast.error('Failed to fetch students')
    }
  }

  const ConfirmationModal = () => (
    <CModal visible={showConfirmation} onClose={() => setShowConfirmation(false)}>
      <CModalHeader closeButton>Confirm Attendance Marking</CModalHeader>
      <CModalBody>Are you sure you want to mark attendance for this class?</CModalBody>
      <CModalFooter>
        <CButton color="secondary" onClick={() => setShowConfirmation(false)}>
          Cancel
        </CButton>
        <CButton
          color="primary"
          onClick={() => {
            setShowConfirmation(false)
            setShowAttendanceForm(true)
            // Sort students by roll number
            const sortedStudents = [...students].sort((a, b) => a.rollNo - b.rollNo)
            setStudents(sortedStudents)
          }}
        >
          Proceed
        </CButton>
      </CModalFooter>
    </CModal>
  )

  const handleConfirmAttendance = async () => {
    try {
      toast.success('Attendance marked successfully')
    } catch (error) {
      toast.error('Failed to mark attendance')
    } finally {
      setShowConfirmation(false)
      setSelectedAllocation(null)
    }
  }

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
          subject_id: selectedAllocation.subject_id,
          faculty_id: selectedAllocation.register_ids._id,
          batch_id: selectedAllocation.batch_id,
          allocation_id: selectedAllocation._id,
          category: selectedAllocation.category,
          presentStudentIds,
          comments: attendanceData.comments,
          startTime: selectedAllocation.startTime,
          endTime: selectedAllocation.endTime,
        }

        await axios.post('http://localhost:5000/api/conducted-classes', conductedClassData, headers)

        toast.success('Attendance marked successfully')
        setShowSubmitConfirmation(false)
        setShowAttendanceForm(false)
        setSelectedAllocation(null)
        setSelectedAllocationDetails(null)
        setAttendanceData({ absentStudents: [], comments: {} })
        setStudents([])

        await fetchAllocations()
      } catch (error) {
        console.error('Error submitting attendance:', error)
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
          <div className="bg-light p-3 mb-4 rounded">
            <h5 className="mb-3">Class Details:</h5>
            <div className="row g-3">
              <div className="col-md-3">
                <strong>Date:</strong> {selectedAllocationDetails.date} (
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
                <strong>Faculty:</strong> {selectedAllocationDetails.register_ids?.name}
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

          <CTable bordered hover responsive>
            <CTableHead>
              <CTableRow className="bg-light">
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
      <ConfirmationModal />
      {!showAttendanceForm ? (
        <>
          <CCard>
            <CCardHeader>
              <strong>Search Attendance</strong>
            </CCardHeader>
            <CCardBody>
              {error && <CAlert color="danger">{error}</CAlert>}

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

          {showResults && (
            <CCard className="mt-4">
              <CCardHeader>
                <strong>Matching Allocations</strong>
              </CCardHeader>
              <CCardBody>
                <CTable bordered hover>
                  <CTableHead>
                    <CTableRow>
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
                          <CTableDataCell>{allocation.subject_name}</CTableDataCell>
                          <CTableDataCell>
                            {allocation.register_ids?.name || 'Not Assigned'}
                          </CTableDataCell>
                          <CTableDataCell>
                            {formData.date} ({getDayName(formData.date)})
                          </CTableDataCell>
                          <CTableDataCell>{allocation.category}</CTableDataCell>
                          <CTableDataCell>
                            {formatTime(allocation.startTime)} - {formatTime(allocation.endTime)}
                          </CTableDataCell>
                          <CTableDataCell>{allocation.batch_id?.name}</CTableDataCell>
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
                        <CTableDataCell colSpan="8" className="text-center">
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
