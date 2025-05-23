import React, { useState, useEffect } from 'react'
import {
  CCard,
  CCardBody,
  CCardHeader,
  CCol,
  CRow,
  CForm,
  CFormInput,
  CButton,
  CTable,
  CTableHead,
  CTableRow,
  CTableHeaderCell,
  CTableBody,
  CTableDataCell,
  CSpinner,
  CAlert,
  CModal,
  CModalHeader,
  CModalBody,
  CModalFooter,
} from '@coreui/react'
import axios from '../utils'
import { toast } from 'react-toastify'

const CreateDesignation = () => {
  const [designations, setDesignations] = useState([])
  const [formData, setFormData] = useState({ name: '' })
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)
  const [editModal, setEditModal] = useState({ show: false, designation: null })
  const [deleteModal, setDeleteModal] = useState({ show: false, designation: null })
  const [editDesignationName, setEditDesignationName] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)

  // Fetch designations on component mount
  useEffect(() => {
    fetchDesignations()
  }, [])

  const fetchDesignations = async () => {
    try {
      setLoading(true)
      const response = await axios.get('/api/designations', {
        headers: { Authorization: localStorage.getItem('token') },
      })
      setDesignations(response.data)
      setError(null)
    } catch (err) {
      setError(err.response?.data?.message || 'Error fetching designations')
    } finally {
      setLoading(false)
    }
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    try {
      setIsSubmitting(true)
      await axios.post('/api/designations', formData, {
        headers: { Authorization: localStorage.getItem('token') },
      })
      toast.success('Designation created successfully')
      setFormData({ name: '' })
      fetchDesignations()
    } catch (err) {
      setError(err.response?.data?.message || 'Error saving designation')
      toast.error(err.response?.data?.message || 'Error saving designation')
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleEdit = async () => {
    try {
      setLoading(true)
      await axios.put(
        `/api/designations/${editModal.designation._id}`,
        { name: editDesignationName },
        {
          headers: { Authorization: localStorage.getItem('token') },
        }
      )
      toast.success('Designation updated successfully')
      setEditModal({ show: false, designation: null })
      fetchDesignations()
    } catch (err) {
      setError(err.response?.data?.message || 'Error updating designation')
      toast.error(err.response?.data?.message || 'Error updating designation')
    } finally {
      setLoading(false)
    }
  }

  const handleDelete = async () => {
    try {
      setLoading(true)
      await axios.delete(`/api/designations/${deleteModal.designation._id}`, {
        headers: { Authorization: localStorage.getItem('token') },
      })
      toast.success('Designation deleted successfully')
      fetchDesignations()
      setDeleteModal({ show: false, designation: null })
    } catch (err) {
      setError(err.response?.data?.message || 'Error deleting designation')
      toast.error(err.response?.data?.message || 'Error deleting designation')
    } finally {
      setLoading(false)
    }
  }

  return (
    <CRow>
      <CCol xs={12}>
        <CCard className="mb-4">
          <CCardHeader>
            <strong>Create Designation</strong>
          </CCardHeader>
          <CCardBody>
            {error && <CAlert color="danger">{error}</CAlert>}

            <CForm onSubmit={handleSubmit}>
              <CRow className="mb-3">
                <CCol md={6}>
                  <CFormInput
                    type="text"
                    id="name"
                    label="Designation Name"
                    value={formData.name}
                    onChange={(e) => setFormData({ name: e.target.value })}
                    required
                  />
                </CCol>
                <CCol md={6} className="d-flex align-items-end">
                  <CButton type="submit" color="primary" disabled={isSubmitting}>
                    {isSubmitting ? <CSpinner size="sm" /> : 'Create Designation'}
                  </CButton>
                </CCol>
              </CRow>
            </CForm>

            <CTable className="mt-4">
              <CTableHead>
                <CTableRow>
                  <CTableHeaderCell>Name</CTableHeaderCell>
                  <CTableHeaderCell>Actions</CTableHeaderCell>
                </CTableRow>
              </CTableHead>
              <CTableBody>
                {loading ? (
                  <CTableRow>
                    <CTableDataCell colSpan={2} className="text-center">
                      <CSpinner />
                    </CTableDataCell>
                  </CTableRow>
                ) : designations.length === 0 ? (
                  <CTableRow>
                    <CTableDataCell colSpan={2} className="text-center">
                      No designations found
                    </CTableDataCell>
                  </CTableRow>
                ) : (
                  designations.map((designation) => (
                    <CTableRow key={designation._id}>
                      <CTableDataCell>{designation.name}</CTableDataCell>
                      <CTableDataCell>
                        <CButton
                          color="info"
                          size="sm"
                          className="me-2"
                          onClick={() => {
                            setEditModal({ show: true, designation });
                            setEditDesignationName(designation.name);
                          }}
                        >
                          Edit
                        </CButton>
                        <CButton
                          color="danger"
                          size="sm"
                          onClick={() => setDeleteModal({ show: true, designation })}
                        >
                          Delete
                        </CButton>
                      </CTableDataCell>
                    </CTableRow>
                  ))
                )}
              </CTableBody>
            </CTable>
          </CCardBody>
        </CCard>
      </CCol>

      {/* Edit Modal */}
      <CModal
        visible={editModal.show}
        onClose={() => setEditModal({ show: false, designation: null })}
      >
        <CModalHeader closeButton>Edit Designation</CModalHeader>
        <CModalBody>
          <CFormInput
            type="text"
            value={editDesignationName}
            onChange={(e) => setEditDesignationName(e.target.value)}
          />
        </CModalBody>
        <CModalFooter>
          <CButton
            color="secondary"
            onClick={() => setEditModal({ show: false, designation: null })}
          >
            Cancel
          </CButton>
          <CButton color="primary" onClick={handleEdit}>
            Save Changes
          </CButton>
        </CModalFooter>
      </CModal>

      {/* Delete Modal */}
      <CModal
        visible={deleteModal.show}
        onClose={() => setDeleteModal({ show: false, designation: null })}
      >
        <CModalHeader closeButton>Confirm Delete</CModalHeader>
        <CModalBody>Are you sure you want to delete this designation?</CModalBody>
        <CModalFooter>
          <CButton
            color="secondary"
            onClick={() => setDeleteModal({ show: false, designation: null })}
          >
            Cancel
          </CButton>
          <CButton color="danger" onClick={handleDelete}>
            Delete
          </CButton>
        </CModalFooter>
      </CModal>
    </CRow>
  )
}

export default CreateDesignation
