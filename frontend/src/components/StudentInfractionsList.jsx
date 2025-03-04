import React, { useState, useEffect } from 'react'
import PropTypes from 'prop-types'
import Select from 'react-select'
import {
  CCard,
  CCardBody,
  CCardHeader,
  CTable,
  CTableHead,
  CTableRow,
  CTableHeaderCell,
  CTableBody,
  CTableDataCell,
  CButton,
  CModal,
  CModalHeader,
  CModalBody,
  CModalFooter,
  CForm,
  CFormLabel,
  CFormInput,
  CFormTextarea,
  CFormSelect,
  CBadge,
  CSpinner,
  CRow,
  CCol,
} from '@coreui/react'
import axios from 'axios'
import { toast } from 'react-toastify'
import { formatDate } from '../utils'
import * as XLSX from 'xlsx'

const InfractionModal = ({ show, onClose, infraction, mode, onSubmit }) => {
  const [formData, setFormData] = useState({
    title: '',
    content: '',
    severity: '',
  })

  useEffect(() => {
    if (infraction && mode === 'edit') {
      setFormData({
        title: infraction.title || '',
        content: infraction.content || '',
        severity: infraction.severity || '',
      })
    } else {
      setFormData({
        title: '',
        content: '',
        severity: '',
      })
    }
  }, [infraction, mode])

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!formData.title || !formData.content || !formData.severity) {
      toast.error('Please fill in all required fields')
      return
    }
    try {
      await onSubmit(formData)
      setFormData({ title: '', content: '', severity: '' })
    } catch (error) {
      console.error('Error submitting form:', error)
    }
  }

  const renderStudentInfo = () => (
    <div className="mb-3">
      <div className="alert alert-info">
        <div className="row g-3">
          <div className="col-md-6">
            <strong>Student:</strong> {infraction.student_id.fullName}
          </div>
          <div className="col-md-6">
            <strong>Roll No:</strong> {infraction.student_id.rollNumber}
          </div>
          <div className="col-md-6">
            <strong>Branch:</strong> {infraction.branch_id.name}
          </div>
          <div className="col-md-6">
            <strong>Year:</strong> {infraction.year_id.name}
          </div>
          <div className="col-md-6">
            <strong>Division:</strong> {infraction.division_id.name}
          </div>
          <div className="col-md-6">
            <strong>Batch:</strong> {infraction.batch_id?.name || 'N/A'}
          </div>
          <div className="col-md-6">
            <strong>Date:</strong> {formatDate(infraction.date)}
          </div>
          <div className="col-md-6">
            <strong>Reported By:</strong> {infraction.staff_id.fullName}
          </div>
        </div>
      </div>
    </div>
  )

  return (
    <CModal visible={show} onClose={onClose} size="lg">
      <CModalHeader closeButton>
        <h5>
          {mode === 'view'
            ? 'View Infraction'
            : mode === 'edit'
              ? 'Edit Infraction'
              : 'Create Infraction'}
        </h5>
      </CModalHeader>
      <CModalBody>
        {infraction && renderStudentInfo()}

        <CForm onSubmit={handleSubmit}>
          <div className="mb-3">
            <CFormLabel>Title</CFormLabel>
            {mode === 'view' ? (
              <div className="form-control-plaintext">{infraction?.title}</div>
            ) : (
              <CFormInput
                value={formData.title}
                onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                required
              />
            )}
          </div>

          <div className="mb-3">
            <CFormLabel>Content</CFormLabel>
            {mode === 'view' ? (
              <div className="form-control-plaintext">{infraction?.content}</div>
            ) : (
              <CFormTextarea
                rows={4}
                value={formData.content}
                onChange={(e) => setFormData({ ...formData, content: e.target.value })}
                required
              />
            )}
          </div>

          <div className="mb-3">
            <CFormLabel>Severity</CFormLabel>
            {mode === 'view' ? (
              <div className="form-control-plaintext">
                <CBadge color={getSeverityColor(infraction?.severity)}>
                  {infraction?.severity}
                </CBadge>
              </div>
            ) : (
              <CFormSelect
                value={formData.severity}
                onChange={(e) => setFormData({ ...formData, severity: e.target.value })}
                required
              >
                <option value="">Select Severity</option>
                <option value="Low">Low</option>
                <option value="Moderate">Moderate</option>
                <option value="Major">Major</option>
                <option value="Critical">Critical</option>
              </CFormSelect>
            )}
          </div>
        </CForm>
      </CModalBody>
      <CModalFooter>
        <CButton color="secondary" onClick={onClose}>
          {mode === 'view' ? 'Close' : 'Cancel'}
        </CButton>
        {mode !== 'view' && (
          <CButton color="primary" onClick={handleSubmit}>
            {mode === 'edit' ? 'Update' : 'Submit'}
          </CButton>
        )}
      </CModalFooter>
    </CModal>
  )
}

InfractionModal.propTypes = {
  show: PropTypes.bool.isRequired,
  onClose: PropTypes.func.isRequired,
  infraction: PropTypes.shape({
    _id: PropTypes.string,
    title: PropTypes.string,
    content: PropTypes.string,
    severity: PropTypes.oneOf(['Low', 'Moderate', 'Major', 'Critical']),
    date: PropTypes.string,
    student_id: PropTypes.shape({
      fullName: PropTypes.string,
      rollNumber: PropTypes.string,
    }),
    staff_id: PropTypes.shape({
      fullName: PropTypes.string,
    }),
    branch_id: PropTypes.shape({
      name: PropTypes.string,
    }),
    year_id: PropTypes.shape({
      name: PropTypes.string,
    }),
    division_id: PropTypes.shape({
      name: PropTypes.string,
    }),
    batch_id: PropTypes.shape({
      name: PropTypes.string,
    }),
  }),
  mode: PropTypes.oneOf(['view', 'edit', 'create']).isRequired,
  onSubmit: PropTypes.func,
}

const getSeverityColor = (severity) => {
  switch (severity) {
    case 'Low':
      return 'info'
    case 'Moderate':
      return 'warning'
    case 'Major':
      return 'danger'
    case 'Critical':
      return 'dark'
    default:
      return 'secondary'
  }
}

const SearchForm = ({ onSearch, getAuthHeaders, setHasSearched, setInfractions }) => {
  const today = new Date()
  const yesterday = new Date(today)
  yesterday.setDate(today.getDate() - 1)

  const formatDateForInput = (date) => {
    return date.toISOString().split('T')[0]
  }

  const initialSearchData = {
    staff_id: '',
    student: null,
    dateRange: {
      startDate: formatDateForInput(yesterday),
      endDate: formatDateForInput(today)
    },
    severity: '',
    branch_id: '',
    year_id: '',
    division_id: '',
    batch_id: '',
    rollNumber: '',
  }

  const [searchData, setSearchData] = useState(initialSearchData)
  const [staffOptions, setStaffOptions] = useState([])
  const [options, setOptions] = useState({
    branches: [],
    years: [],
    divisions: [],
    batches: [],
    students: [],
  })

  const fetchStaffMembers = async () => {
    try {
      const token = localStorage.getItem('token')
      const headers = {
        Authorization: `Bearer ${token}`,
      }

      const response = await axios.get('/api/registers?designation=Faculty,Admin', { headers })
      console.log('All staff data:', response.data)

      const staffMembers = response.data.filter(
        (staff) =>
          staff.designation_id?.name && ['Faculty', 'Admin'].includes(staff.designation_id.name),
      )
      console.log('Filtered staff:', staffMembers)

      const mappedOptions = staffMembers.map((staff) => ({
        value: staff._id,
        label: `${staff.fullName} (${staff.designation_id.name})`,
      }))
      console.log('Staff options:', mappedOptions)
      setStaffOptions(mappedOptions)
    } catch (error) {
      console.error('Error fetching staff members:', error)
      toast.error('Failed to load staff members')
    }
  }

  const loadOptions = async () => {
    try {
      const token = localStorage.getItem('token')
      const headers = {
        Authorization: `Bearer ${token}`,
      }

      const [branchRes, yearRes, divisionRes, batchRes] = await Promise.all([
        axios.get('/api/branches', { headers }),
        axios.get('/api/years', { headers }),
        axios.get('/api/divisions', { headers }),
        axios.get('/api/batches', { headers }),
      ])

      setOptions({
        ...options,
        branches: branchRes.data.map((branch) => ({
          value: branch._id,
          label: branch.name,
        })),
        years: yearRes.data.map((year) => ({
          value: year._id,
          label: year.name,
        })),
        divisions: divisionRes.data.map((division) => ({
          value: division._id,
          label: division.name,
        })),
        batches: batchRes.data.map((batch) => ({
          value: batch._id,
          label: batch.name,
        })),
      })
    } catch (error) {
      console.error('Error fetching options:', error)
      toast.error('Failed to load filter options')
    }
  }

  const fetchStudents = async () => {
    try {
      const token = localStorage.getItem('token')
      const headers = {
        Authorization: `Bearer ${token}`,
      }

      const response = await axios.get('/api/registers/search?role=student', { headers })
      const studentOptions = response.data.students.map((student) => ({
        value: student._id,
        label: student.fullName,
      }))
      setOptions((prev) => ({
        ...prev,
        students: studentOptions,
      }))
    } catch (error) {
      console.error('Error fetching students:', error)
      toast.error('Failed to load students')
    }
  }

  useEffect(() => {
    loadOptions()
    fetchStaffMembers()
    fetchStudents()
  }, [])

  const handleSubmit = (e) => {
    e.preventDefault()
    console.log('Submitting search with data:', searchData)
    onSearch(searchData)
  }

  const handleReset = () => {
    setSearchData(initialSearchData)
    setHasSearched(false)
    setInfractions([])
    // Reset all form fields to their initial state
    const form = document.querySelector('form')
    if (form) {
      form.reset()
    }
  }

  return (
    <CForm onSubmit={handleSubmit} className="mb-4">
      <CRow className="g-3">
        <CCol md={6}>
          <CFormLabel>Reported By</CFormLabel>
          <Select
            value={staffOptions.find((option) => option.value === searchData.staff_id)}
            onChange={(selectedOption) => {
              console.log('Selected staff member:', selectedOption)
              setSearchData((prev) => ({
                ...prev,
                staff_id: selectedOption ? selectedOption.value : '',
              }))
            }}
            options={staffOptions}
            isClearable
            isSearchable
            placeholder="Select Staff Member"
          />
        </CCol>

        <CCol md={6}>
          <CFormLabel>Student</CFormLabel>
          <Select
            value={searchData.student}
            onChange={(selected) => {
              console.log('Selected student:', selected)
              setSearchData((prev) => ({ ...prev, student: selected }))
            }}
            options={options.students}
            isClearable
            isSearchable
            placeholder="Search for student..."
          />
        </CCol>

        <CCol md={6}>
          <CFormLabel>From Date</CFormLabel>
          <CFormInput
            type="date"
            value={searchData.dateRange.startDate}
            onChange={(e) =>
              setSearchData((prev) => ({
                ...prev,
                dateRange: { ...prev.dateRange, startDate: e.target.value },
              }))
            }
          />
        </CCol>

        <CCol md={6}>
          <CFormLabel>To Date</CFormLabel>
          <CFormInput
            type="date"
            value={searchData.dateRange.endDate}
            onChange={(e) =>
              setSearchData((prev) => ({
                ...prev,
                dateRange: { ...prev.dateRange, endDate: e.target.value },
              }))
            }
          />
        </CCol>

        <CCol md={6}>
          <CFormLabel>Severity</CFormLabel>
          <CFormSelect
            value={searchData.severity}
            onChange={(e) => setSearchData((prev) => ({ ...prev, severity: e.target.value }))}
          >
            <option value="">Select Severity</option>
            <option value="Low">Low</option>
            <option value="Moderate">Moderate</option>
            <option value="Major">Major</option>
            <option value="Critical">Critical</option>
          </CFormSelect>
        </CCol>

        <CCol md={6}>
          <CFormLabel>Roll Number</CFormLabel>
          <CFormInput
            value={searchData.rollNumber}
            onChange={(e) => setSearchData((prev) => ({ ...prev, rollNumber: e.target.value }))}
            placeholder="Enter Roll Number"
          />
        </CCol>

        <CCol md={6}>
          <CFormLabel>Branch</CFormLabel>
          <CFormSelect
            value={searchData.branch_id}
            onChange={(e) => setSearchData((prev) => ({ ...prev, branch_id: e.target.value }))}
          >
            <option value="">Select Branch</option>
            {options.branches.map((branch) => (
              <option key={branch.value} value={branch.value}>
                {branch.label}
              </option>
            ))}
          </CFormSelect>
        </CCol>

        <CCol md={6}>
          <CFormLabel>Year</CFormLabel>
          <CFormSelect
            value={searchData.year_id}
            onChange={(e) => setSearchData((prev) => ({ ...prev, year_id: e.target.value }))}
          >
            <option value="">Select Year</option>
            {options.years.map((year) => (
              <option key={year.value} value={year.value}>
                {year.label}
              </option>
            ))}
          </CFormSelect>
        </CCol>

        <CCol md={6}>
          <CFormLabel>Division</CFormLabel>
          <CFormSelect
            value={searchData.division_id}
            onChange={(e) => setSearchData((prev) => ({ ...prev, division_id: e.target.value }))}
          >
            <option value="">Select Division</option>
            {options.divisions.map((division) => (
              <option key={division.value} value={division.value}>
                {division.label}
              </option>
            ))}
          </CFormSelect>
        </CCol>

        <CCol md={6}>
          <CFormLabel>Batch</CFormLabel>
          <CFormSelect
            value={searchData.batch_id}
            onChange={(e) => setSearchData((prev) => ({ ...prev, batch_id: e.target.value }))}
          >
            <option value="">Select Batch</option>
            {options.batches.map((batch) => (
              <option key={batch.value} value={batch.value}>
                {batch.label}
              </option>
            ))}
          </CFormSelect>
        </CCol>

        <CCol xs={12} className="d-flex gap-2 justify-content-end">
          <CButton color="secondary" onClick={handleReset} type="button">
            Reset
          </CButton>
          <CButton color="primary" type="submit">
            Search
          </CButton>
        </CCol>
      </CRow>
    </CForm>
  )
}

SearchForm.propTypes = {
  onSearch: PropTypes.func.isRequired,
  getAuthHeaders: PropTypes.func.isRequired,
  setHasSearched: PropTypes.func.isRequired,
  setInfractions: PropTypes.func.isRequired,
}

const StudentInfractionsList = () => {
  const [infractions, setInfractions] = useState([])
  const [modal, setModal] = useState({ show: false, data: null, mode: 'view' })
  const [userRole, setUserRole] = useState('')
  const [loading, setLoading] = useState(false)
  const [deleteModal, setDeleteModal] = useState({ show: false, infractionId: null })
  const [hasSearched, setHasSearched] = useState(false)
  const [institution, setInstitution] = useState(null)

  useEffect(() => {
    const role = localStorage.getItem('userRole')
    setUserRole(role)
    fetchInstitutionDetails()
  }, [])

  const fetchInstitutionDetails = async () => {
    try {
      const response = await axios.get('/api/institution', getAuthHeaders())
      setInstitution(response.data)
    } catch (error) {
      console.error('Error fetching institution details:', error)
    }
  }

  const getAuthHeaders = () => ({
    headers: { Authorization: `Bearer ${localStorage.getItem('token')}` },
  })

  const handleSearch = async (searchData) => {
    try {
      setLoading(true)
      setHasSearched(true)
      const queryParams = new URLSearchParams()

      // Only add parameters that have values
      if (searchData.staff_id) queryParams.append('staff_id', searchData.staff_id)
      if (searchData.student?.value) queryParams.append('student_id', searchData.student.value)

      // Format dates properly
      if (searchData.dateRange?.startDate) {
        const startDate = new Date(searchData.dateRange.startDate)
        startDate.setHours(0, 0, 0, 0)
        queryParams.append('startDate', startDate.toISOString())
      }
      if (searchData.dateRange?.endDate) {
        const endDate = new Date(searchData.dateRange.endDate)
        endDate.setHours(23, 59, 59, 999)
        queryParams.append('endDate', endDate.toISOString())
      }

      if (searchData.severity) queryParams.append('severity', searchData.severity)
      if (searchData.branch_id) queryParams.append('branch_id', searchData.branch_id)
      if (searchData.year_id) queryParams.append('year_id', searchData.year_id)
      if (searchData.division_id) queryParams.append('division_id', searchData.division_id)
      if (searchData.batch_id) queryParams.append('batch_id', searchData.batch_id)
      if (searchData.rollNumber) queryParams.append('rollNumber', searchData.rollNumber)

      const response = await axios.get(`/api/infraction?${queryParams}`, getAuthHeaders())
      const processedInfractions = response.data.map((infraction) => ({
        ...infraction,
        date: infraction.metadata?.created?.datetime || new Date().toISOString(),
      }))
      setInfractions(processedInfractions)
    } catch (error) {
      console.error('Error fetching infractions:', error)
      toast.error(error.response?.data?.message || 'Failed to fetch infractions')
      setInfractions([])
    } finally {
      setLoading(false)
    }
  }

  const handleExportToExcel = () => {
    if (!institution || !infractions.length) return

    const headers = [
      'Date',
      'Student Name',
      'Roll Number',
      'Title',
      'Content',
      'Severity',
      'Reported By',
      'Branch',
      'Year',
      'Division',
      'Batch',
    ]

    const wsData = [
      [institution.college_name || ''],
      [institution.college_address || ''],
      ['STUDENT INFRACTIONS REPORT'],
      [
        'Generated on:',
        new Date().toLocaleDateString('en-GB', {
          day: '2-digit',
          month: '2-digit',
          year: 'numeric',
        }),
      ],
      headers,
      ...infractions.map((infraction) => [
        formatDate(infraction.metadata?.created?.datetime || infraction.date),
        infraction.student_id.fullName,
        infraction.student_id.rollNumber,
        infraction.title,
        infraction.content,
        infraction.severity,
        infraction.staff_id.fullName,
        infraction.branch_id.name,
        infraction.year_id.name,
        infraction.division_id.name,
        infraction.batch_id?.name || 'N/A',
      ]),
    ]

    const wb = XLSX.utils.book_new()
    const ws = XLSX.utils.aoa_to_sheet(wsData)

    const headerRange = XLSX.utils.decode_range('A5:K5')
    for (let col = headerRange.s.c; col <= headerRange.e.c; col++) {
      const cellRef = XLSX.utils.encode_cell({ r: 4, c: col })
      if (!ws[cellRef]) ws[cellRef] = {}
      ws[cellRef].s = { font: { bold: true }, alignment: { horizontal: 'center' } }
    }

    const colWidths = headers.map(() => ({ wch: 15 }))
    ws['!cols'] = colWidths

    XLSX.utils.book_append_sheet(wb, ws, 'Infractions')
    XLSX.writeFile(wb, `infractions_report_${new Date().toISOString().split('T')[0]}.xlsx`)
  }

  const handleUpdate = async (formData) => {
    try {
      await axios.put(`/api/infraction/${modal.data._id}`, formData, getAuthHeaders())
      toast.success('Infraction updated successfully')
      handleSearch({}) // Reload with current search criteria
      setModal({ show: false, data: null, mode: 'view' })
    } catch (error) {
      console.error('Error updating infraction:', error)
      toast.error(error.response?.data?.message || 'Failed to update infraction')
      throw error // Propagate error to form handler
    }
  }

  const handleDelete = async (id) => {
    try {
      await axios.delete(`/api/infraction/${id}`, getAuthHeaders())
      toast.success('Infraction deleted successfully')
      handleSearch({}) // Reload with current search criteria
      setDeleteModal({ show: false, infractionId: null })
    } catch (error) {
      console.error('Error deleting infraction:', error)
      toast.error(error.response?.data?.message || 'Failed to delete infraction')
    }
  }

  const renderActionButtons = (infraction) => {
    if (userRole === 'student') return null

    return (
      <div className="d-flex gap-2">
        <CButton
          color="info"
          size="sm"
          onClick={() => setModal({ show: true, data: infraction, mode: 'view' })}
        >
          View
        </CButton>
        {(userRole === 'admin' || (userRole === 'faculty' && infraction.canEdit)) && (
          <>
            <CButton
              color="warning"
              size="sm"
              onClick={() => setModal({ show: true, data: infraction, mode: 'edit' })}
            >
              Edit
            </CButton>
            <CButton
              color="danger"
              size="sm"
              onClick={() => setDeleteModal({ show: true, infractionId: infraction._id })}
            >
              Delete
            </CButton>
          </>
        )}
      </div>
    )
  }

  const renderTable = () => {
    const columns = []

    columns.push({ header: 'S No.', key: 'index' })
    columns.push({ header: 'Date', key: 'date' })

    if (userRole !== 'student') {
      columns.push({ header: 'Student Name', key: 'student' })
    }

    columns.push({ header: 'Title', key: 'title' })
    columns.push({ header: 'Severity', key: 'severity' })

    if (userRole === 'admin') {
      columns.push({ header: 'Reported By', key: 'faculty' })
    }

    if (userRole !== 'student') {
      columns.push({ header: 'Actions', key: 'actions' })
    }

    return (
      <CTable striped>
        <CTableHead>
          <CTableRow className="fw-bold">
            {columns.map((col) => (
              <CTableHeaderCell key={col.key} className="fs-6">
                {col.header}
              </CTableHeaderCell>
            ))}
          </CTableRow>
        </CTableHead>
        <CTableBody>
          {infractions.map((infraction, index) => (
            <CTableRow key={infraction._id}>
              <CTableDataCell>{index + 1}</CTableDataCell>
              <CTableDataCell>{formatDate(infraction.date)}</CTableDataCell>
              {userRole !== 'student' && (
                <>
                  <CTableDataCell>{infraction.student_id.fullName}</CTableDataCell>
                </>
              )}
              <CTableDataCell>
                {userRole === 'student' ? (
                  <span
                    style={{ cursor: 'pointer', textDecoration: 'underline' }}
                    onClick={() => setModal({ show: true, data: infraction, mode: 'view' })}
                  >
                    {infraction.title}
                  </span>
                ) : (
                  infraction.title
                )}
              </CTableDataCell>
              <CTableDataCell>
                <CBadge color={getSeverityColor(infraction.severity)}>{infraction.severity}</CBadge>
              </CTableDataCell>
              {userRole === 'admin' && (
                <CTableDataCell>
                  {infraction.staff_id.fullName}
                  <CBadge color="info" className="ms-2">
                    {infraction.staff_id.role === 'admin' ? 'Admin' : 'Faculty'}
                  </CBadge>
                </CTableDataCell>
              )}
              {userRole !== 'student' && (
                <CTableDataCell>{renderActionButtons(infraction)}</CTableDataCell>
              )}
            </CTableRow>
          ))}
        </CTableBody>
      </CTable>
    )
  }

  return (
    <CCard>
      <CCardHeader>
        <div className="d-flex justify-content-between align-items-center">
          <h5 className="mb-0">Student Infractions</h5>
          {userRole === 'admin' && infractions.length > 0 && (
            <CButton color="primary" onClick={handleExportToExcel}>
              Export to Excel
            </CButton>
          )}
        </div>
      </CCardHeader>
      <CCardBody>
        <SearchForm
          onSearch={handleSearch}
          getAuthHeaders={getAuthHeaders}
          setHasSearched={setHasSearched}
          setInfractions={setInfractions}
        />

        {loading && hasSearched ? (
          <div className="text-center p-3">
            <CSpinner />
          </div>
        ) : hasSearched ? (
          infractions.length > 0 ? (
            renderTable()
          ) : (
            <div className="text-center p-3">No infractions found</div>
          )
        ) : null}

        <InfractionModal
          show={modal.show}
          onClose={() => setModal({ show: false, data: null, mode: 'view' })}
          infraction={modal.data}
          mode={modal.mode}
          onSubmit={handleUpdate}
        />

        <CModal
          visible={deleteModal.show}
          onClose={() => setDeleteModal({ show: false, infractionId: null })}
        >
          <CModalHeader closeButton>
            <h5>Confirm Deletion</h5>
          </CModalHeader>
          <CModalBody>
            Are you sure you want to delete this infraction? This action cannot be undone.
          </CModalBody>
          <CModalFooter>
            <CButton
              color="secondary"
              onClick={() => setDeleteModal({ show: false, infractionId: null })}
            >
              Cancel
            </CButton>
            <CButton color="danger" onClick={() => handleDelete(deleteModal.infractionId)}>
              Delete
            </CButton>
          </CModalFooter>
        </CModal>
      </CCardBody>
    </CCard>
  )
}

export default StudentInfractionsList
