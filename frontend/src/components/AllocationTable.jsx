import React, { useState, useEffect } from 'react'
import PropTypes from 'prop-types'
import axios from 'axios'
import { useNavigate } from 'react-router-dom'
import {
  CTable,
  CTableHead,
  CTableBody,
  CTableRow,
  CTableHeaderCell,
  CTableDataCell,
  CButton,
  CSpinner,
  CAlert,
  CModal,
  CModalHeader,
  CModalBody,
  CModalFooter,
  CForm,
  CRow,
  CFormSelect,
  CCol,
  CFormLabel,
  CFormFloating,
  CFormInput,
  CCard,
  CCardHeader,
  CCardBody,
} from '@coreui/react'
import { toast } from 'react-toastify'
import ExportButtons from './ExportButtons'

const AllocationTable = () => {
  // 1. Group all useState hooks together at the top
  const [allocations, setAllocations] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [deleteModal, setDeleteModal] = useState({ show: false, id: null })
  const [editModal, setEditModal] = useState({ show: false, allocation: null })
  const [editFormData, setEditFormData] = useState({
    branch: '',
    subject: '',
    registers: [],
    batch: '',
    division: '',
    year: '',
    day: '',
    startTime: { hours: '00', minutes: '00' },
    endTime: { hours: '00', minutes: '00' },
    maxClasses: '',
    hall: '',
    category: 'Theory',
  })
  const [options, setOptions] = useState({
    branches: [],
    subjects: [],
    faculties: [],
    batches: [],
    divisions: [],
    years: [],
  })
  const [institution, setInstitution] = useState(null)
  const [userRole, setUserRole] = useState(localStorage.getItem('userRole'))
  const [studentDetails, setStudentDetails] = useState(null)
  const [viewType, setViewType] = useState('list')
  const [searchFilters, setSearchFilters] = useState({
    year: '',
    division: '',
    facultyId: '',
    branch: '',
  })
  const [hasSearched, setHasSearched] = useState(false)
  const [editFilteredSubjects, setEditFilteredSubjects] = useState([])
  const [filterData, setFilterData] = useState({
    branch: '',
    division: '',
    faculty: '',
  })

  const navigate = useNavigate()

  const getAuthHeaders = () => {
    const token = localStorage.getItem('token')
    if (!token) {
      throw new Error('No authentication token found')
    }
    return {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    }
  }

  const fetchAllocations = async () => {
    try {
      setLoading(true)
      setError(null)

      const token = localStorage.getItem('token')
      const currentUserRole = localStorage.getItem('userRole')
      const userId = localStorage.getItem('adminId')

      if (!token || !currentUserRole) {
        throw new Error('Authentication required')
      }

      let response
      let queryParams = new URLSearchParams()

      if (currentUserRole === 'admin') {
        if (searchFilters.branch) queryParams.append('branch_id', searchFilters.branch)
        if (searchFilters.year) queryParams.append('year_id', searchFilters.year)
        if (searchFilters.division) queryParams.append('division_id', searchFilters.division)
        if (searchFilters.facultyId) queryParams.append('faculty_id', searchFilters.facultyId)
      }

      if (currentUserRole === 'student') {
        const studentResponse = await axios.get(`/api/allocations/student/${userId}`, {
          headers: { Authorization: `Bearer ${token}` },
        })

        const studentDetails = studentResponse.data
        const queryParams = new URLSearchParams({
          branch_id: studentDetails.branch_id?._id,
          year_id: studentDetails.year_id?._id,
          division_id: studentDetails.division_id?._id,
          ...(studentDetails.batch_id && { batch_id: studentDetails.batch_id?._id }),
        }).toString()

        response = await axios.get(`/api/allocations?${queryParams}`, {
          headers: { Authorization: `Bearer ${token}` },
        })
      } else if (currentUserRole === 'faculty') {
        response = await axios.get(`/api/allocations?register_ids=${userId}`, {
          headers: { Authorization: `Bearer ${token}` },
        })
      } else {
        // For admin, include filter parameters
        if (searchFilters.year) queryParams.append('year_id', searchFilters.year)
        if (searchFilters.division) queryParams.append('division_id', searchFilters.division)
        if (searchFilters.facultyId) queryParams.append('register_ids', searchFilters.facultyId)

        response = await axios.get(`/api/allocations?${queryParams.toString()}`, {
          headers: { Authorization: `Bearer ${token}` },
        })
      }

      if (!response.data) {
        throw new Error('No data received from server')
      }

      setAllocations(Array.isArray(response.data) ? response.data : [])
      setLoading(false)
    } catch (error) {
      console.error('Error fetching allocations:', error)
      setLoading(false)

      if (error.response?.status === 401) {
        toast.error('Please login to continue')
        navigate('/login')
      } else {
        const userRole = localStorage.getItem('userRole')
        if ((userRole === 'student' || userRole === 'faculty') && error.response?.status === 404) {
          setAllocations([])
          return
        }

        setError(error.response?.data?.message || error.message || 'Failed to load allocations.')
        toast.error('Error loading allocations')
      }
    }
  }

  const fetchOptions = async () => {
    try {
      const [branchRes, subjectRes, teacherRes, batchRes, divisionRes, yearRes] = await Promise.all(
        [
          axios.get('/api/branches', getAuthHeaders()),
          axios.get('/api/subjects', getAuthHeaders()),
          axios.get('/api/faculty', getAuthHeaders()),
          axios.get('/api/batches', getAuthHeaders()),
          axios.get('/api/divisions', getAuthHeaders()),
          axios.get('/api/years', getAuthHeaders()),
        ],
      )

      setOptions({
        branches: branchRes.data.map((item) => ({ value: item._id, label: item.name })),
        subjects: subjectRes.data.map((item) => ({
          value: item._id,
          label: item.name,
          original: item, // Store the complete subject data
        })),
        faculties: teacherRes.data.map((item) => ({
          value: item._id,
          label: item.fullName || `${item.firstName} ${item.surName}`.trim(),
        })),
        batches: batchRes.data.map((item) => ({ value: item._id, label: item.name })),
        divisions: divisionRes.data.map((item) => ({ value: item._id, label: item.name })),
        years: yearRes.data.map((item) => ({ value: item._id, label: item.name })),
      })
    } catch (error) {
      console.error('Error fetching options:', error)
      toast.error('Error loading form options')
    }
  }

  useEffect(() => {
    const initialize = async () => {
      const role = localStorage.getItem('userRole')
      const token = localStorage.getItem('token')
      setUserRole(role)

      if (!token || !role) {
        navigate('/login')
        return
      }

      try {
        await Promise.all(
          [
            fetchAllocations(),
            fetchOptions(),
            fetchInstitutionData(),
            role === 'student' && fetchStudentDetails(),
          ].filter(Boolean),
        )
      } catch (error) {
        console.error('Initialization error:', error)
        if (error.response?.status === 401) {
          navigate('/login')
        }
      }
    }

    initialize()
  }, [navigate]) // Only include stable dependencies

  // 3. Move edit form data effect outside of render
  useEffect(() => {
    if (editFormData.branch && options.subjects.length > 0) {
      const subjectsForBranch = options.subjects.filter((subject) => {
        const subjectData = subject.original || {}
        return subjectData.branch?.some((b) => b._id === editFormData.branch)
      })
      setEditFilteredSubjects(subjectsForBranch)

      if (
        editFormData.subject &&
        !subjectsForBranch.some((s) => s.value === editFormData.subject)
      ) {
        setEditFormData((prev) => ({ ...prev, subject: '' }))
      }
    } else {
      setEditFilteredSubjects([])
    }
  }, [editFormData.branch, editFormData.subject, options.subjects])

  // 4. Extract fetch functions to be called from effects
  const fetchInstitutionData = async () => {
    try {
      const headers = getAuthHeaders()
      const response = await axios.get('/api/institution', headers)
      if (response.data) {
        setInstitution(response.data)
      }
    } catch (error) {
      console.error('Error fetching institution:', error)
    }
  }

  const fetchStudentDetails = async () => {
    try {
      const token = localStorage.getItem('token')
      const userId = localStorage.getItem('adminId')

      if (!token || !userId) {
        throw new Error('Authentication required')
      }

      const response = await axios.get(`/api/allocations/student/${userId}`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      })

      if (response.data) {
        setStudentDetails(response.data)
      }
    } catch (error) {
      console.error('Error fetching student details:', error)
    }
  }

  const handleEdit = (allocation) => {
    if (options.branches.length === 0) {
      fetchOptions()
    }

    setEditFormData({
      branch: allocation.branch_id?._id || '',
      subject: allocation.subject_id?._id || '',
      registers: allocation.register_ids?._id || '',
      batch: allocation.batch_id?._id || '',
      division: allocation.division_id?._id || '',
      year: allocation.year_id?._id || '',
      day: allocation.day || '',
      category: allocation.category || 'Theory',
      startTime: {
        hours: allocation.startTime?.hours?.toString().padStart(2, '0') || '00',
        minutes: allocation.startTime?.minutes?.toString().padStart(2, '0') || '00',
      },
      endTime: {
        hours: allocation.endTime?.hours?.toString().padStart(2, '0') || '00',
        minutes: allocation.endTime?.minutes?.toString().padStart(2, '0') || '00',
      },
      maxClasses: allocation.maxClasses || '',
      hall: allocation.hall || '',
    })
    setEditModal({ show: true, allocation })
  }

  const handleUpdate = async () => {
    try {
      const selectedSubject = options.subjects.find((sub) => sub.value === editFormData.subject)
      if (!selectedSubject) {
        throw new Error('Please select a subject')
      }

      const teacherId = Array.isArray(editFormData.registers)
        ? editFormData.registers[0]
        : editFormData.registers

      if (!teacherId) {
        throw new Error('Please select a faculty member')
      }

      const payload = {
        branch_id: editFormData.branch || undefined,
        subject_id: editFormData.subject || undefined,
        register_ids: teacherId,
        subject_name: selectedSubject.label,
        category: editFormData.category || 'Theory',
        division_id: editFormData.division || undefined,
        year_id: editFormData.year || undefined,
        ...(editFormData.batch && { batch_id: editFormData.batch }),
        ...(editFormData.day && { day: editFormData.day }),
        ...(editFormData.startTime?.hours && {
          startTime: {
            hours: parseInt(editFormData.startTime.hours),
            minutes: parseInt(editFormData.startTime.minutes),
          },
        }),
        ...(editFormData.endTime?.hours && {
          endTime: {
            hours: parseInt(editFormData.endTime.hours),
            minutes: parseInt(editFormData.endTime.minutes),
          },
        }),
        ...(editFormData.maxClasses && { maxClasses: parseInt(editFormData.maxClasses) }),
        ...(editFormData.hall && { hall: editFormData.hall }),
      }

      Object.keys(payload).forEach(
        (key) => (payload[key] === '' || payload[key] === undefined) && delete payload[key],
      )

      const response = await axios.put(
        `/api/allocations/${editModal.allocation._id}`,
        payload,
        getAuthHeaders(),
      )

      if (response.data) {
        toast.success('Allocation updated successfully')
        setEditModal({ show: false, allocation: null })
        fetchAllocations()
      } else {
        throw new Error('Failed to update allocation')
      }
    } catch (error) {
      console.error('Update error:', error)
      toast.error(error.response?.data?.message || error.message || 'Failed to update allocation')
    }
  }

  const handleDelete = async (id) => {
    try {
      await axios.delete(`/api/allocations/${id}`, getAuthHeaders())
      toast.success('Allocation deleted successfully')
      setDeleteModal({ show: false, id: null })
      fetchAllocations()
    } catch (error) {
      console.error('Error deleting allocation:', error)
      if (error.response?.status === 401) {
        toast.error('Please login to continue')
        navigate('/login')
      } else {
        toast.error(error.response?.data?.message || 'Failed to delete allocation')
      }
    }
  }

  const renderCell = (data) => {
    if (!data) return '-'

    if (typeof data === 'object') {
      if (data.displayName) return data.displayName

      if (data.fullName) return data.fullName
      if (data.firstName || data.surName)
        return `${data.firstName || ''} ${data.surName || ''}`.trim()
      if (data.name) return data.name

      if (data.name) return data.name
    }

    return data.toString() || '-'
  }

  const prepareExcelData = () => {
    const institution = JSON.parse(localStorage.getItem('institution') || '{}')
    const headers = [
      [institution?.college_name || ''],
      [institution?.college_address || ''],
      [
        'Branch',
        'Subject',
        'Category',
        'Faculty',
        'Batch',
        'Division',
        'Year',
        'Day',
        'Time',
        'Hall',
        'Max Classes',
      ],
    ]

    const data = allocations.map((allocation) => [
      allocation.branch_id?.name,
      allocation.subject_name,
      allocation.category,
      Array.isArray(allocation.register_ids)
        ? allocation.register_ids.map((t) => t.name).join(', ')
        : 'No teachers assigned',
      allocation.batch_id?.name,
      allocation.division_id?.name,
      allocation.year_id?.name,
      allocation.day,
      `${allocation.startTime.hours.toString().padStart(2, '0')}:${allocation.startTime.minutes.toString().padStart(2, '0')} - ${allocation.endTime.hours.toString().padStart(2, '0')}:${allocation.endTime.minutes.toString().padStart(2, '0')}`,
      allocation.hall,
      allocation.maxClasses,
    ])

    return [...headers, ...data]
  }

  const canEditAllocation = (allocation) => {
    if (!allocation) return false

    const userId = localStorage.getItem('adminId')
    return userRole === 'admin'
  }

  const organizeAllocationsByTimeAndDay = (allocations) => {
    const timeSlots = new Set()
    const allocationMap = new Map()

    allocations.forEach((allocation) => {
      if (allocation.startTime && allocation.endTime) {
        const timeSlot = `${allocation.startTime.hours.toString().padStart(2, '0')}:${allocation.startTime.minutes.toString().padStart(2, '0')} - ${allocation.endTime.hours.toString().padStart(2, '0')}:${allocation.endTime.minutes.toString().padStart(2, '0')}`
        timeSlots.add(timeSlot)

        if (!allocationMap.has(timeSlot)) {
          allocationMap.set(timeSlot, {
            Monday: [],
            Tuesday: [],
            Wednesday: [],
            Thursday: [],
            Friday: [],
            Saturday: [],
            Sunday: [],
          })
        }

        if (allocation.day) {
          allocationMap.get(timeSlot)[allocation.day].push(allocation)
        }
      }
    })

    return {
      timeSlots: Array.from(timeSlots).sort(),
      allocationMap,
    }
  }

  const renderTimetableView = (allocations) => {
    const { timeSlots, allocationMap } = organizeAllocationsByTimeAndDay(allocations)

    const renderAllocationCell = (allocation) => {
      return (
        <div key={allocation._id} className="p-2 mb-1 border rounded bg-light">
          <div className="fw-bold text-primary">{allocation.subject_name}</div>
          <div className="text-muted small">
            <span className="badge bg-secondary me-1">{allocation.category}</span>

            <span className="badge bg-info me-1">
             {allocation.branch_id?.name} | Div- {allocation.division_id?.name} | {allocation.year_id?.name}
            </span>
             {allocation.batch_id?.name && (
              <span className="badge bg-light text-dark me-1">Batch-{allocation.batch_id.name}</span>
            )}
          </div>
          <div className="text-muted small mt-1">
            <i className="fas fa-user-tie me-1"></i>
            {Array.isArray(allocation.register_ids)
              ? allocation.register_ids.map((t) => t.displayName || t.name).join(', ')
              : allocation.register_ids?.displayName ||
                allocation.register_ids?.name ||
                ''}
          </div>
          {allocation.hall && (
            <div className="text-muted small">
              <i className="fas fa-door-open me-1"></i>
              {allocation.hall}
            </div>
          )}
        </div>
      )
    }

    return (
      <div className="table-responsive">
        <CCard>
          <CCardHeader>
            <div className="text-center mb-2">
              <h5 className="mb-1 fw-bold text-primary">{institution?.college_name}</h5>
              <p className="small text-muted mb-2">{institution?.college_address}</p>
              <h6 className="mb-0 fw-bold">WEEKLY TIMETABLE</h6>
            </div>
          </CCardHeader>
          <CCardBody className="p-0">
            <CTable hover bordered className="timetable-view mb-0">
              <CTableHead>
                <CTableRow className="bg-light">
                  <CTableHeaderCell className="text-center align-middle" style={{ width: '120px' }}>
                    Time
                  </CTableHeaderCell>
                  {['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'].map(
                    (day) => (
                      <CTableHeaderCell key={day} className="text-center align-middle">
                        <div className="fw-bold">{day}</div>
                      </CTableHeaderCell>
                    ),
                  )}
                </CTableRow>
              </CTableHead>
              <CTableBody>
                {timeSlots.map((timeSlot) => (
                  <CTableRow key={timeSlot}>
                    <CTableDataCell className="text-center align-middle bg-light fw-bold">
                      {timeSlot}
                    </CTableDataCell>
                    {['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'].map(
                      (day) => (
                        <CTableDataCell
                          key={day}
                          className={`align-top ${allocationMap.get(timeSlot)[day].length ? 'p-2' : ''}`}
                        >
                          {allocationMap
                            .get(timeSlot)
                            [day].map((allocation) => renderAllocationCell(allocation))}
                        </CTableDataCell>
                      ),
                    )}
                  </CTableRow>
                ))}
              </CTableBody>
            </CTable>
          </CCardBody>
        </CCard>
      </div>
    )
  }

  // Add this CSS class to your stylesheet
  const styles = `
.timetable-view {
  border-collapse: collapse;
  min-width: 1200px;
}

.timetable-view th,
.timetable-view td {
  border: 1px solid #dee2e6;
}

.timetable-view th {
  background-color: #f8f9fa;
}

.timetable-view .badge {
  font-weight: normal;
}

.timetable-view .allocation-cell {
  transition: all 0.2s ease-in-out;
}

.timetable-view .allocation-cell:hover {
  transform: scale(1.02);
}
`

  const handleSubmit = (e) => {
    e.preventDefault()
    fetchAllocations()
  }

  const renderFilterForm = () => {
    if (userRole !== 'admin') return null

    return (
      <form onSubmit={handleSubmit} className="mb-4">
        <div className="row g-3">
          <div className="col-md-3">
            <CFormFloating>
              <CFormSelect
                id="branch"
                value={filterData.branch}
                onChange={(e) => setFilterData((prev) => ({ ...prev, branch: e.target.value }))}
              >
                <option value="">Select Branch</option>
                {options.branches.map((branch) => (
                  <option key={branch.value} value={branch.value}>
                    {branch.label}
                  </option>
                ))}
              </CFormSelect>
              <CFormLabel>Branch</CFormLabel>
            </CFormFloating>
          </div>
          <div className="col-md-3">
            <CFormFloating>
              <CFormSelect
                id="division"
                value={filterData.division}
                onChange={(e) => setFilterData((prev) => ({ ...prev, division: e.target.value }))}
                disabled={!filterData.branch}
              >
                <option value="">Select Division</option>
                {options.divisions.map((division) => (
                  <option key={division.value} value={division.value}>
                    {division.label}
                  </option>
                ))}
              </CFormSelect>
              <CFormLabel>Division</CFormLabel>
            </CFormFloating>
          </div>
          <div className="col-md-3">
            <CFormFloating>
              <CFormSelect
                id="faculty"
                value={filterData.faculty}
                onChange={(e) => setFilterData((prev) => ({ ...prev, faculty: e.target.value }))}
              >
                <option value="">Select Faculty</option>
                {options.faculties.map((faculty) => (
                  <option key={faculty.value} value={faculty.value}>
                    {faculty.label}
                  </option>
                ))}
              </CFormSelect>
              <CFormLabel>Faculty</CFormLabel>
            </CFormFloating>
          </div>
          <div className="col-md-3 d-flex align-items-end">
            <CButton type="submit" color="primary" className="w-100">
              Apply Filters
            </CButton>
          </div>
        </div>
      </form>
    )
  }

  const handleSearch = (e) => {
    e.preventDefault()

    // Validate division is selected when year is selected
    if (searchFilters.year && !searchFilters.division) {
      toast.error('Please select a division when class is selected')
      return
    }

    setHasSearched(true)
    fetchAllocations()
  }

  if (loading) {
    return (
      <div className="text-center p-5">
        <CSpinner color="primary" />
        <p className="mt-2">Loading allocations...</p>
      </div>
    )
  }

  if (error) {
    return (
      <CAlert color="danger" className="m-3">
        <h4>Error Loading Allocations</h4>
        <p>{error}</p>
        <CButton color="danger" variant="outline" onClick={fetchAllocations}>
          Retry
        </CButton>
      </CAlert>
    )
  }

  const days = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']
  const hours = Array.from({ length: 24 }, (_, i) => i.toString().padStart(2, '0'))
  const minutes = Array.from({ length: 60 }, (_, i) => i.toString().padStart(2, '0'))

  const RequiredLabel = ({ children }) => (
    <CFormLabel className="flex items-center gap-1">
      {children}
      <span className="text-red-500 text-xs">*</span>
    </CFormLabel>
  )

  RequiredLabel.propTypes = {
    children: PropTypes.node.isRequired,
  }

  return (
    <div className="p-4">
      <h4 className="mb-4">Allocations</h4>

      {userRole === 'admin' && (
        <CCard className="mb-4">
          <CCardHeader>
            <strong>Search Filters</strong>
          </CCardHeader>
          <CCardBody>
            <CForm onSubmit={handleSearch}>
              <CRow className="g-3">
                <CCol md={3}>
                  <CFormSelect
                    value={searchFilters.branch}
                    onChange={(e) => {
                      setSearchFilters((prev) => ({ ...prev, branch: e.target.value }))
                      setHasSearched(false)
                    }}
                  >
                    <option value="">Select Branch</option>
                    {options.branches.map((branch) => (
                      <option key={branch.value} value={branch.value}>
                        {branch.label}
                      </option>
                    ))}
                  </CFormSelect>
                </CCol>

                <CCol md={3}>
                  <CFormSelect
                    value={searchFilters.year}
                    onChange={(e) => {
                      setSearchFilters((prev) => ({ ...prev, year: e.target.value, division: '' }))
                      setHasSearched(false)
                    }}
                  >
                    <option value="">Select Year</option>
                    {options.years.map((year) => (
                      <option key={year.value} value={year.value}>
                        {year.label}
                      </option>
                    ))}
                  </CFormSelect>
                </CCol>

                <CCol md={3}>
                  <CFormSelect
                    value={searchFilters.division}
                    onChange={(e) => {
                      setSearchFilters((prev) => ({ ...prev, division: e.target.value }))
                      setHasSearched(false)
                    }}
                    disabled={!searchFilters.year}
                  >
                    <option value="">Select Division {searchFilters.year && '*'}</option>
                    {options.divisions.map((div) => (
                      <option key={div.value} value={div.value}>
                        {div.label}
                      </option>
                    ))}
                  </CFormSelect>
                </CCol>

                <CCol md={3}>
                  <CFormSelect
                    value={searchFilters.facultyId}
                    onChange={(e) => {
                      setSearchFilters((prev) => ({ ...prev, facultyId: e.target.value }))
                      setHasSearched(false)
                    }}
                  >
                    <option value="">Select Faculty</option>
                    {options.faculties.map((faculty) => (
                      <option key={faculty.value} value={faculty.value}>
                        {faculty.label}
                      </option>
                    ))}
                  </CFormSelect>
                </CCol>

                <CCol xs={12}>
                  <CButton type="submit" color="primary">
                    Search
                  </CButton>
                </CCol>
              </CRow>
            </CForm>
          </CCardBody>
        </CCard>
      )}

      {(hasSearched || userRole !== 'admin') && (
        <CCard>
          <CCardHeader className="d-flex justify-content-between align-items-center">
            <strong>Allocation List</strong>
            <div className="d-flex gap-2">
              <CButton
                color={viewType === 'list' ? 'primary' : 'secondary'}
                onClick={() => setViewType('list')}
                size="sm"
              >
                List View
              </CButton>
              <CButton
                color={viewType === 'timetable' ? 'primary' : 'secondary'}
                onClick={() => setViewType('timetable')}
                size="sm"
              >
                Timetable View
              </CButton>
              {userRole === 'admin' && (
                <ExportButtons
                  elementId="allocation-table"
                  filename="allocations"
                  excelData={prepareExcelData()}
                  institution={institution}
                  reportTitle="ALLOCATIONS REPORT"
                />
              )}
            </div>
          </CCardHeader>

          {viewType === 'timetable' ? (
            renderTimetableView(allocations)
          ) : (
            <div id="allocation-table">
              <div className="mb-4  p-3 rounded">
                <div className="text-center">
                  <h5 className="mb-1 fw-bold text-primary">{institution?.college_name}</h5>
                  <p className="small text-muted mb-3">{institution?.college_address}</p>
                  <h3 className="mb-1 fw-bold small text-bold">ALLOCATIONS REPORT</h3>
                </div>
              </div>
              <div className="table-responsive">
                <CTable hover bordered>
                  <CTableHead>
                    <CTableRow>
                      <CTableHeaderCell>Branch</CTableHeaderCell>
                      <CTableHeaderCell>Subject</CTableHeaderCell>
                      <CTableHeaderCell>Category</CTableHeaderCell>
                      <CTableHeaderCell>Faculty</CTableHeaderCell>
                      <CTableHeaderCell>Batch</CTableHeaderCell>
                      <CTableHeaderCell>Division</CTableHeaderCell>
                      <CTableHeaderCell>Year</CTableHeaderCell>
                      <CTableHeaderCell>Day</CTableHeaderCell>
                      <CTableHeaderCell>Time</CTableHeaderCell>
                      <CTableHeaderCell>Hall</CTableHeaderCell>
                      {userRole === 'admin' && <CTableHeaderCell>Actions</CTableHeaderCell>}
                    </CTableRow>
                  </CTableHead>
                  <CTableBody>
                    {allocations.map((allocation) => (
                      <CTableRow key={allocation._id}>
                        <CTableDataCell>{renderCell(allocation.branch_id)}</CTableDataCell>
                        <CTableDataCell>{renderCell(allocation.subject_name)}</CTableDataCell>
                        <CTableDataCell>{allocation.category || 'Theory'}</CTableDataCell>
                        <CTableDataCell>{renderCell(allocation.register_ids)}</CTableDataCell>
                        <CTableDataCell>{renderCell(allocation.batch_id)}</CTableDataCell>
                        <CTableDataCell>{renderCell(allocation.division_id)}</CTableDataCell>
                        <CTableDataCell>{renderCell(allocation.year_id)}</CTableDataCell>
                        <CTableDataCell>{allocation.day || '-'}</CTableDataCell>
                        <CTableDataCell>
                          {allocation.startTime && allocation.endTime
                            ? `${allocation.startTime.hours.toString().padStart(2, '0')}:${allocation.startTime.minutes.toString().padStart(2, '0')} - ${allocation.endTime.hours.toString().padStart(2, '0')}:${allocation.endTime.minutes.toString().padStart(2, '0')}`
                            : 'Not set'}
                        </CTableDataCell>
                        <CTableDataCell>{allocation.hall || '-'}</CTableDataCell>
                        {userRole === 'admin' && (
                          <CTableDataCell>
                            <div className="d-flex gap-2">
                              <CButton
                                color="primary"
                                size="sm"
                                onClick={() => handleEdit(allocation)}
                              >
                                Edit
                              </CButton>
                              <CButton
                                color="danger"
                                size="sm"
                                onClick={() => setDeleteModal({ show: true, id: allocation._id })}
                              >
                                Delete
                              </CButton>
                            </div>
                          </CTableDataCell>
                        )}
                      </CTableRow>
                    ))}
                  </CTableBody>
                </CTable>
                {allocations.length === 0 && (
                  <div className="text-center p-3">
                    <p>No allocations found</p>
                  </div>
                )}
              </div>
            </div>
          )}
        </CCard>
      )}

      {userRole === 'admin' && (
        <>
          <CModal
            visible={editModal.show}
            onClose={() => setEditModal({ show: false, allocation: null })}
            size="lg"
          >
            <CModalHeader closeButton>Edit Allocation</CModalHeader>
            <CModalBody>
              <CForm>
                <div className="row g-3">
                  <CCol md={6}>
                    <RequiredLabel>Branch</RequiredLabel>
                    <CFormSelect
                      value={editFormData.branch}
                      onChange={(e) =>
                        setEditFormData((prev) => ({
                          ...prev,
                          branch: e.target.value,
                        }))
                      }
                    >
                      <option value="">Select Branch</option>
                      {options.branches.map((b) => (
                        <option key={b.value} value={b.value}>
                          {b.label}
                        </option>
                      ))}
                    </CFormSelect>
                  </CCol>

                  <CCol md={6}>
                    <RequiredLabel>Subject</RequiredLabel>
                    <CFormSelect
                      value={editFormData.subject}
                      onChange={(e) =>
                        setEditFormData((prev) => ({
                          ...prev,
                          subject: e.target.value,
                        }))
                      }
                      disabled={!editFormData.branch}
                    >
                      <option value="">
                        {!editFormData.branch ? 'Select Branch First' : 'Select Subject'}
                      </option>
                      {editFilteredSubjects.map((subject) => (
                        <option key={subject.value} value={subject.value}>
                          {subject.label}
                        </option>
                      ))}
                    </CFormSelect>
                  </CCol>

                  <CCol md={6}>
                    <RequiredLabel>Category</RequiredLabel>
                    <CFormSelect
                      value={editFormData.category}
                      onChange={(e) =>
                        setEditFormData((prev) => ({
                          ...prev,
                          category: e.target.value,
                        }))
                      }
                    >
                      <option value="Theory">Theory</option>
                      <option value="Practical">Practical</option>
                    </CFormSelect>
                  </CCol>

                  <CCol md={12}>
                    <RequiredLabel>Faculty</RequiredLabel>
                    <CFormSelect
                      value={editFormData.registers || ''}
                      onChange={(e) =>
                        setEditFormData((prev) => ({
                          ...prev,
                          registers: e.target.value,
                        }))
                      }
                    >
                      <option value="">Select Faculty</option>
                      {options.faculties.map((f) => (
                        <option key={f.value} value={f.value}>
                          {f.label}
                        </option>
                      ))}
                    </CFormSelect>
                  </CCol>

                  <CCol md={4}>
                    <CFormSelect
                      label="Batch"
                      value={editFormData.batch}
                      onChange={(e) =>
                        setEditFormData((prev) => ({
                          ...prev,
                          batch: e.target.value,
                        }))
                      }
                    >
                      <option value="">Select Batch</option>
                      {options.batches.map((b) => (
                        <option key={b.value} value={b.value}>
                          {b.label}
                        </option>
                      ))}
                    </CFormSelect>
                  </CCol>

                  <CCol md={4}>
                    <RequiredLabel>Division</RequiredLabel>
                    <CFormSelect
                      value={editFormData.division}
                      onChange={(e) =>
                        setEditFormData((prev) => ({
                          ...prev,
                          division: e.target.value,
                        }))
                      }
                    >
                      <option value="">Select Division</option>
                      {options.divisions.map((d) => (
                        <option key={d.value} value={d.value}>
                          {d.label}
                        </option>
                      ))}
                    </CFormSelect>
                  </CCol>

                  <CCol md={4}>
                    <RequiredLabel>Year</RequiredLabel>
                    <CFormSelect
                      value={editFormData.year}
                      onChange={(e) =>
                        setEditFormData((prev) => ({
                          ...prev,
                          year: e.target.value,
                        }))
                      }
                    >
                      <option value="">Select Year</option>
                      {options.years.map((y) => (
                        <option key={y.value} value={y.value}>
                          {y.label}
                        </option>
                      ))}
                    </CFormSelect>
                  </CCol>

                  <CCol md={6}>
                    <CFormSelect
                      label="Day"
                      value={editFormData.day}
                      onChange={(e) =>
                        setEditFormData((prev) => ({
                          ...prev,
                          day: e.target.value,
                        }))
                      }
                    >
                      {days.map((day) => (
                        <option key={day} value={day}>
                          {day}
                        </option>
                      ))}
                    </CFormSelect>
                  </CCol>

                  <CCol md={6}>
                    <CFormLabel>Start Time</CFormLabel>
                    <CRow className="g-2">
                      <CCol>
                        <CFormSelect
                          value={editFormData.startTime.hours}
                          onChange={(e) =>
                            setEditFormData((prev) => ({
                              ...prev,
                              startTime: { ...prev.startTime, hours: e.target.value },
                            }))
                          }
                        >
                          {hours.map((hour) => (
                            <option key={hour} value={hour}>
                              {hour}
                            </option>
                          ))}
                        </CFormSelect>
                      </CCol>
                      <CCol>
                        <CFormSelect
                          value={editFormData.startTime.minutes}
                          onChange={(e) =>
                            setEditFormData((prev) => ({
                              ...prev,
                              startTime: { ...prev.startTime, minutes: e.target.value },
                            }))
                          }
                        >
                          {minutes.map((minute) => (
                            <option key={minute} value={minute}>
                              {minute}
                            </option>
                          ))}
                        </CFormSelect>
                      </CCol>
                    </CRow>
                  </CCol>

                  <CCol md={6}>
                    <CFormLabel>End Time</CFormLabel>
                    <CRow className="g-2">
                      <CCol>
                        <CFormSelect
                          value={editFormData.endTime.hours}
                          onChange={(e) =>
                            setEditFormData((prev) => ({
                              ...prev,
                              endTime: { ...prev.endTime, hours: e.target.value },
                            }))
                          }
                        >
                          {hours.map((hour) => (
                            <option key={hour} value={hour}>
                              {hour}
                            </option>
                          ))}
                        </CFormSelect>
                      </CCol>
                      <CCol>
                        <CFormSelect
                          value={editFormData.endTime.minutes}
                          onChange={(e) =>
                            setEditFormData((prev) => ({
                              ...prev,
                              endTime: { ...prev.endTime, minutes: e.target.value },
                            }))
                          }
                        >
                          {minutes.map((minute) => (
                            <option key={minute} value={minute}>
                              {minute}
                            </option>
                          ))}
                        </CFormSelect>
                      </CCol>
                    </CRow>
                  </CCol>

                  <CCol md={6}>
                    <CFormLabel>Max Classes</CFormLabel>
                    <input
                      type="number"
                      className="form-control"
                      value={editFormData.maxClasses}
                      onChange={(e) =>
                        setEditFormData((prev) => ({
                          ...prev,
                          maxClasses: e.target.value,
                        }))
                      }
                      min="1"
                    />
                  </CCol>

                  <CCol md={6}>
                    <CFormLabel>Hall</CFormLabel>
                    <input
                      type="text"
                      className="form-control"
                      value={editFormData.hall}
                      onChange={(e) =>
                        setEditFormData((prev) => ({
                          ...prev,
                          hall: e.target.value,
                        }))
                      }
                      placeholder="Enter hall name"
                    />
                  </CCol>
                </div>
              </CForm>
            </CModalBody>
            <CModalFooter>
              <CButton
                color="secondary"
                onClick={() => setEditModal({ show: false, allocation: null })}
              >
                Cancel
              </CButton>
              <CButton color="primary" onClick={handleUpdate}>
                Save Changes
              </CButton>
            </CModalFooter>
          </CModal>
        </>
      )}

      {userRole === 'admin' && (
        <CModal
          visible={deleteModal.show}
          onClose={() => setDeleteModal({ show: false, id: null })}
        >
          <CModalHeader closeButton>Confirm Delete</CModalHeader>
          <CModalBody>Are you sure you want to delete this allocation?</CModalBody>
          <CModalFooter>
            <CButton color="secondary" onClick={() => setDeleteModal({ show: false, id: null })}>
              Cancel
            </CButton>
            <CButton color="danger" onClick={() => handleDelete(deleteModal.id)}>
              Delete
            </CButton>
          </CModalFooter>
        </CModal>
      )}
    </div>
  )
}

export default AllocationTable
