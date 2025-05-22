import React, { useState, useEffect } from 'react'
import {
  CCard,
  CCardBody,
  CCardHeader,
  CCol,
  CRow,
  CTable,
  CButton,
  CModal,
  CModalHeader,
  CModalBody,
  CModalFooter,
  CForm,
  CFormInput,
  CFormTextarea,
} from '@coreui/react'
import axios from 'axios'
import { toast } from 'react-toastify'
import { useNavigate } from 'react-router-dom'
import ExportButtons from './ExportButtons'
import { formatDate } from '../utils'

const EventCalendar = () => {
  const navigate = useNavigate()
  const [events, setEvents] = useState([])
  const [isAdmin] = useState(localStorage.getItem('userRole') === 'admin')
  const [showModal, setShowModal] = useState(false)
  const [selectedEvent, setSelectedEvent] = useState(null)
  const [formData, setFormData] = useState({
    startDate: new Date().toISOString().split('T')[0],
    endDate: new Date().toISOString().split('T')[0],
    activityName: '',
    details: '',
  })

  const formatMonthYear = (dateString) => {
    if (!dateString) return ''
    const date = new Date(dateString)
    return date.toLocaleString('default', { month: 'long', year: 'numeric' })
  }

  const getAuthHeaders = () => {
    const token = localStorage.getItem('token')
    if (!token) {
      toast.error('Please login to continue')
      navigate('/login')
      return null
    }
    return {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    }
  }

  const fetchEvents = async () => {
    try {
      const headers = getAuthHeaders()
      if (!headers) return
      const response = await axios.get('/api/events', headers)
      setEvents(response.data)
    } catch (error) {
      if (error.response?.status === 401) {
        navigate('/login')
      }
      toast.error('Error fetching events')
    }
  }

  useEffect(() => {
    fetchEvents()
  }, [])

  const handleSubmit = async (e) => {
    e.preventDefault()
    try {
      const headers = getAuthHeaders()
      if (!headers) return

      const data = {
        dateRange: {
          startDate: formData.startDate,
          endDate: formData.endDate || formData.startDate,
        },
        activityName: formData.activityName,
        details: formData.details,
      }

      if (selectedEvent) {
        await axios.put(`/api/events/${selectedEvent._id}`, data, headers)
        toast.success('Event updated successfully')
      } else {
        await axios.post('/api/events', data, headers)
        toast.success('Event created successfully')
      }

      setShowModal(false)
      setSelectedEvent(null)
      setFormData({
        startDate: '',
        endDate: '',
        activityName: '',
        details: '',
      })
      fetchEvents()
    } catch (error) {
      if (error.response?.status === 401) {
        navigate('/login')
      }
      toast.error(error.response?.data?.message || 'Error saving event')
    }
  }

  const handleDelete = async (id) => {
    if (window.confirm('Are you sure you want to delete this event?')) {
      try {
        const headers = getAuthHeaders()
        if (!headers) return
        await axios.delete(`/api/events/${id}`, headers)
        toast.success('Event deleted successfully')
        fetchEvents()
      } catch (error) {
        if (error.response?.status === 401) {
          navigate('/login')
        }
        toast.error('Error deleting event')
      }
    }
  }

  const handleEdit = (event) => {
    setSelectedEvent(event)
    setFormData({
      startDate: new Date(event.dateRange.startDate).toISOString().split('T')[0],
      endDate: new Date(event.dateRange.endDate).toISOString().split('T')[0],
      activityName: event.activityName,
      details: event.details,
    })
    setShowModal(true)
  }

  const columns = [
    { key: 'monthYear', label: 'Month-Year', _style: { width: '15%' } },
    { key: 'dateRange', label: 'Date', _style: { width: '20%' } },
    { key: 'activityName', label: 'Activity Name', _style: { width: '25%' } },
    { key: 'details', label: 'Details', _style: { width: '25%' } },
    isAdmin && {
      key: 'actions',
      label: 'Actions',
      _style: { width: '10%' },
    },
  ].filter(Boolean)

  const items = events.map((event) => ({
    monthYear: formatMonthYear(event.dateRange.startDate),
    dateRange: `${formatDate(event.dateRange.startDate)} - ${formatDate(event.dateRange.endDate)}`,
    activityName: event.activityName,
    details: event.details,
    actions: isAdmin && (
      <div className="d-flex gap-2">
        <CButton color="primary" size="sm" onClick={() => handleEdit(event)}>
          Edit
        </CButton>
        <CButton color="danger" size="sm" onClick={() => handleDelete(event._id)}>
          Delete
        </CButton>
      </div>
    ),
  }))

  const prepareExcelData = () => {
    const headers = ['Month-Year', 'Date', 'Activity Name', 'Details']
    const data = [headers]

    events.forEach((event) => {
      data.push([
        formatMonthYear(event.dateRange.startDate),
        event.dateRange.startDate === event.dateRange.endDate
          ? formatDate(event.dateRange.startDate)
          : `${formatDate(event.dateRange.startDate)} - ${formatDate(event.dateRange.endDate)}`,
        event.activityName,
        event.details,
      ])
    })

    return data
  }

  return (
    <CRow>
      <CCol xs={12}>
        <CCard className="mb-4">
          <CCardHeader>
            <strong>Event Calendar</strong>
            <div className="float-end d-flex gap-2">
              <ExportButtons
                elementId="eventTable"
                filename="event-calendar"
                reportTitle="Event Calendar"
                excelData={prepareExcelData()}
                exportPdf={false}
              />
              {isAdmin && (
                <CButton
                  color="primary"
                  onClick={() => {
                    setSelectedEvent(null)
                    setFormData({
                      startDate: '',
                      endDate: '',
                      activityName: '',
                      details: '',
                    })
                    setShowModal(true)
                  }}
                >
                  Add New Event
                </CButton>
              )}
            </div>
          </CCardHeader>
          <CCardBody>
            <div id="eventTable">
              <CTable columns={columns} items={items} hover bordered responsive striped />
            </div>
          </CCardBody>
        </CCard>
      </CCol>

      <CModal visible={showModal} onClose={() => setShowModal(false)}>
        <CForm onSubmit={handleSubmit}>
          <CModalHeader closeButton>{selectedEvent ? 'Edit Event' : 'Add New Event'}</CModalHeader>
          <CModalBody>
            <div className="mb-3">
              <CFormInput
                type="date"
                label="Start Date"
                value={formData.startDate}
                onChange={(e) => setFormData({ ...formData, startDate: e.target.value })}
                required
              />
            </div>
            <div className="mb-3">
              <CFormInput
                type="date"
                label="End Date"
                value={formData.endDate}
                onChange={(e) => setFormData({ ...formData, endDate: e.target.value })}
              />
            </div>
            <div className="mb-3">
              <CFormInput
                label="Activity Name"
                value={formData.activityName}
                onChange={(e) => setFormData({ ...formData, activityName: e.target.value })}
                required
              />
            </div>
            <div className="mb-3">
              <CFormTextarea
                label="Details"
                value={formData.details}
                onChange={(e) => setFormData({ ...formData, details: e.target.value })}
                required
              />
            </div>
          </CModalBody>
          <CModalFooter>
            <CButton color="secondary" onClick={() => setShowModal(false)}>
              Cancel
            </CButton>
            <CButton color="primary" type="submit">
              {selectedEvent ? 'Update' : 'Save'}
            </CButton>
          </CModalFooter>
        </CForm>
      </CModal>
    </CRow>
  )
}

export default EventCalendar
