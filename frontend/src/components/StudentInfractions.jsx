import React, { useState, useEffect } from 'react'
import StudentSearch, { StudentDetailsModal } from './StudentSearch'
import {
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
} from '@coreui/react'
import axios from 'axios'
import { toast } from 'react-toastify'
import PropTypes from 'prop-types'

const InfractionModal = ({ show, onClose, student, staffName }) => {
  const [infractionData, setInfractionData] = useState({
    title: '',
    content: '',
    severity: '',
  })

  const handleInputChange = (field, value) => {
    setInfractionData((prev) => ({
      ...prev,
      [field]: value,
    }))
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    try {
      const payload = {
        ...infractionData,
        student_id: student._id,
        branch_id: student.branch_id._id,
        year_id: student.year_id._id,
        division_id: student.division_id._id,
        batch_id: student.batch_id?._id,
      }

      const token = localStorage.getItem('token')
      await axios.post('/api/infraction', payload, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      })

      toast.success('Infraction logged successfully')
      onClose()
    } catch (error) {
      console.error('Error creating infraction:', error)
      toast.error(error.response?.data?.message || 'Failed to create infraction')
    }
  }

  return (
    <CModal visible={show} onClose={onClose}>
      <CModalHeader closeButton>
        <h5>Log Infraction</h5>
      </CModalHeader>
      <CModalBody>
        <div className="mb-4">
          <div className="alert alert-info">
            <div className="row g-3">
              <div className="col-md-12">
                <strong>Staff Member:</strong> {staffName}
              </div>
              <div className="col-md-6">
                <strong>Student:</strong> {student?.fullName}
              </div>
              <div className="col-md-6">
                <strong>Roll No:</strong> {student?.rollNumber}
              </div>
              <div className="col-md-6">
                <strong>Branch:</strong> {student?.branch_id?.name}
              </div>
              <div className="col-md-6">
                <strong>Year:</strong> {student?.year_id?.name}
              </div>
              <div className="col-md-6">
                <strong>Division:</strong> {student?.division_id?.name}
              </div>
              <div className="col-md-6">
                <strong>Batch:</strong> {student?.batch_id?.name}
              </div>
            </div>
          </div>
        </div>

        <CForm onSubmit={handleSubmit}>
          <div className="mb-3">
            <CFormLabel>Title</CFormLabel>
            <CFormInput
              type="text"
              value={infractionData.title}
              onChange={(e) => handleInputChange('title', e.target.value)}
              placeholder="Enter infraction title"
              required
            />
          </div>

          <div className="mb-3">
            <CFormLabel>Content</CFormLabel>
            <CFormTextarea
              rows={4}
              value={infractionData.content}
              onChange={(e) => handleInputChange('content', e.target.value)}
              placeholder="Describe the infraction"
              required
            />
          </div>

          <div className="mb-3">
            <CFormLabel>Severity</CFormLabel>
            <CFormSelect
              value={infractionData.severity}
              onChange={(e) => handleInputChange('severity', e.target.value)}
              required
            >
              <option value="">Select Severity</option>
              <option value="Low">Low</option>
              <option value="Moderate">Moderate</option>
              <option value="Major">Major</option>
              <option value="Critical">Critical</option>
            </CFormSelect>
          </div>

          <div className="d-flex justify-content-end gap-2">
            <CButton color="secondary" onClick={onClose}>
              Cancel
            </CButton>
            <CButton color="primary" type="submit">
              Submit
            </CButton>
          </div>
        </CForm>
      </CModalBody>
    </CModal>
  )
}

const StudentInfractions = () => {
  const [infractionModal, setInfractionModal] = useState({
    show: false,
    student: null,
  })
  const [staffName, setStaffName] = useState('')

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
        setStaffName(user.fullName)
      } catch (error) {
        console.error('Error fetching user details:', error)
        toast.error('Failed to fetch user details')
      }
    }

    fetchUserDetails()
  }, [])

  const CustomActionButtons = ({ student }) => {
    console.log('Student data for actions:', student)
    return (
      <>
        <CButton
          color="warning"
          size="sm"
          className="me-2"
          onClick={() => setViewModal({ show: true, student })}
        >
          View
        </CButton>
        <CButton
          color="danger"
          size="sm"
          onClick={() => setInfractionModal({ show: true, student })}
        >
          Infractions
        </CButton>
      </>
    )
  }

  CustomActionButtons.propTypes = {
    student: PropTypes.object.isRequired,
  }

  const [viewModal, setViewModal] = useState({
    show: false,
    student: null,
  })

  return (
    <>
      <StudentSearch
        customActionButtons={CustomActionButtons}
        hideDefaultButtons={true}
        hideExportButtons={true}
        hideExtraButtons={true}
      />

      {infractionModal.show && (
        <InfractionModal
          show={infractionModal.show}
          onClose={() => setInfractionModal({ show: false, student: null })}
          student={infractionModal.student}
          staffName={staffName}
        />
      )}

      {viewModal.show && (
        <StudentDetailsModal
          student={viewModal.student}
          onClose={() => setViewModal({ show: false, student: null })}
        />
      )}
    </>
  )
}

InfractionModal.propTypes = {
  show: PropTypes.bool.isRequired,
  onClose: PropTypes.func.isRequired,
  student: PropTypes.object.isRequired,
  staffName: PropTypes.string.isRequired,
}

export default StudentInfractions
