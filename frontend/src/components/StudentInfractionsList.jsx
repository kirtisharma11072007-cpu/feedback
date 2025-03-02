import React, { useState, useEffect } from 'react'
import PropTypes from 'prop-types'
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
} from '@coreui/react'
import axios from 'axios'
import { toast } from 'react-toastify'
import { formatDate } from '../utils'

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

const StudentInfractionsList = () => {
  const [infractions, setInfractions] = useState([])
  const [modal, setModal] = useState({ show: false, data: null, mode: 'view' })
  const [userRole, setUserRole] = useState('')
  const [loading, setLoading] = useState(true)
  const [deleteModal, setDeleteModal] = useState({ show: false, infractionId: null })

  const getAuthHeaders = () => ({
    headers: { Authorization: `Bearer ${localStorage.getItem('token')}` },
  })

  const loadInfractions = async () => {
    try {
      setLoading(true)
      const response = await axios.get('/api/infraction', getAuthHeaders())
      const processedInfractions = response.data.map((infraction) => ({
        ...infraction,
        date: infraction.metadata?.created?.timestamp || new Date().toISOString(),
      }))
      setInfractions(processedInfractions)
    } catch (error) {
      console.error('Error fetching infractions:', error)
      toast.error(error.response?.data?.message || 'Failed to fetch infractions')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    const role = localStorage.getItem('userRole')
    setUserRole(role)
    loadInfractions()
  }, [])

  const handleUpdate = async (formData) => {
    try {
      await axios.put(`/api/infraction/${modal.data._id}`, formData, getAuthHeaders())
      toast.success('Infraction updated successfully')
      await loadInfractions() // Reload the list after update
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
      await loadInfractions()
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
                <CTableDataCell>{infraction.staff_id.fullName}</CTableDataCell>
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
      <CCardHeader className="">
        <h4 className="mb-0 small">Student Infractions</h4>
      </CCardHeader>
      <CCardBody>
        {loading ? (
          <div className="text-center p-3">Loading...</div>
        ) : infractions.length === 0 ? (
          <div className="text-center p-3">No infractions found</div>
        ) : (
          renderTable()
        )}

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
