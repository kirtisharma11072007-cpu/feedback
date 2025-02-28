import React, { useState, useEffect } from 'react'
import axios from 'axios'
import {
  CCard,
  CCardBody,
  CForm,
  CFormLabel,
  CFormInput,
  CButton,
  CCol,
  CAlert,
  CTable,
  CTooltip,
  CTableHeaderCell,
  CButtonGroup,
  CModal,
  CModalHeader,
  CFormTextarea,
  CModalBody,
  CModalFooter,
  CFormSelect,
} from '@coreui/react'
import { toast } from 'react-toastify'
import { useNavigate } from 'react-router-dom'
import Select from 'react-select'

const NotificationList = () => {
  const [notifications, setNotifications] = useState([])
  const navigate = useNavigate()
  const [userRole, setUserRole] = useState('')
  const isAdmin = () => userRole === 'admin'
  const [dateFrom, setDateFrom] = useState(
    new Date(new Date().setDate(new Date().getDate() - 1)).toISOString().split('T')[0],
  )
  const [dateTo, setDateTo] = useState(new Date().toISOString().split('T')[0])
  const [error, setError] = useState(null)
  const [showTable, setShowTable] = useState(false)
  const [currentPage, setCurrentPage] = useState(1)
  const [itemsPerPage] = useState(10)
  const [deleteModal, setDeleteModal] = useState({ show: false, id: null })
  const [editModal, setEditModal] = useState({ show: false, notification: null })
  const [editFormData, setEditFormData] = useState({
    title: '',
    content: '',
    visibleTo: [],
    displayAt: '',
    priority: false,
    dateFrom: '',
    dateTo: '',
  })
  const [designations, setDesignations] = useState([])

  const isCreator = (notification) => {
    const userId = localStorage.getItem('userId')
    return notification.createdBy === userId
  }

  useEffect(() => {
    const token = localStorage.getItem('token')
    const role = localStorage.getItem('userRole')

    if (!token) {
      toast.error('Please login to continue')
      navigate('/login')
      return
    }

    setUserRole(role)
  }, [navigate])

  useEffect(() => {
    const fetchDesignations = async () => {
      try {
        const token = localStorage.getItem('token')
        if (!token) throw new Error('Authentication token not found')

        const response = await axios.get('/api/designations', {
          headers: {
            Authorization: `Bearer ${token}`,
            'Content-Type': 'application/json',
          },
        })

        setDesignations(response.data)
      } catch (error) {
        console.error('Error fetching designations:', error)
        toast.error('Error fetching designations')
      }
    }

    fetchDesignations()
  }, [])

  const fetchNotifications = () => {
    const token = localStorage.getItem('token')
    if (!token) {
      toast.error('Authentication token not found')
      return
    }

    const fromDate = new Date(dateFrom)
    const toDate = new Date(dateTo)

    if (fromDate > toDate) {
      toast.error('From date cannot be greater than To date')
      return
    }

    axios
      .get('/api/notifications', {
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      })
      .then((response) => {
        const filteredNotifications = response.data.filter((notification) => {
          if (notification.is_deleted || notification.is_disabled) return false

          const notificationStart = new Date(notification.dateFrom)
          const notificationEnd = new Date(notification.dateTo)
          const filterStart = new Date(dateFrom)
          const filterEnd = new Date(dateTo)

          notificationStart.setHours(0, 0, 0, 0)
          notificationEnd.setHours(23, 59, 59, 999)
          filterStart.setHours(0, 0, 0, 0)
          filterEnd.setHours(23, 59, 59, 999)

          return notificationStart <= filterEnd && notificationEnd >= filterStart
        })

        if (filteredNotifications.length === 0) {
          toast.info('No notifications found for the selected date range')
        }

        const sortedNotifications = filteredNotifications.sort((a, b) => {
          if (a.priority !== b.priority) {
            return a.priority ? -1 : 1 // Priority Yes comes first
          }
          return new Date(b.dateFrom) - new Date(a.dateFrom)
        })

        setNotifications(sortedNotifications)
        setShowTable(true)
        setCurrentPage(1)
      })
      .catch((error) => {
        console.error('Error:', error)
        setError('Error fetching notifications')
        toast.error('Error fetching notifications')
      })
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

  const truncateText = (text, wordLimit = 200) => {
    if (!text) return 'N/A'
    const words = text.split(/\s+/)
    if (words.length > wordLimit) {
      return words.slice(0, wordLimit).join(' ') + '...'
    }
    return text
  }

  const tooltipStyle = {
    '--cui-tooltip-max-width': '800px',
    whiteSpace: 'pre-wrap',
    wordBreak: 'break-word',
  }

  const handleDelete = (id) => {
    setDeleteModal({ show: true, id })
  }

  const confirmDelete = () => {
    const token = localStorage.getItem('token')
    if (!token) {
      toast.error('Authentication token not found')
      return
    }
    axios
      .delete(`/api/notifications/${deleteModal.id}`, {
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      })
      .then(() => {
        toast.success('Notification deleted successfully')
        fetchNotifications()
        setDeleteModal({ show: false, id: null })
      })
      .catch((error) => {
        toast.error('Error deleting notification')
      })
  }

  const handleEdit = (notification) => {
    setEditFormData({
      title: notification.title,
      content: notification.content,
      visibleTo: notification.visibleTo,
      displayAt: notification.displayAt,
      priority: notification.priority,
      dateFrom: notification.dateFrom.split('T')[0],
      dateTo: notification.dateTo.split('T')[0],
    })
    setEditModal({ show: true, notification })
  }

  const handleUpdate = () => {
    const token = localStorage.getItem('token')
    if (!token) {
      toast.error('Authentication token not found')
      return
    }
    const updatedNotification = {
      ...editFormData,
      dateFrom: new Date(editFormData.dateFrom).toISOString(),
      dateTo: new Date(editFormData.dateTo).toISOString(),
    }
    axios
      .put(`/api/notifications/${editModal.notification._id}`, updatedNotification, {
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      })
      .then(() => {
        toast.success('Notification updated successfully')
        fetchNotifications()
        setEditModal({ show: false, notification: null })
      })
      .catch((error) => {
        toast.error('Error updating notification')
      })
  }

  const getDesignationNames = (ids) => {
    return ids
      .map((id) => {
        const designation = designations.find((d) => d._id === id)
        return designation ? designation.name : id
      })
      .join(', ')
  }

  const indexOfLastItem = currentPage * itemsPerPage
  const indexOfFirstItem = indexOfLastItem - itemsPerPage
  const currentNotifications = notifications.slice(indexOfFirstItem, indexOfLastItem)
  const totalPages = Math.ceil(notifications.length / itemsPerPage)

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
            Page {currentPage} of {totalPages}
          </CButton>
          <CButton
            color="primary"
            onClick={() => setCurrentPage((prev) => Math.min(totalPages, prev + 1))}
            disabled={currentPage === totalPages}
          >
            Next
          </CButton>
        </CButtonGroup>
      </div>
    )
  }

  const getTableHeaders = () => {
    const commonHeaders = [
      { width: '5%', title: 'S. No.' },
      { width: '20%', title: 'Title' },
      { width: '25%', title: 'Content' },
    ]
    if (isAdmin()) {
      return [
        ...commonHeaders,
        { width: '15%', title: 'Date From' },
        { width: '15%', title: 'Date To' },
        { width: '15%', title: 'Visible To' },
        { width: '10%', title: 'Display At' },
        { width: '10%', title: 'Priority' },
        { width: '10%', title: 'Actions' },
      ]
    }

    return [...commonHeaders, { width: '15%', title: 'Date' }]
  }

  useEffect(() => {
    console.log('Received notifications:', notifications)
  }, [notifications])

  return (
    <div>
      <h4 className="mb-4">Notifications</h4>
      {error && (
        <CAlert color="danger" dismissible onClose={() => setError(null)}>
          {error}
        </CAlert>
      )}
      <CCard className="mb-4">
        <CCardBody>
          <CForm className="row g-3">
            <CCol md={6}>
              <CFormLabel>Date From</CFormLabel>
              <CFormInput
                type="date"
                value={dateFrom}
                onChange={(e) => setDateFrom(e.target.value)}
              />
            </CCol>
            <CCol md={6}>
              <CFormLabel>Date To</CFormLabel>
              <CFormInput type="date" value={dateTo} onChange={(e) => setDateTo(e.target.value)} />
            </CCol>
            <CCol xs={12}>
              <CButton color="primary" onClick={fetchNotifications}>
                Filter
              </CButton>
            </CCol>
          </CForm>
        </CCardBody>
      </CCard>
      {showTable && (
        <CCard className="mt-4">
          <CCardBody>
            <CTable responsive striped className="align-middle">
              <thead>
                <tr>
                  {getTableHeaders().map((header, index) => (
                    <th key={index} style={{ width: header.width }}>
                      {header.title}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {currentNotifications.map((notification, index) => (
                  <tr key={notification._id}>
                    <td>{(currentPage - 1) * itemsPerPage + index + 1}</td>
                    <td>
                      <CTooltip content={notification.title} placement="top" style={tooltipStyle}>
                        <span>{truncateText(notification.title, 200)}</span>
                      </CTooltip>
                    </td>
                    <td>
                      <CTooltip content={notification.content} placement="top" style={tooltipStyle}>
                        <span>{truncateText(notification.content, 50)}</span>
                      </CTooltip>
                    </td>
                    <td>{formatDisplayDate(notification.dateFrom)}</td>
                    {isAdmin() && <td>{formatDisplayDate(notification.dateTo)}</td>}
                    {isAdmin() && (
                      <>
                        <td>
                          {notification.visibleTo
                            ? getDesignationNames(notification.visibleTo.filter((id) => id))
                            : 'None'}
                        </td>
                        <td className="text-capitalize">{notification.displayAt}</td>
                        <td>{notification.priority ? 'Yes' : 'No'}</td>
                        <td>
                          <div className="d-flex gap-2">
                            <CButton
                              color="info"
                              size="sm"
                              className="me-1"
                              onClick={() => handleEdit(notification)}
                            >
                              <i className="me-1"></i>
                              Edit
                            </CButton>
                            {isCreator(notification) && (
                              <CButton
                                color="danger"
                                size="sm"
                                onClick={() => handleDelete(notification._id)}
                              >
                                <i className="me-1"></i>
                                Delete
                              </CButton>
                            )}
                          </div>
                        </td>
                      </>
                    )}
                  </tr>
                ))}
              </tbody>
            </CTable>
            <Pagination />
          </CCardBody>
        </CCard>
      )}

      {isAdmin() && (
        <>
          <CModal
            visible={deleteModal.show}
            onClose={() => setDeleteModal({ show: false, id: null })}
          >
            <CModalHeader closeButton>Confirm Delete</CModalHeader>
            <CModalBody>Are you sure you want to delete this notification?</CModalBody>
            <CModalFooter>
              <CButton color="secondary" onClick={() => setDeleteModal({ show: false, id: null })}>
                Cancel
              </CButton>
              <CButton color="danger" onClick={confirmDelete}>
                Delete
              </CButton>
            </CModalFooter>
          </CModal>
          <CModal
            visible={editModal.show}
            onClose={() => setEditModal({ show: false, notification: null })}
            size="lg"
          >
            <CModalHeader closeButton>Edit Notification</CModalHeader>
            <CModalBody>
              <CForm className="row g-3">
                <CCol md={12}>
                  <CFormLabel>Title</CFormLabel>
                  <CFormInput
                    type="text"
                    value={editFormData.title}
                    onChange={(e) => setEditFormData({ ...editFormData, title: e.target.value })}
                  />
                </CCol>
                <CCol md={12}>
                  <CFormLabel>Content</CFormLabel>
                  <CFormTextarea
                    rows={5}
                    value={editFormData.content}
                    onChange={(e) => setEditFormData({ ...editFormData, content: e.target.value })}
                  />
                </CCol>
                <CCol md={6}>
                  <CFormLabel>Visible To</CFormLabel>
                  <Select
                    isMulti
                    value={designations
                      .filter((designation) => editFormData.visibleTo.includes(designation._id))
                      .map((designation) => ({
                        value: designation._id,
                        label: designation.name,
                      }))}
                    onChange={(selectedOptions) =>
                      setEditFormData({
                        ...editFormData,
                        visibleTo: selectedOptions
                          ? selectedOptions.map((option) => option.value)
                          : [],
                      })
                    }
                    options={designations.map((designation) => ({
                      value: designation._id,
                      label: designation.name,
                    }))}
                    isClearable
                    isSearchable
                    placeholder="Search and select designations..."
                    className="basic-multi-select"
                    classNamePrefix="select"
                  />
                </CCol>
                <CCol md={6}>
                  <CFormLabel>Display At</CFormLabel>
                  <CFormSelect
                    value={editFormData.displayAt}
                    onChange={(e) =>
                      setEditFormData({ ...editFormData, displayAt: e.target.value })
                    }
                    required
                  >
                    <option value="Headers">Headers</option>
                    <option value="Dashboard">Dashboard</option>
                    <option value="Login">Login</option>
                    <option value="Notification-page">Notification Page</option>
                  </CFormSelect>
                </CCol>
                <CCol md={6}>
                  <CFormLabel>Priority</CFormLabel>
                  <CFormSelect
                    value={editFormData.priority}
                    onChange={(e) =>
                      setEditFormData({ ...editFormData, priority: e.target.value === 'true' })
                    }
                    required
                  >
                    <option value="false">No</option>
                    <option value="true">Yes</option>
                  </CFormSelect>
                </CCol>
                <CCol md={6}>
                  <CFormLabel>Date From</CFormLabel>
                  <CFormInput
                    type="date"
                    value={editFormData.dateFrom}
                    onChange={(e) => setEditFormData({ ...editFormData, dateFrom: e.target.value })}
                  />
                </CCol>
                <CCol md={6}>
                  <CFormLabel>Date To</CFormLabel>
                  <CFormInput
                    type="date"
                    value={editFormData.dateTo}
                    onChange={(e) => setEditFormData({ ...editFormData, dateTo: e.target.value })}
                  />
                </CCol>
              </CForm>
            </CModalBody>
            <CModalFooter>
              <CButton
                color="secondary"
                onClick={() => setEditModal({ show: false, notification: null })}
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
    </div>
  )
}

export default NotificationList
