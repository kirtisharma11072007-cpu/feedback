import React, { useState, useEffect } from 'react'
import axios from 'axios'
import Select from 'react-select'
import {
  CCard,
  CCardBody,
  CForm,
  CFormLabel,
  CFormInput,
  CFormTextarea,
  CFormSelect,
  CButton,
  CCol,
} from '@coreui/react'
import { toast } from 'react-toastify'

const NotificationForm = () => {
  const [title, setTitle] = useState('')
  const [content, setContent] = useState('')
  const [visibleTo, setVisibleTo] = useState([])
  const [displayAt, setDisplayAt] = useState('headers')
  const [priority, setPriority] = useState(false)
  const [dateFrom, setDateFrom] = useState(
    new Date(new Date().setDate(new Date().getDate() - 1)).toISOString().split('T')[0],
  )
  const [dateTo, setDateTo] = useState(new Date().toISOString().split('T')[0])
  const [designations, setDesignations] = useState([])

  const resetForm = () => {
    setTitle('')
    setContent('')
    setVisibleTo([])
    setDisplayAt('headers')
    setPriority(false)
    setDateFrom(new Date(new Date().setDate(new Date().getDate() - 1)).toISOString().split('T')[0])
    setDateTo(new Date().toISOString().split('T')[0])
  }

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

  const handleSubmit = (e) => {
    e.preventDefault()
    const token = localStorage.getItem('token')
    if (!token) {
      toast.error('Authentication token not found')
      return
    }
    if (!displayAt) {
      toast.error('Display At field is required')
      return
    }
    const notification = { title, content, visibleTo, displayAt, priority, dateFrom, dateTo }
    axios
      .post('/api/notifications', notification, {
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      })
      .then((response) => {
        toast.success('Notification created successfully')
        resetForm() // Reset form after successful submission
      })
      .catch((error) => {
        toast.error('Error creating notification')
      })
  }

  return (
    <CCard className="mb-4">
      <CCardBody>
        <CForm onSubmit={handleSubmit} className="row g-3">
          <CCol md={6}>
            <CFormLabel>Date From</CFormLabel>
            <CFormInput
              type="date"
              value={dateFrom}
              onChange={(e) => setDateFrom(e.target.value)}
              required
            />
          </CCol>
          <CCol md={6}>
            <CFormLabel>Date To</CFormLabel>
            <CFormInput
              type="date"
              value={dateTo}
              onChange={(e) => setDateTo(e.target.value)}
              required
            />
          </CCol>
          <CCol md={6}>
            <CFormLabel>Visible To</CFormLabel>

            <Select
              isMulti
              value={designations
                .filter((designation) => visibleTo.includes(designation._id))
                .map((designation) => ({
                  value: designation._id,
                  label: designation.name,
                }))}
              onChange={(selectedOptions) => {
                if (displayAt === 'Login') {
                  setVisibleTo(
                    selectedOptions
                      ? selectedOptions
                          .filter((option) => option.label === 'Guest')
                          .map((option) => option.value)
                      : [],
                  )
                } else {
                  setVisibleTo(selectedOptions ? selectedOptions.map((option) => option.value) : [])
                }
              }}
              options={
                displayAt === 'Login'
                  ? designations
                      .filter((designation) => designation.name === 'Guest')
                      .map((designation) => ({
                        value: designation._id,
                        label: designation.name,
                      }))
                  : designations.map((designation) => ({
                      value: designation._id,
                      label: designation.name,
                    }))
              }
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
              value={displayAt}
              onChange={(e) => {
                setDisplayAt(e.target.value)
                if (e.target.value === 'Login') {
                  setVisibleTo(
                    designations
                      .filter((designation) => designation.name === 'Guest')
                      .map((designation) => designation._id),
                  )
                }
              }}
              required
            >
              <option value="Headers">Headers</option>
              <option value="Dashboard">Dashboard</option>
              <option value="Login">Login</option>
              <option value="Notification-page">Notification Page</option>
            </CFormSelect>
          </CCol>
          <CCol md={6}>
            <CFormLabel>Title</CFormLabel>
            <CFormInput
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              required
            />
          </CCol>
          <CCol md={6}>
            <CFormLabel>Content</CFormLabel>
            <CFormTextarea
              rows={5}
              value={content}
              onChange={(e) => setContent(e.target.value)}
              required
            />
          </CCol>
          <CCol md={6}>
            <CFormLabel>Priority</CFormLabel>
            <CFormSelect
              value={priority}
              onChange={(e) => setPriority(e.target.value === 'true')}
              required
            >
              <option value="false">No</option>
              <option value="true">Yes</option>
            </CFormSelect>
          </CCol>
          <CCol xs={12}>
            <CButton type="submit" color="primary">
              Submit
            </CButton>
          </CCol>
        </CForm>
      </CCardBody>
    </CCard>
  )
}

export default NotificationForm
