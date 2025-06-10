import React, { useState, useEffect } from 'react'
import axios from 'axios'
import Select from 'react-select'
import * as XLSX from 'xlsx'
import {
  CCard,
  CCardBody,
  CCardHeader,
  CFormLabel,
  CFormInput,
  CButton,
  CCol,
  CRow,
  CForm,
  CTable,
  CFormSelect,
  CTableHead,
  CTableBody,
  CTableRow,
  CTableHeaderCell,
  CTableDataCell,
  CSpinner,
  CModal,
  CModalHeader,
  CModalBody,
  CModalFooter,
  CFormTextarea,
  CButtonGroup,
} from '@coreui/react'
import { toast } from 'react-toastify'
import { formatDate } from '../utils'

const LeaveManagementList = () => {
  const [leaves, setLeaves] = useState([])
  const [name, setName] = useState('')
  const [designation, setDesignation] = useState('')
  const [status, setStatus] = useState('')
  const [startDate, setStartDate] = useState('')
  const [endDate, setEndDate] = useState('')
  const [designationOptions, setDesignationOptions] = useState([])
  const [nameOptions, setNameOptions] = useState([])
  const [loading, setLoading] = useState(false)
  const [viewModal, setViewModal] = useState({ show: false, leave: null })
  const [editModal, setEditModal] = useState({ show: false, leave: null })
  const [deleteModal, setDeleteModal] = useState({ show: false, leaveId: null })
  const [showHeaders, setShowHeaders] = useState(false)
  const [userRole, setUserRole] = useState('')
  const [institutionDetails, setInstitutionDetails] = useState({
    college_name: '',
    college_address: '',
    report_title: 'Leave Management Report',
  })

  const [currentPage, setCurrentPage] = useState(1)
  const [itemsPerPage] = useState(10)
  const [editFormData, setEditFormData] = useState({
    leaveType: '',
    fromDate: '',
    toDate: '',
    noOfDays: 0,
    content: '',
    status: 'Pending',
    comments: '',
  })

  useEffect(() => {
    fetchDesignations()
    fetchNames()
    fetchInstitutionDetails()
    const role = localStorage.getItem('userRole')
    setUserRole(role)
  }, [])

  useEffect(() => {
    if (editModal.leave) {
      setEditFormData({
        leaveType: editModal.leave.leaveType || '',
        fromDate: formatDateForInput(editModal.leave.fromDate),
        toDate: formatDateForInput(editModal.leave.toDate),
        noOfDays: editModal.leave.noOfDays || 0,
        content: editModal.leave.content || '',
        status: editModal.leave.status || 'Pending',
        comments: editModal.leave.comments || '',
      })
    }
  }, [editModal.leave])

  const formatDateForInput = (dateString) => {
    if (!dateString) return ''
    const date = new Date(dateString)
    return date.toISOString().split('T')[0]
  }

  useEffect(() => {
    if (editFormData.fromDate && editFormData.toDate) {
      const start = new Date(editFormData.fromDate)
      const end = new Date(editFormData.toDate)
      const diffTime = end - start
      const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24)) + 1
      setEditFormData({ ...editFormData, noOfDays: diffDays > 0 ? diffDays : 0 })
    }
  }, [editFormData.fromDate, editFormData.toDate])

  useEffect(() => {
    const today = new Date().toISOString().split('T')[0]
    const tomorrow = new Date()
    tomorrow.setDate(tomorrow.getDate() + 1)
    const tomorrowStr = tomorrow.toISOString().split('T')[0]

    setStartDate(today)
    setEndDate(tomorrowStr)
  }, [])

  const handleEditFormChange = (e) => {
    const { name, value } = e.target
    setEditFormData({ ...editFormData, [name]: value })
  }

  const handleEditSubmit = async () => {
    if (!editModal.leave) return
    try {
      const token = localStorage.getItem('token')
      const userId = localStorage.getItem('userId')
      const userRole = localStorage.getItem('userRole')

      let updateData = {}
      if (userRole === 'admin') {
        updateData = {
          status: editFormData.status,
          comments: editFormData.comments,
        }
      } else {
        updateData = {
          leaveType: editFormData.leaveType,
          fromDate: editFormData.fromDate,
          toDate: editFormData.toDate,
          noOfDays: editFormData.noOfDays,
          content: editFormData.content,
        }
      }

      await axios.put(`/api/leaves/${editModal.leave._id}`, updateData, {
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      })

      toast.success('Leave request updated successfully')
      setEditModal({ show: false, leave: null })
      fetchLeaves() // Refresh the list
    } catch (error) {
      toast.error(error.response?.data?.error || 'Failed to update leave request')
    }
  }

  const fetchLeaves = async () => {
    setLoading(true)
    try {
      const token = localStorage.getItem('token')
      const response = await axios.get(
        `/api/leaves?name=${name}&designation=${designation}&status=${status}&startDate=${startDate}&endDate=${endDate}`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        },
      )
      const formattedLeaves = response.data.map((leave) => ({
        ...leave,
        appliedDate: leave.metadata?.created?.datetime
          ? new Date(leave.metadata.created.datetime.split(' ')[0]).toLocaleDateString('en-GB')
          : 'N/A',
        fromDateFormatted: new Date(leave.fromDate).toLocaleDateString('en-GB'),
        toDateFormatted: new Date(leave.toDate).toLocaleDateString('en-GB'),
      }))
      setLeaves(formattedLeaves)
      setCurrentPage(1)
    } catch (error) {
    } finally {
      setLoading(false)
    }
  }

  const fetchDesignations = async () => {
    try {
      const token = localStorage.getItem('token')
      const response = await axios.get('/api/designations', {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      })
      const options = response.data.map((designation) => ({
        value: designation._id,
        label: designation.name,
      }))
      setDesignationOptions(options)
    } catch (error) {
      console.error('Error fetching designations:', error)
    }
  }

  const fetchNames = async () => {
    try {
      const token = localStorage.getItem('token')
      const response = await axios.get('/api/registers', {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      })
      const options = response.data.map((register) => ({
        value: register._id,
        label: register.fullName,
      }))
      setNameOptions(options)
    } catch (error) {
      console.error('Error fetching names:', error)
    }
  }

  const handleSearch = async () => {
    const start = new Date(startDate)
    const end = new Date(endDate)

    if (end < start) {
      toast.error('End date cannot be before start date')
      return
    }

    try {
      const token = localStorage.getItem('token')
      const response = await axios.get(
        `/api/leaves?name=${name || ''}&designation=${designation || ''}&status=${status || ''}&startDate=${startDate}&endDate=${endDate}`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        },
      )
      const formattedLeaves = response.data.map((leave) => ({
        ...leave,
        appliedDate: leave.metadata?.created?.datetime
          ? new Date(leave.metadata.created.datetime.split(' ')[0]).toLocaleDateString('en-GB')
          : 'N/A',
        fromDateFormatted: new Date(leave.fromDate).toLocaleDateString('en-GB'),
        toDateFormatted: new Date(leave.toDate).toLocaleDateString('en-GB'),
      }))
      setLeaves(formattedLeaves)
      setShowHeaders(true)
    } catch (error) {
      console.error('Error fetching leaves:', error)
      toast.error('Failed to fetch leaves')
    }
  }

  const handleDelete = async (leaveId) => {
    try {
      const token = localStorage.getItem('token')
      const userId = localStorage.getItem('userId') || localStorage.getItem('adminId')
      const userRole = localStorage.getItem('userRole')
      const leave = leaves.find((leave) => leave._id === leaveId)
      console.log('Delete request details:', {
        leaveId,
        userId,
        userRole,
        status: leave?.status,
        isCreator: leave ? isCreator(leave) : false,
      })
      if (!leave) {
        toast.error('Leave request not found')
        return
      }
      if (leave.status !== 'Pending') {
        toast.error('Only pending leave requests can be deleted')
        return
      }
      if (!isCreator(leave)) {
        toast.error('You can only delete your own leave requests')
        return
      }
      const response = await axios.delete(`/api/leaves/${leaveId}`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      })
      console.log('Delete response:', response.data)
      toast.success('Leave request deleted successfully')
      setDeleteModal({ show: false, leaveId: null })
      fetchLeaves() // Refresh the list
    } catch (error) {
      console.error('Error deleting leave:', error)
      toast.error(error.response?.data?.error || 'Failed to delete leave request')
    }
  }

  const getTableHeaders = () => {
    return [
      { width: '18%', title: 'Name' },
      { width: '15%', title: 'Designation' },
      { width: '8%', title: 'No of Days' },
      { width: '15%', title: 'From - To' },
      { width: '10%', title: 'Status' },
      { width: '12%', title: 'Type of Leave' },
      { width: '10%', title: 'Applied Date' },
      { width: '12%', title: 'Actions' },
    ]
  }

  const isCreator = (leave) => {
    const userId = localStorage.getItem('userId') || localStorage.getItem('adminId')
    const userRole = localStorage.getItem('userRole')

    console.log('Permission Check:', {
      userId,
      userRole,
      leaveCreatorId: leave.metadata?.created?.user_id,
      leaveStatus: leave.status,
    })

    if (!userId || !leave.metadata?.created?.user_id) {
      console.log('Missing user information:', {
        userId,
        creatorId: leave.metadata?.created?.user_id,
      })
      return false
    }

    const userIdStr = userId.toString()
    const creatorIdStr = leave.metadata.created.user_id.toString()
    const isOwner = userIdStr === creatorIdStr

    console.log('Creator check result:', {
      userIdStr,
      creatorIdStr,
      isOwner,
      userRole,
    })
    return isOwner
  }

  const fetchInstitutionDetails = async () => {
    try {
      const token = localStorage.getItem('token')
      const response = await axios.get('/api/institution', {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      })
      console.log('Raw Institution Response:', response.data) // Debug log

      if (response.data) {
        const institutionData = {
          college_name: response.data.name || response.data.college_name || '',
          college_address: response.data.address || response.data.college_address || '',
          report_title: 'Leave Management Report',
        }
        console.log('Processed Institution Data:', institutionData) // Debug log
        setInstitutionDetails(institutionData)
      }
    } catch (error) {
      console.error('Error fetching institution details:', error)
    }
  }

  const prepareExcelData = () => {
    const data = []
    console.log('Preparing Excel Data with institution:', institutionDetails)

    const collegeName = institutionDetails?.college_name
    const collegeAddress = institutionDetails?.college_address

    if (collegeName && typeof collegeName === 'string' && collegeName.trim() !== '') {
      data.push([collegeName.trim()])
    }

    if (collegeAddress && typeof collegeAddress === 'string' && collegeAddress.trim() !== '') {
      data.push([collegeAddress.trim()])
    }

    data.push(['Leave Management Report'])
    if (startDate || endDate) {
      data.push([
        `Period: ${startDate ? new Date(startDate).toLocaleDateString('en-GB') : 'Any'} to ${
          endDate ? new Date(endDate).toLocaleDateString('en-GB') : 'Any'
        }`,
      ])
    }
    if (status) {
      data.push([`Status: ${status}`])
    }
    data.push([
      'Name',
      'Designation',
      'No of Days',
      'From Date',
      'To Date',
      'Status',
      'Leave Type',
      'Applied Date',
      'Reason',
      'Comments',
    ])

    leaves.forEach((leave) => {
      data.push([
        leave.register_id.fullName,
        leave.designation_id.name,
        leave.noOfDays,
        new Date(leave.fromDate).toLocaleDateString('en-GB'),
        new Date(leave.toDate).toLocaleDateString('en-GB'),
        leave.status,
        leave.leaveType,
        leave.metadata?.created?.datetime
          ? new Date(leave.metadata.created.datetime.split(' ')[0]).toLocaleDateString('en-GB')
          : 'N/A',
        leave.content,
        leave.comments || 'No comments',
      ])
    })

    return data
  }

  const handleExport = () => {
    const wb = XLSX.utils.book_new()
    const ws = XLSX.utils.aoa_to_sheet(prepareExcelData())

    const columnWidths = [
      { wch: 20 }, // Name
      { wch: 15 }, // Designation
      { wch: 10 }, // No of Days
      { wch: 12 }, // From Date
      { wch: 12 }, // To Date
      { wch: 10 }, // Status
      { wch: 15 }, // Leave Type
      { wch: 12 }, // Applied Date
      { wch: 30 }, // Reason
      { wch: 20 }, // Comments
    ]
    ws['!cols'] = columnWidths

    XLSX.utils.book_append_sheet(wb, ws, 'Leaves')
    XLSX.writeFile(wb, 'Leave_Management_Report.xlsx')
  }

  const indexOfLastLeave = currentPage * itemsPerPage
  const indexOfFirstLeave = indexOfLastLeave - itemsPerPage
  const currentLeaves = leaves.slice(indexOfFirstLeave, indexOfLastLeave)
  const totalPages = Math.ceil(leaves.length / itemsPerPage)

  const Pagination = () => {
    return (
      <div className="d-flex justify-content-end mt-3">
        <CButtonGroup>
          <CButton
            color="primary"
            onClick={() => setCurrentPage((prev) => Math.max(1, prev - 1))}
            disabled={currentPage === 1}
          >
            Previous
          </CButton>
          <CButton disabled>
            Page {currentPage} of {totalPages || 1}
          </CButton>
          <CButton
            color="primary"
            onClick={() => setCurrentPage((prev) => Math.min(totalPages, prev + 1))}
            disabled={currentPage === totalPages || totalPages === 0}
          >
            Next
          </CButton>
        </CButtonGroup>
      </div>
    )
  }

  return (
    <CCard>
      <CCardHeader>Leave Management List</CCardHeader>
      <CCardBody>
        <CForm>
          <CRow className="mb-3 g-3">
            {userRole === 'admin' && (
              <>
                <CCol md={4}>
                  <CFormLabel className="mb-2">Name</CFormLabel>
                  <Select
                    value={nameOptions.find((option) => option.value === name)}
                    onChange={(selectedOption) =>
                      setName(selectedOption ? selectedOption.value : '')
                    }
                    options={nameOptions}
                    isClearable
                    isSearchable
                    placeholder="Select Name"
                  />
                </CCol>
                <CCol md={4}>
                  <CFormLabel className="mb-2">Designation</CFormLabel>
                  <Select
                    value={designationOptions.find((option) => option.value === designation)}
                    onChange={(selectedOption) =>
                      setDesignation(selectedOption ? selectedOption.value : '')
                    }
                    options={designationOptions}
                    isClearable
                    isSearchable
                    placeholder="Select Designation"
                  />
                </CCol>
                <CCol md={4}>
                  <CFormLabel className="mb-2">Status</CFormLabel>
                  <CFormSelect value={status} onChange={(e) => setStatus(e.target.value)}>
                    <option value="">Select Status</option>
                    <option value="Pending">Pending</option>
                    <option value="Approved">Approved</option>
                    <option value="Rejected">Rejected</option>
                  </CFormSelect>
                </CCol>
              </>
            )}
            <CCol md={4}>
              <CFormLabel className="mb-2">Start Date</CFormLabel>
              <CFormInput
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
              />
            </CCol>
            <CCol md={4}>
              <CFormLabel className="mb-2">End Date</CFormLabel>
              <CFormInput
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                min={startDate}
              />
            </CCol>
          </CRow>
          <CButton onClick={handleSearch} color="primary" className="mt-2">
            Search
          </CButton>
        </CForm>

        {showHeaders && leaves.length > 0 && (
          <div className="d-flex justify-content-between align-items-center mt-3">
            <div>
              <h6>Total Records: {leaves.length}</h6>
            </div>
            <CButton color="primary" onClick={handleExport}>
              Export to Excel
            </CButton>
          </div>
        )}

        {loading ? (
          <div className="text-center mt-4">
            <CSpinner />
          </div>
        ) : (
          <>
            <div id="leave-report-table">
              {showHeaders && leaves.length > 0 && (
                <div className="text-center mb-4">
                  <h5 className="mb-1 fw-bold text-primary">{institutionDetails.college_name}</h5>
                  <p className="small text-muted mb-3">{institutionDetails.college_address}</p>
                  <h3 className="mb-1 fw-bold small text-bold">
                    {institutionDetails.report_title}
                  </h3>
                </div>
              )}
              <div className="d-print-none">
                <CTable className="mt-4" hover responsive>
                  {showHeaders && (
                    <CTableHead>
                      <CTableRow>
                        {getTableHeaders().map((header, index) => (
                          <CTableHeaderCell key={index} style={{ width: header.width }}>
                            {header.title}
                          </CTableHeaderCell>
                        ))}
                      </CTableRow>
                    </CTableHead>
                  )}
                  <CTableBody>
                    {currentLeaves.map((leave) => (
                      <CTableRow key={leave._id}>
                        <CTableDataCell>{leave.register_id.fullName}</CTableDataCell>
                        <CTableDataCell>{leave.designation_id.name}</CTableDataCell>
                        <CTableDataCell>{leave.noOfDays}</CTableDataCell>
                        <CTableDataCell>
                          {new Date(leave.fromDate).toLocaleDateString('en-GB')} -{' '}
                          {new Date(leave.toDate).toLocaleDateString('en-GB')}
                        </CTableDataCell>
                        <CTableDataCell>{leave.status}</CTableDataCell>
                        <CTableDataCell>{leave.leaveType}</CTableDataCell>
                        <CTableDataCell>
                          {leave.metadata?.created?.datetime
                            ? new Date(
                                leave.metadata.created.datetime.split(' ')[0],
                              ).toLocaleDateString('en-GB')
                            : 'N/A'}
                        </CTableDataCell>
                        <CTableDataCell className="text-nowrap">
                          <CButtonGroup size="sm">
                            <CButton
                              color="info"
                              onClick={() => setViewModal({ show: true, leave })}
                            >
                              View
                            </CButton>
                            {leave.status === 'Pending' && (
                              <CButton
                                color="warning"
                                onClick={() => setEditModal({ show: true, leave })}
                              >
                                Edit
                              </CButton>
                            )}
                            {isCreator(leave) && leave.status === 'Pending' && (
                              <CButton
                                color="danger"
                                onClick={() => setDeleteModal({ show: true, leaveId: leave._id })}
                              >
                                Delete
                              </CButton>
                            )}
                          </CButtonGroup>
                        </CTableDataCell>
                      </CTableRow>
                    ))}
                  </CTableBody>
                </CTable>
              </div>

              {/* Print-only version - excludes actions column, includes detailed fields */}
              <div className="d-none d-print-block">
                <div className="text-center mb-4">
                  <h5 className="mb-1 fw-bold text-primary">{institutionDetails.college_name}</h5>
                  <p className="small text-muted mb-3">{institutionDetails.college_address}</p>
                  <h3 className="mb-1 fw-bold small text-bold">
                    {institutionDetails.report_title}
                  </h3>
                  <div className="text-start mt-3">
                    {(startDate || endDate) && (
                      <p className="mb-1">
                        <strong>Period:</strong>{' '}
                        {startDate ? new Date(startDate).toLocaleDateString('en-GB') : 'Any'} to{' '}
                        {endDate ? new Date(endDate).toLocaleDateString('en-GB') : 'Any'}
                      </p>
                    )}
                    {status && (
                      <p className="mb-1">
                        <strong>Status:</strong> {status}
                      </p>
                    )}
                  </div>
                </div>
                <CTable className="mt-4" hover responsive>
                  <CTableHead>
                    <CTableRow>
                      <CTableHeaderCell style={{ width: '15%' }}>Name</CTableHeaderCell>
                      <CTableHeaderCell style={{ width: '15%' }}>Designation</CTableHeaderCell>
                      <CTableHeaderCell style={{ width: '10%' }}>No of Days</CTableHeaderCell>
                      <CTableHeaderCell style={{ width: '15%' }}>From Date</CTableHeaderCell>
                      <CTableHeaderCell style={{ width: '15%' }}>To Date</CTableHeaderCell>
                      <CTableHeaderCell style={{ width: '10%' }}>Status</CTableHeaderCell>
                      <CTableHeaderCell style={{ width: '15%' }}>Type of Leave</CTableHeaderCell>
                      <CTableHeaderCell style={{ width: '5%' }}>Applied Date</CTableHeaderCell>
                      <CTableHeaderCell>Reason</CTableHeaderCell>
                      <CTableHeaderCell>Comments</CTableHeaderCell>
                    </CTableRow>
                  </CTableHead>
                  <CTableBody>
                    {leaves.map((leave) => (
                      <CTableRow key={leave._id}>
                        <CTableDataCell>{leave.register_id.fullName}</CTableDataCell>
                        <CTableDataCell>{leave.designation_id.name}</CTableDataCell>
                        <CTableDataCell>{leave.noOfDays}</CTableDataCell>
                        <CTableDataCell>
                          {new Date(leave.fromDate).toLocaleDateString('en-GB')}
                        </CTableDataCell>
                        <CTableDataCell>
                          {new Date(leave.toDate).toLocaleDateString('en-GB')}
                        </CTableDataCell>
                        <CTableDataCell>{leave.status}</CTableDataCell>
                        <CTableDataCell>{leave.leaveType}</CTableDataCell>
                        <CTableDataCell>
                          {leave.metadata?.created?.datetime
                            ? new Date(
                                leave.metadata.created.datetime.split(' ')[0],
                              ).toLocaleDateString('en-GB')
                            : 'N/A'}
                        </CTableDataCell>
                        <CTableDataCell>{leave.content}</CTableDataCell>
                        <CTableDataCell>{leave.comments || 'No comments'}</CTableDataCell>
                      </CTableRow>
                    ))}
                  </CTableBody>
                </CTable>
              </div>
            </div>
            {/* Add pagination component */}
            {leaves.length > 0 && <Pagination />}
          </>
        )}
      </CCardBody>
      <CModal visible={viewModal.show} onClose={() => setViewModal({ show: false, leave: null })}>
        <CModalHeader closeButton>View Leave Details</CModalHeader>
        <CModalBody>
          {viewModal.leave && (
            <div>
              <CRow className="mb-3">
                <CCol md={6}>
                  <strong>From:</strong> {formatDate(viewModal.leave.fromDate)}
                </CCol>
                <CCol md={6}>
                  <strong>To:</strong> {formatDate(viewModal.leave.toDate)}
                </CCol>
              </CRow>
              <CRow className="mb-3">
                <CCol md={6}>
                  <strong>Name:</strong> {viewModal.leave.register_id.fullName}
                </CCol>
                <CCol md={6}>
                  <strong>Designation:</strong> {viewModal.leave.designation_id.name}
                </CCol>
              </CRow>
              <CRow className="mb-3">
                <CCol md={6}>
                  <strong>Type of Leave:</strong> {viewModal.leave.leaveType}
                </CCol>
                <CCol md={6}>
                  <strong>No of Days:</strong> {viewModal.leave.noOfDays}
                </CCol>
              </CRow>
              <CRow className="mb-3">
                <CCol md={12}>
                  <strong>Reason:</strong> {viewModal.leave.content}
                </CCol>
              </CRow>
              <CRow className="mb-3">
                <CCol md={6}>
                  <strong>Status:</strong> {viewModal.leave.status}
                </CCol>
              </CRow>
              <CRow className="mb-3">
                <CCol md={12}>
                  <strong>Comments:</strong> {viewModal.leave.comments || 'No comments'}
                </CCol>
              </CRow>
            </div>
          )}
        </CModalBody>
        <CModalFooter>
          <CButton color="secondary" onClick={() => setViewModal({ show: false, leave: null })}>
            Close
          </CButton>
        </CModalFooter>
      </CModal>
      <CModal
        visible={editModal.show}
        onClose={() => setEditModal({ show: false, leave: null })}
        size="lg"
      >
        <CModalHeader closeButton>Edit Leave Request</CModalHeader>
        <CModalBody>
          {editModal.leave && (
            <CForm>
              <CRow className="mb-3">
                <CCol md={6}>
                  <CFormLabel>Name</CFormLabel>
                  <CFormInput
                    type="text"
                    value={editModal.leave.register_id?.fullName || ''}
                    readOnly
                    className="bg-light"
                  />
                </CCol>
                <CCol md={6}>
                  <CFormLabel>Designation</CFormLabel>
                  <CFormInput
                    type="text"
                    value={editModal.leave.designation_id?.name || ''}
                    readOnly
                    className="bg-light"
                  />
                </CCol>
              </CRow>
              <CRow className="mb-3">
                <CCol md={4}>
                  <CFormLabel>Leave Type</CFormLabel>
                  <CFormSelect
                    name="leaveType"
                    value={editFormData.leaveType}
                    onChange={handleEditFormChange}
                    disabled={userRole === 'admin'}
                    className={userRole === 'admin' ? 'bg-light' : ''}
                  >
                    <option value="">Select Leave Type</option>
                    <option value="Medical Leave">Medical Leave</option>
                    <option value="Casual Leave">Casual Leave</option>
                    <option value="Compensatory Off">Compensatory Off</option>
                    <option value="Other">Other</option>
                  </CFormSelect>
                </CCol>
                <CCol md={3}>
                  <CFormLabel>From Date</CFormLabel>
                  <CFormInput
                    type="date"
                    name="fromDate"
                    value={editFormData.fromDate}
                    onChange={handleEditFormChange}
                    disabled={userRole === 'admin'}
                    className={userRole === 'admin' ? 'bg-light' : ''}
                  />
                </CCol>
                <CCol md={3}>
                  <CFormLabel>To Date</CFormLabel>
                  <CFormInput
                    type="date"
                    name="toDate"
                    value={editFormData.toDate}
                    onChange={handleEditFormChange}
                    disabled={userRole === 'admin'}
                    className={userRole === 'admin' ? 'bg-light' : ''}
                  />
                </CCol>
                <CCol md={2}>
                  <CFormLabel>Total Days</CFormLabel>
                  <CFormInput
                    type="number"
                    name="noOfDays"
                    value={editFormData.noOfDays}
                    readOnly
                    className="bg-light"
                  />
                </CCol>
              </CRow>
              <CRow className="mb-3">
                <CCol md={12}>
                  <CFormLabel>Reason for Leave</CFormLabel>
                  <CFormTextarea
                    name="content"
                    value={editFormData.content}
                    onChange={handleEditFormChange}
                    rows="5"
                    disabled={userRole === 'admin'}
                    className={userRole === 'admin' ? 'bg-light' : ''}
                  />
                </CCol>
              </CRow>
              {/* Status and Comments - Only visible to admins */}
              {userRole === 'admin' && (
                <CRow className="mb-3">
                  <CCol md={6}>
                    <CFormLabel>Status</CFormLabel>
                    <CFormSelect
                      name="status"
                      value={editFormData.status}
                      onChange={handleEditFormChange}
                    >
                      <option value="Pending">Pending</option>
                      <option value="Approved">Approved</option>
                      <option value="Rejected">Rejected</option>
                    </CFormSelect>
                  </CCol>
                  <CCol md={6}>
                    <CFormLabel>Comments (Admin)</CFormLabel>
                    <CFormTextarea
                      name="comments"
                      value={editFormData.comments}
                      onChange={handleEditFormChange}
                      rows="5"
                    />
                  </CCol>
                </CRow>
              )}
            </CForm>
          )}
        </CModalBody>
        <CModalFooter>
          <CButton color="primary" onClick={handleEditSubmit}>
            Update
          </CButton>
          <CButton color="secondary" onClick={() => setEditModal({ show: false, leave: null })}>
            Cancel
          </CButton>
        </CModalFooter>
      </CModal>
      <CModal
        visible={deleteModal.show}
        onClose={() => setDeleteModal({ show: false, leaveId: null })}
      >
        <CModalHeader closeButton>Confirm Delete</CModalHeader>
        <CModalBody>Are you sure you want to delete this leave?</CModalBody>
        <CModalFooter>
          <CButton color="danger" onClick={() => handleDelete(deleteModal.leaveId)}>
            Delete
          </CButton>
          <CButton color="secondary" onClick={() => setDeleteModal({ show: false, leaveId: null })}>
            Cancel
          </CButton>
        </CModalFooter>
      </CModal>
    </CCard>
  )
}

export default LeaveManagementList
