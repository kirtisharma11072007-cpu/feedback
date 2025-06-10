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
  CModal,
  CModalHeader,
  CModalBody,
  CModalFooter,
  CFormCheck,
  CFormTextarea,
} from '@coreui/react'
import axios from '../utils'
import { toast } from 'react-toastify'

const ViewAttendence = () => {
  const [deleteModal, setDeleteModal] = useState({ show: false, classId: null })
  const [formData, setFormData] = useState({
    date: new Date().toISOString().split('T')[0],
    branch: '',
    year: '',
    division: '',
  })
  const [students, setStudents] = useState([])
  const [attendanceData, setAttendanceData] = useState({
    absentStudents: [],
    comments: {},
    proctorNotes: { title: '', content: '', assignment: '' },
  })
  const [options, setOptions] = useState({ branches: [], years: [], divisions: [] })
  const [conductedClasses, setConductedClasses] = useState([])
  const [loading, setLoading] = useState(true)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [showAttendanceForm, setShowAttendanceForm] = useState(false)
  const [selectedClassDetails, setSelectedClassDetails] = useState(null)
  const [showSubmitConfirmation, setShowSubmitConfirmation] = useState(false)
  const [showClasses, setShowClasses] = useState(false)
  const [viewModal, setViewModal] = useState({ show: false, classData: null })
  const [viewAttendanceData, setViewAttendanceData] = useState({ present: [], absent: [] })
  const [userRole, setUserRole] = useState(localStorage.getItem('userRole'))
  const [originalAttendanceData, setOriginalAttendanceData] = useState(null)
  const [changedFields, setChangedFields] = useState({})
  const [facultyDetails, setFacultyDetails] = useState(null)

  const getAuthHeaders = () => ({
    headers: {
      Authorization: `Bearer ${localStorage.getItem('token')}`,
      'Content-Type': 'application/json',
    },
  })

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
        toast.error('Error loading form options')
      } finally {
        setLoading(false)
      }
    }
    fetchOptions()
  }, [userRole, facultyDetails])

  const handleInputChange = (e) => {
    setFormData((prev) => ({ ...prev, [e.target.name]: e.target.value }))
  }

  const fetchConductedClasses = async (showMessage = true) => {
    setIsSubmitting(true)
    setShowClasses(true)
    try {
      const selectedDate = new Date(formData.date)
      const startDate = new Date(
        Date.UTC(selectedDate.getFullYear(), selectedDate.getMonth(), selectedDate.getDate()),
      )
      const endDate = new Date(
        Date.UTC(
          selectedDate.getFullYear(),
          selectedDate.getMonth(),
          selectedDate.getDate(),
          23,
          59,
          59,
        ),
      )

      const queryParams = {
        ...(formData.branch && { branch_id: formData.branch }),
        ...(formData.year && { year_id: formData.year }),
        ...(formData.division && { division_id: formData.division }),
        startDate: startDate.toISOString(),
        endDate: endDate.toISOString(),
      }

      if (userRole === 'faculty' && facultyDetails?._id) {
        queryParams.faculty_id = facultyDetails._id
      }

      const response = await axios.get('/api/conducted-classes', {
        ...getAuthHeaders(),
        params: queryParams,
      })

      setConductedClasses(response.data)
      console.log(response.data)

      if (showMessage) {
        response.data.length === 0
          ? toast.info(
            userRole === 'faculty'
              ? 'No classes found for your schedule'
              : 'No conducted classes found for the selected criteria',
          )
          : toast.success(`Found ${response.data.length} class(es)`)
      }
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to fetch conducted classes')
      setConductedClasses([])
      setShowClasses(false)
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleDelete = async () => {
    try {
      await axios.delete(`/api/conducted-classes/${deleteModal.classId}`, getAuthHeaders())
      toast.success('Class deleted successfully')
      fetchConductedClasses()
    } catch (error) {
      toast.error('Failed to delete class')
    } finally {
      setDeleteModal({ show: false, classId: null })
    }
  }

  const handleEdit = async (classData) => {
    try {
      const headers = getAuthHeaders()
      if (!headers) return

      const response = await axios.get(
        `/api/conducted-classes/${classData._id}/attendance`,
        headers,
      )

      const { present, absent, proctorNotes } = response.data

      const originalData = {
        absentStudents: absent.map((s) => s._id),
        comments: absent.reduce((acc, s) => ({ ...acc, [s._id]: s.comment || '' }), {}),
        proctorNotes: proctorNotes || { title: '', content: '', assignment: '' },
      }
      setOriginalAttendanceData(originalData)
      setAttendanceData({
        absentStudents: [...originalData.absentStudents],
        comments: { ...originalData.comments },
        proctorNotes: { ...originalData.proctorNotes },
      })

      setChangedFields({})

      // Update the selectedClassDetails with all the necessary information
      const updatedClassDetails = {
        ...classData,
        branch: classData.branch_id?.name || 'N/A',
        year: classData.year_id?.name || 'N/A',
        division: classData.division_id?.name || 'N/A',
      }
      setSelectedClassDetails(updatedClassDetails)
      setStudents([...present, ...absent].sort((a, b) => a.rollNumber - b.rollNumber))
      setShowAttendanceForm(true)
    } catch (error) {
      console.error('Error fetching attendance details:', error)
      toast.error('Failed to fetch attendance details')
    }
  }

  const handleAbsentToggle = (studentId) => {
    setAttendanceData((prev) => {
      const wasAbsent = prev.absentStudents.includes(studentId)
      const newAbsentStudents = wasAbsent
        ? prev.absentStudents.filter((id) => id !== studentId)
        : [...prev.absentStudents, studentId]

      // Update changedFields whenever attendance status changes
      setChangedFields((prevFields) => ({
        ...prevFields,
        [studentId]: {
          ...prevFields[studentId],
          attendance: true // Mark as changed
        }
      }))

      return {
        ...prev,
        absentStudents: newAbsentStudents,
      }
    })
  }

  // Also update handleMarkAllAbsent
  const handleMarkAllAbsent = (e) => {
    const isChecked = e.target.checked
    const newAbsentStudents = isChecked ? students.map((student) => student._id) : []

    // Update changedFields for all students
    const newChangedFields = {}
    students.forEach((student) => {
      newChangedFields[student._id] = {
        ...changedFields[student._id],
        attendance: true // Mark all as changed
      }
    })
    setChangedFields(newChangedFields)

    setAttendanceData((prev) => ({
      ...prev,
      absentStudents: newAbsentStudents,
    }))
  }

  const handleCommentChange = (studentId, comment) => {
    setAttendanceData((prev) => {
      const newComments = {
        ...prev.comments,
        [studentId]: comment,
      }

      setChangedFields((prev) => ({
        ...prev,
        [studentId]: {
          ...prev[studentId],
          comment: originalAttendanceData
            ? originalAttendanceData.comments[studentId] !== comment
            : comment !== '',
        },
      }))

      return {
        ...prev,
        comments: newComments,
      }
    })
  }

  const handleShowSubmitConfirmation = () => {
    setShowSubmitConfirmation(true)
  }

  const handleUpdateAttendance = async () => {
    try {
      const headers = getAuthHeaders()
      if (!headers) return

      const payload = {
        presentStudentIds: students
          .filter((student) => !attendanceData.absentStudents.includes(student._id))
          .map((student) => student._id),
        comments: attendanceData.comments,
        changedFields,
        proctorNotes: attendanceData.proctorNotes,
      }

      await axios.put(
        `/api/conducted-classes/${selectedClassDetails._id}`,
        payload,
        headers,
      )

      toast.success('Attendance updated successfully')

      // Refresh the conducted classes list
      await fetchConductedClasses(false)

      // Reset form state
      setShowAttendanceForm(false)
      setSelectedClassDetails(null)
      setAttendanceData({
        absentStudents: [],
        comments: {},
        proctorNotes: { title: '', content: '', assignment: '' },
      })
      setStudents([])
      setChangedFields({})
      setOriginalAttendanceData(null)
      setShowSubmitConfirmation(false)

    } catch (error) {
      console.error('Error updating attendance:', error)
      toast.error(error.response?.data?.message || 'Failed to update attendance')
    }
  }

  const formatTime = (time) => {
    if (!time) return '00:00'
    const hours = time.hours?.toString().padStart(2, '0') || '00'
    const minutes = time.minutes?.toString().padStart(2, '0') || '00'
    return `${hours}:${minutes}`
  }

  const formatDate = (date) => {
    const d = new Date(date)
    const day = d.getDate().toString().padStart(2, '0')
    const month = (d.getMonth() + 1).toString().padStart(2, '0')
    const year = d.getFullYear()
    return `${day}/${month}/${year}`
  }

  const SubmitConfirmationModal = () => {
    const totalStudents = students.length
    const absentCount = attendanceData.absentStudents.length
    const presentCount = totalStudents - absentCount

    return (
      <CModal visible={showSubmitConfirmation} onClose={() => setShowSubmitConfirmation(false)}>
        <CModalHeader closeButton>
          <h5>Confirm Attendance Update</h5>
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
          <p className="mt-3 mb-0">Are you sure you want to update this attendance?</p>
        </CModalBody>
        <CModalFooter>
          <CButton color="secondary" onClick={() => setShowSubmitConfirmation(false)}>
            Cancel
          </CButton>
          <CButton color="primary" onClick={handleUpdateAttendance}>
            Update
          </CButton>
        </CModalFooter>
      </CModal>
    )
  }

  const handleView = async (classId) => {
    try {
      const response = await axios.get(
        `/api/conducted-classes/${classId}/attendance`,
        getAuthHeaders(),
      )
      setViewAttendanceData(response.data)
      setViewModal({ show: true, classData: conductedClasses.find((c) => c._id === classId) })
    } catch (error) {
      toast.error('Failed to load attendance details')
    }
  }

  const ViewAttendanceModal = () => (
    <CModal
      visible={viewModal.show}
      onClose={() => setViewModal({ show: false, classData: null })}
      size="lg"
    >
      <CModalHeader closeButton className="bg-primary text-white">
        <h5 className="mb-0">Attendance Details</h5>
      </CModalHeader>
      <CModalBody className="p-4">
        {viewModal.classData && (
          <>
            <CCard className="mb-4 border-0 shadow-sm">
              <CCardHeader className="bg">
                <h6 className="mb-0">Class Information</h6>
              </CCardHeader>
              <CCardBody>
                <CRow className="g-3">
                  <CCol md={6}>
                    <div className="d-flex align-items-center">
                      <div className="me-2">
                        <i className="fas fa-book text-primary"></i>
                      </div>
                      <div>
                        <small className="text-muted">Subject</small>
                        <div className="fw-bold">{viewModal.classData.subject_id?.name}</div>
                      </div>
                    </div>
                  </CCol>
                  <CCol md={6}>
                    <div className="d-flex align-items-center">
                      <div className="me-2">
                        <i className="fas fa-graduation-cap text-primary"></i>
                      </div>
                      <div>
                        <small className="text-muted">Branch</small>
                        <div className="fw-bold">{viewModal.classData.branch_id?.name || 'N/A'}</div>
                      </div>
                    </div>
                  </CCol>
                  <CCol md={6}>
                    <div className="d-flex align-items-center">
                      <div className="me-2">
                        <i className="fas fa-calendar-alt text-primary"></i>
                      </div>
                      <div>
                        <small className="text-muted">Year</small>
                        <div className="fw-bold">{viewModal.classData.year_id?.name || 'N/A'}</div>
                      </div>
                    </div>
                  </CCol>
                  <CCol md={6}>
                    <div className="d-flex align-items-center">
                      <div className="me-2">
                        <i className="fas fa-user text-primary"></i>
                      </div>
                      <div>
                        <small className="text-muted">Faculty</small>
                        <div className="fw-bold">
                          {(() => {
                            return (
                              viewModal.classData.faculty_name ||
                              viewModal.classData.faculty_id?.fullName ||
                              (viewModal.classData.faculty_id &&
                                `${viewModal.classData.faculty_id.firstName || ''} ${viewModal.classData.faculty_id.surName || ''}`.trim()) ||
                              viewModal.classData.faculty_id?.name ||
                              'Not Assigned'
                            )
                          })()}
                        </div>
                      </div>
                    </div>
                  </CCol>
                  <CCol md={6}>
                    <div className="d-flex align-items-center">
                      <div className="me-2">
                        <i className="fas fa-calendar text-primary"></i>
                      </div>
                      <div>
                        <small className="text-muted">Date</small>
                        <div className="fw-bold">
                          {formatDate(viewModal.classData.date)} ({new Date(viewModal.classData.date).toLocaleDateString('en-US', { weekday: 'long' })})
                        </div>
                      </div>
                    </div>
                  </CCol>
                  <CCol md={6}>
                    <div className="d-flex align-items-center">
                      <div className="me-2">
                        <i className="fas fa-clock text-primary"></i>
                      </div>
                      <div>
                        <small className="text-muted">Time</small>
                        <div className="fw-bold">
                          {formatTime(viewModal.classData.startTime)} -{' '}
                          {formatTime(viewModal.classData.endTime)}
                        </div>
                      </div>
                    </div>
                  </CCol>
                  <CCol md={6}>
                    <div className="d-flex align-items-center">
                      <div className="me-2">
                        <i className="fas fa-layer-group text-primary"></i>
                      </div>
                      <div>
                        <small className="text-muted">Batch</small>
                        <div className="fw-bold">{viewModal.classData.batch_id?.name || 'All'}</div>
                      </div>
                    </div>
                  </CCol>
                  <CCol md={6}>
                    <div className="d-flex align-items-center">
                      <div className="me-2">
                        <i className="fas fa-users text-primary"></i>
                      </div>
                      <div>
                        <small className="text-muted">Division</small>
                        <div className="fw-bold">{viewModal.classData.division_id?.name}</div>
                      </div>
                    </div>
                  </CCol>
                </CRow>
              </CCardBody>
            </CCard>

            <CCard className="border-0 shadow-sm mb-4">
              <CCardHeader className="bg-danger bg-opacity-10">
                <h6 className="mb-0 text-danger">
                  Absent Students ({viewAttendanceData.absent.length})
                </h6>
              </CCardHeader>
              <CCardBody className="p-0">
                <div className="row g-0">
                  {viewAttendanceData.absent.map((student) => (
                    <div key={student._id} className="col-md-6">
                      <div className="p-3">
                        <div className="d-flex align-items-center">
                          <div className="me-3">
                            <div className="bg-danger bg-opacity-10 rounded-circle p-2">
                              <i className="fas fa-user-slash text-danger"></i>
                            </div>
                          </div>
                          <div>
                            <div className="fw-bold">
                              {student.firstName} {student.surName} ({student.rollNumber})
                            </div>
                            {student.comment && (
                              <div className="mt-1">
                                <small className="text-danger">
                                  <i className="fas fa-comment-alt me-1"></i>
                                  {student.comment}
                                </small>
                              </div>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </CCardBody>
            </CCard>

            <CCard className="border-0 shadow-sm">
              <CCardHeader className="bg-success bg-opacity-10">
                <h6 className="mb-0 text-success">
                  Present Students ({viewAttendanceData.present.length})
                </h6>
              </CCardHeader>
              <CCardBody className="p-0">
                <div className="row g-0">
                  {viewAttendanceData.present.map((student) => (
                    <div key={student._id} className="col-md-6">
                      <div className="p-3">
                        <div className="d-flex align-items-center">
                          <div className="me-3">
                            <div className="bg-success bg-opacity-10 rounded-circle p-2">
                              <i className="fas fa-user text-success"></i>
                            </div>
                          </div>
                          <div>
                            <div className="fw-bold">
                              {student.firstName} {student.surName} ({student.rollNumber})
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </CCardBody>
            </CCard>

            {viewAttendanceData.proctorNotes && (
              <CCard className="border-0 shadow-sm mb-4">
                <CCardHeader className="bg-info bg-opacity-10">
                  <h6 className="mb-0 text-info">Proctor Notes</h6>
                </CCardHeader>
                <CCardBody>
                  <div className="row g-3">
                    <div className="col-12">
                      <strong>Title:</strong>
                      <p className="mb-3">{viewAttendanceData.proctorNotes.title || 'N/A'}</p>
                    </div>
                    <div className="col-12">
                      <strong>Content:</strong>
                      <p className="mb-3">{viewAttendanceData.proctorNotes.content || 'N/A'}</p>
                    </div>
                    <div className="col-12">
                      <strong>Assignment:</strong>
                      <p className="mb-0">{viewAttendanceData.proctorNotes.assignment || 'N/A'}</p>
                    </div>
                  </div>
                </CCardBody>
              </CCard>
            )}
          </>
        )}
      </CModalBody>
      <CModalFooter>
        <CButton color="secondary" onClick={() => setViewModal({ show: false, classData: null })}>
          Close
        </CButton>
      </CModalFooter>
    </CModal>
  )

  if (loading) {
    return (
      <div className="d-flex justify-content-center p-4">
        <CSpinner />
      </div>
    )
  }

  if (showAttendanceForm) {
    return (
      <div className="p-4">
        <CCard>
          <CCardHeader>
            <div className="d-flex justify-content-between align-items-center">
              <strong>Edit Attendance</strong>
              <CButton color="secondary" onClick={() => setShowAttendanceForm(false)}>
                Back
              </CButton>
            </div>
          </CCardHeader>
          <CCardBody>
            <div className="p-3 mb-4  rounded">
              <h5 className="mb-3">Class Details:</h5>
              <div className="row g-3">
                <div className="col-md-3">
                  <strong>Date:</strong> {formatDate(selectedClassDetails?.date)} (
                  {new Date(selectedClassDetails?.date).toLocaleDateString('en-US', {
                    weekday: 'long',
                  })}
                  )
                </div>
                <div className="col-md-3">
                  <strong>Branch:</strong> {selectedClassDetails?.branch_id?.name || 'N/A'}
                </div>
                <div className="col-md-3">
                  <strong>Year:</strong> {selectedClassDetails?.year_id?.name || 'N/A'}
                </div>
                <div className="col-md-3">
                  <strong>Division:</strong> {selectedClassDetails?.division_id?.name || 'N/A'}
                </div>
                <div className="col-md-3">
                  <strong>Subject:</strong> {selectedClassDetails?.subject_id?.name}
                </div>
                <div className="col-md-3">
                  <strong>Faculty:</strong>{' '}
                  {selectedClassDetails?.faculty_id?.fullName ||
                    selectedClassDetails?.faculty_id?.name}
                </div>
                <div className="col-md-3">
                  <strong>Time:</strong> {formatTime(selectedClassDetails?.startTime)} -{' '}
                  {formatTime(selectedClassDetails?.endTime)}
                </div>
                <div className="col-md-3">
                  <strong>Batch:</strong> {selectedClassDetails?.batch_id?.name || 'All'}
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
                    value={attendanceData.proctorNotes?.title || ''}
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
                    value={attendanceData.proctorNotes?.content || ''}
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
                    value={attendanceData.proctorNotes?.assignment || ''}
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
                        disabled={!attendanceData.absentStudents.includes(student._id)}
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
                Update Attendance
              </CButton>
            </div>

            <SubmitConfirmationModal />
          </CCardBody>
        </CCard>
      </div>
    )
  }

  return (
    <div className="p-4">
      <CCard>
        <CCardHeader>
          <strong>
            {userRole === 'faculty' ? 'Search Your Classes' : 'Search Conducted Classes'}
          </strong>
        </CCardHeader>
        <CCardBody>
          <CForm
            onSubmit={(e) => {
              e.preventDefault()
              fetchConductedClasses(true)
            }}
          >
            <CRow className="g-3">
              <CCol md={6}>
                <CFormLabel className="flex items-center gap-1">
                  Date<span className="text-danger">*</span>
                </CFormLabel>
                <input
                  type="date"
                  className="form-control"
                  name="date"
                  value={formData.date}
                  onChange={handleInputChange}
                  max="9999-12-31"
                />
              </CCol>

              <CCol md={6}>
                <CFormLabel className="flex items-center gap-1">
                  Branch<span className="text-danger">*</span>
                </CFormLabel>
                <CFormSelect
                  name="branch"
                  value={formData.branch}
                  onChange={handleInputChange}
                  required
                >
                  <option value="">Select Branch</option>
                  {options.branches.map((b) => (
                    <option key={b._id} value={b._id}>
                      {b.name}
                    </option>
                  ))}
                </CFormSelect>
              </CCol>

              <CCol md={6}>
                <CFormLabel className="flex items-center gap-1">
                  Year<span className="text-danger">*</span>
                </CFormLabel>
                <CFormSelect
                  name="year"
                  value={formData.year}
                  onChange={handleInputChange}
                  required
                >
                  <option value="">Select Year</option>
                  {options.years.map((y) => (
                    <option key={y._id} value={y._id}>
                      {y.name}
                    </option>
                  ))}
                </CFormSelect>
              </CCol>

              <CCol md={6}>
                <CFormLabel className="flex items-center gap-1">
                  Division<span className="text-danger">*</span>
                </CFormLabel>
                <CFormSelect
                  name="division"
                  value={formData.division}
                  onChange={handleInputChange}
                  required
                >
                  <option value="">Select Division</option>
                  {options.divisions.map((d) => (
                    <option key={d._id} value={d._id}>
                      {d.name}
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
                    'Search Classes'
                  )}
                </CButton>
              </CCol>
            </CRow>
          </CForm>
        </CCardBody>
      </CCard>

      {showClasses && (
        <CCard className="mt-4">
          <CCardHeader>
            <strong>
              {userRole === 'faculty' ? 'Your Classes for ' : 'Conducted Classes for '}
              {formatDate(formData.date)} (
              {new Date(formData.date).toLocaleDateString('en-US', { weekday: 'long' })})
            </strong>
          </CCardHeader>
          <CCardBody>
            <CTable bordered hover responsive>
              <CTableHead>
                <CTableRow className="">
                  <CTableHeaderCell style={{ width: '25%' }}>Subject</CTableHeaderCell>
                  <CTableHeaderCell style={{ width: '20%' }}>Faculty</CTableHeaderCell>
                  <CTableHeaderCell style={{ width: '15%' }}>Category</CTableHeaderCell>
                  <CTableHeaderCell style={{ width: '15%' }}>Time</CTableHeaderCell>
                  <CTableHeaderCell style={{ width: '10%' }}>Batch</CTableHeaderCell>
                  <CTableHeaderCell style={{ width: '15%' }}>Present/Max</CTableHeaderCell>
                  <CTableHeaderCell style={{ width: '15%' }}>Actions</CTableHeaderCell>
                </CTableRow>
              </CTableHead>
              <CTableBody>
                {conductedClasses.length > 0 ? (
                  conductedClasses.map((classData) => (
                    <CTableRow key={classData._id}>
                      <CTableDataCell>
                        <div>{classData.subject_id?.name}</div>
                        {classData.subject_id?.subject_code && (
                          <div className="small text-medium-emphasis">
                            {classData.subject_id.subject_code}
                          </div>
                        )}
                      </CTableDataCell>
                      <CTableDataCell>
                        {(() => {
                          // Debug logging
                          console.log('Faculty details:', {
                            faculty_name: classData.faculty_id?.fullName,
                            firstName: classData.faculty_id?.firstName,
                            surName: classData.faculty_id?.surName,
                            name: classData.faculty_id?.name,
                          })

                          return (
                            classData.faculty_name ||
                            classData.faculty_id?.fullName ||
                            (classData.faculty_id &&
                              `${classData.faculty_id.firstName || ''} ${classData.faculty_id.surName || ''}`.trim()) ||
                            classData.faculty_id?.name ||
                            'Not Assigned'
                          )
                        })()}
                      </CTableDataCell>
                      <CTableDataCell>
                        <span
                          className={`badge bg-${classData.category === 'Theory' ? 'info' : 'warning'}`}
                        >
                          {classData.category}
                        </span>
                      </CTableDataCell>
                      <CTableDataCell>
                        {`${classData.startTime?.hours?.toString().padStart(2, '0') || '00'}:${classData.startTime?.minutes?.toString().padStart(2, '0') || '00'
                          } - ${classData.endTime?.hours?.toString().padStart(2, '0') || '00'}:${classData.endTime?.minutes?.toString().padStart(2, '0') || '00'
                          }`}
                      </CTableDataCell>
                      <CTableDataCell>{classData.batch_id?.name || 'All'}</CTableDataCell>
                      <CTableDataCell>
                        <div>
                          <span className="text-success">{classData.presentCount}</span>
                          <span>/</span>
                          <span>{classData.maxStudents}</span>
                        </div>
                      </CTableDataCell>
                      <CTableDataCell>
                        <div className="d-flex gap-2">
                          <CButton
                            color="primary"
                            size="sm"
                            onClick={() => handleView(classData._id)}
                          >
                            View
                          </CButton>
                          <CButton color="success" size="sm" onClick={() => handleEdit(classData)}>
                            Edit
                          </CButton>
                          <CButton
                            color="danger"
                            size="sm"
                            onClick={() => setDeleteModal({ show: true, classId: classData._id })}
                          >
                            Delete
                          </CButton>
                        </div>
                      </CTableDataCell>
                    </CTableRow>
                  ))
                ) : (
                  <CTableRow>
                    <CTableDataCell colSpan="8" className="text-center">
                      No conducted classes found
                    </CTableDataCell>
                  </CTableRow>
                )}
              </CTableBody>
            </CTable>
          </CCardBody>
        </CCard>
      )}

      <CModal
        visible={deleteModal.show}
        onClose={() => setDeleteModal({ show: false, classId: null })}
      >
        <CModalHeader closeButton>
          <h5>Confirm Delete</h5>
        </CModalHeader>
        <CModalBody>
          Are you sure you want to delete this class? This action cannot be undone.
        </CModalBody>
        <CModalFooter>
          <CButton color="secondary" onClick={() => setDeleteModal({ show: false, classId: null })}>
            Cancel
          </CButton>
          <CButton color="danger" onClick={handleDelete}>
            Delete
          </CButton>
        </CModalFooter>
      </CModal>

      <ViewAttendanceModal />
    </div>
  )
}

export default ViewAttendence
