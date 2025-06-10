import React, { useState, useEffect } from 'react'
import {
  CCard,
  CCardBody,
  CCardHeader,
  CForm,
  CFormLabel,
  CFormSelect,
  CFormInput,
  CFormTextarea,
  CButton,
  CRow,
  CCol,
} from '@coreui/react'
import axios from 'axios'
import { toast } from 'react-toastify'
import 'react-toastify/dist/ReactToastify.css'

const LeaveManagement = () => {
  const [leaveType, setLeaveType] = useState('')
  const [startDate, setStartDate] = useState('')
  const [endDate, setEndDate] = useState('')
  const [totalLeaveDays, setTotalLeaveDays] = useState(0)
  const [reason, setReason] = useState('')
  const [status, setStatus] = useState('Pending')
  const [approvalComments, setApprovalComments] = useState('')
  const [appliedBy, setAppliedBy] = useState('')
  const [designation, setDesignation] = useState('')

  const isAdmin = () => localStorage.getItem('userRole') === 'admin'

  useEffect(() => {
    const fetchUserDetails = async () => {
      try {
        const token = localStorage.getItem('token')
        const response = await axios.get('/api/auth/me', {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        })
        const user = response.data.user
        setAppliedBy(user.fullName)
        setDesignation(user.designation_id.name)
      } catch (error) {
        console.error('Error fetching user details:', error)
      }
    }

    fetchUserDetails()
  }, [])

  useEffect(() => {
    handleDateChange()
  }, [startDate, endDate])

  useEffect(() => {
    const today = new Date().toISOString().split('T')[0]
    const tomorrow = new Date()
    tomorrow.setDate(tomorrow.getDate() + 1)
    const tomorrowStr = tomorrow.toISOString().split('T')[0]

    setStartDate(today)
    setEndDate(tomorrowStr)
  }, [])

  const handleDateChange = () => {
    if (startDate && endDate) {
      const start = new Date(startDate)
      const end = new Date(endDate)
      const diffTime = end - start
      const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24)) + 1
      setTotalLeaveDays(diffDays)
    } else {
      setTotalLeaveDays(0)
    }
  }

  const resetForm = () => {
    setLeaveType('')
    setStartDate('')
    setEndDate('')
    setTotalLeaveDays(0)
    setReason('')
    setStatus('Pending')
    setApprovalComments('')
  }

  const handleSubmit = async (e) => {
    e.preventDefault()

    // Validate dates
    const start = new Date(startDate)
    const end = new Date(endDate)

    if (end < start) {
      toast.error('End date cannot be before start date')
      return
    }

    if (totalLeaveDays <= 0) {
      toast.error('Total leave days must be greater than 0')
      return
    }

    try {
      const token = localStorage.getItem('token')
      const user = await axios.get('/api/auth/me', {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      })
      const leaveData = {
        register_id: user.data.user._id,
        designation_id: user.data.user.designation_id._id,
        leaveType,
        fromDate: startDate,
        toDate: endDate,
        noOfDays: totalLeaveDays,
        content: reason,
        status: status || 'Pending',
        comments: approvalComments || null,
      }
      await axios.post('/api/leaves', leaveData, {
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      })
      toast.success('Leave request submitted successfully')
      resetForm() // Reset the form after successful submission
    } catch (error) {
      console.error('Error submitting leave request:', error)
      toast.error('Failed to submit leave request')
    }
  }

  return (
    <CCard>
      <CCardHeader>Leave Management</CCardHeader>
      <CCardBody>
        <CForm onSubmit={handleSubmit}>
          <CRow className="mb-3">
            <CCol md={6}>
              <CFormLabel>Applied By</CFormLabel>
              <CFormInput type="text" value={appliedBy} readOnly className="bg-light" />
            </CCol>
            <CCol md={6}>
              <CFormLabel>Designation</CFormLabel>
              <CFormInput type="text" value={designation} readOnly className="bg-light" />
            </CCol>
          </CRow>
          <CRow className="mb-3">
            <CCol md={3}>
              <CFormLabel>Leave Type</CFormLabel>
              <CFormSelect value={leaveType} onChange={(e) => setLeaveType(e.target.value)}>
                <option value="">Select Leave Type</option>
                <option value="Medical Leave">Medical Leave</option>
                <option value="Casual Leave">Casual Leave</option>
                <option value="Compensatory Off">Compensatory Off</option>
                <option value="Other">Other</option>
              </CFormSelect>
            </CCol>
            <CCol md={3}>
              <CFormLabel>Start Date</CFormLabel>
              <CFormInput
                type="date"
                value={startDate}
                onChange={(e) => {
                  setStartDate(e.target.value)
                  handleDateChange()
                }}
              />
            </CCol>
            <CCol md={3}>
              <CFormLabel>End Date</CFormLabel>
              <CFormInput
                type="date"
                value={endDate}
                onChange={(e) => {
                  setEndDate(e.target.value)
                  handleDateChange()
                }}
                min={startDate} // Cannot be before start date
              />
            </CCol>
            <CCol md={3}>
              <CFormLabel>Total Leave Days</CFormLabel>
              <CFormInput type="number" value={totalLeaveDays} readOnly />
            </CCol>
          </CRow>
          <CRow className="mb-3">
            <CCol md={12}>
              <CFormLabel>Reason for Leave</CFormLabel>
              <CFormTextarea rows="3" value={reason} onChange={(e) => setReason(e.target.value)} />
            </CCol>
          </CRow>
          {isAdmin() && (
            <>
              <CRow className="mb-3">
                <CCol md={6}>
                  <CFormLabel>Status of Leave</CFormLabel>
                  <CFormSelect value={status} onChange={(e) => setStatus(e.target.value)}>
                    <option value="Pending">Pending</option>
                    <option value="Approved">Approved</option>
                    <option value="Rejected">Rejected</option>
                  </CFormSelect>
                </CCol>
              </CRow>
              <CRow className="mb-3">
                <CCol md={12}>
                  <CFormLabel>Approval Comments</CFormLabel>
                  <CFormTextarea
                    rows="3"
                    value={approvalComments}
                    onChange={(e) => setApprovalComments(e.target.value)}
                  />
                </CCol>
              </CRow>
            </>
          )}
          <CButton type="submit" color="primary">
            Submit
          </CButton>
        </CForm>
      </CCardBody>
    </CCard>
  )
}

export default LeaveManagement
