import React, { useState, useEffect } from 'react'
import axios from 'axios'
import Select from 'react-select'
import {
  CCard,
  CCardBody,
  CCardHeader,
  CForm,
  CFormLabel,
  CFormInput,
  CButton,
  CCol,
  CRow,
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
} from '@coreui/react'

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

  useEffect(() => {
    fetchDesignations()
    fetchNames()
    const role = localStorage.getItem('userRole')
    setUserRole(role)
  }, [])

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
          ? new Date(leave.metadata.created.datetime).toLocaleDateString('en-GB')
          : 'N/A',
      }))
      setLeaves(formattedLeaves)
    } catch (error) {
      console.error('Error fetching leaves:', error)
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
    await fetchLeaves()
    setShowHeaders(true)
  }

  const handleDelete = async (leaveId) => {
    try {
      const token = localStorage.getItem('token')
      const userId = localStorage.getItem('userId')
      const leave = leaves.find((leave) => leave._id === leaveId)
      if (leave.metadata?.created?.user_id !== userId) {
        console.error('Unauthorized action: Only the creator can delete this leave request')
        return
      }
      await axios.delete(`/api/leaves/${leaveId}`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      })
      setDeleteModal({ show: false, leaveId: null })
      fetchLeaves()
    } catch (error) {
      console.error('Error deleting leave:', error)
    }
  }

  const getTableHeaders = () => {
    return [
      { width: '15%', title: 'From - To' },
      { width: '10%', title: 'Status' },
      { width: '15%', title: 'Name' },
      { width: '15%', title: 'Designation' },
      { width: '10%', title: 'No of Days' },
      { width: '15%', title: 'Type of Leave' },
      { width: '10%', title: 'Applied Date' },
      { width: '10%', title: 'Actions' },
    ]
  }

  const isCreator = (leave) => {
    const userRole = localStorage.getItem('userRole')
    return userRole === 'faculty' || userRole === 'student'
  }

  return (
    <CCard>
      <CCardHeader>Leave Management List</CCardHeader>
      <CCardBody>
        <CForm>
          <CRow className="mb-3">
            {userRole === 'admin' && (
              <>
                <CCol md={4}>
                  <CFormLabel>Name</CFormLabel>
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
                  <CFormLabel>Designation</CFormLabel>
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
                  <CFormLabel>Status</CFormLabel>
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
              <CFormLabel>Start Date</CFormLabel>
              <CFormInput
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
              />
            </CCol>
            <CCol md={4}>
              <CFormLabel>End Date</CFormLabel>
              <CFormInput
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
              />
            </CCol>
          </CRow>
          <CButton onClick={handleSearch} color="primary">
            Search
          </CButton>
        </CForm>
        {loading ? (
          <div className="text-center mt-4">
            <CSpinner />
          </div>
        ) : (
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
              {leaves.map((leave) => (
                <CTableRow key={leave._id}>
                  <CTableDataCell>
                    {new Date(leave.fromDate).toLocaleDateString('en-GB')} -{' '}
                    {new Date(leave.toDate).toLocaleDateString('en-GB')}
                  </CTableDataCell>
                  <CTableDataCell>{leave.status}</CTableDataCell>
                  <CTableDataCell>{leave.register_id.fullName}</CTableDataCell>
                  <CTableDataCell>{leave.designation_id.name}</CTableDataCell>
                  <CTableDataCell>{leave.noOfDays}</CTableDataCell>
                  <CTableDataCell>{leave.leaveType}</CTableDataCell>
                  <CTableDataCell>{leave.appliedDate}</CTableDataCell>
                  <CTableDataCell>
                    <CButton
                      color="info"
                      size="sm"
                      onClick={() => setViewModal({ show: true, leave })}
                    >
                      View
                    </CButton>
                    <CButton
                      color="warning"
                      size="sm"
                      onClick={() => setEditModal({ show: true, leave })}
                    >
                      Edit
                    </CButton>
                    {isCreator(leave) && leave.status === 'Pending' && (
                      <CButton
                        color="danger"
                        size="sm"
                        onClick={() => setDeleteModal({ show: true, leaveId: leave._id })}
                      >
                        Delete
                      </CButton>
                    )}
                  </CTableDataCell>
                </CTableRow>
              ))}
            </CTableBody>
          </CTable>
        )}
      </CCardBody>

      <CModal visible={viewModal.show} onClose={() => setViewModal({ show: false, leave: null })}>
        <CModalHeader closeButton>View Leave Details</CModalHeader>
        <CModalBody>
          {viewModal.leave && (
            <div>
              <p>
                <strong>From:</strong>{' '}
                {new Date(viewModal.leave.fromDate).toLocaleDateString('en-GB')}{' '}
              </p>
              <p>
                <strong>To:</strong> {new Date(viewModal.leave.toDate).toLocaleDateString('en-GB')}
              </p>
              <p>
                <strong>Status:</strong> {viewModal.leave.status}
              </p>
              <p>
                <strong>Name:</strong> {viewModal.leave.register_id.fullName}
              </p>
              <p>
                <strong>Designation:</strong> {viewModal.leave.designation_id.name}
              </p>
              <p>
                <strong>No of Days:</strong> {viewModal.leave.noOfDays}
              </p>
              <p>
                <strong>Type of Leave:</strong> {viewModal.leave.leaveType}
              </p>
              <p>
                <strong>Comments:</strong> {viewModal.leave.comments}
              </p>
              <p>
                <strong>Reason:</strong> {viewModal.leave.content}
              </p>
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
