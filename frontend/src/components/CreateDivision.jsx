import React, { useState, useEffect } from 'react'
import axios from 'axios'
import {
  CCard,
  CCardBody,
  CCardHeader,
  CForm,
  CFormInput,
  CButton,
  CListGroup,
  CListGroupItem,
  CSpinner,
  CAlert,
  CModal,
  CModalHeader,
  CModalBody,
  CModalFooter,
} from '@coreui/react'
import { toast } from 'react-toastify'

const CreateDivision = () => {
  const [divisions, setDivisions] = useState([])
  const [newDivision, setNewDivision] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [editModal, setEditModal] = useState({ show: false, division: null })
  const [deleteModal, setDeleteModal] = useState({ show: false, division: null })
  const [editDivisionName, setEditDivisionName] = useState('')

  useEffect(() => {
    const fetchDivisions = async () => {
      try {
        const response = await axios.get('http://localhost:5000/api/divisions')
        const sortedDivisions = response.data.sort((a, b) => a.name.localeCompare(b.name))
        setDivisions(sortedDivisions)
      } catch (error) {
        setError('Error fetching divisions')
      } finally {
        setLoading(false)
      }
    }

    fetchDivisions()
  }, [])

  const handleCreateDivision = async (e) => {
    e.preventDefault()
    setIsSubmitting(true)
    try {
      const response = await axios.post('http://localhost:5000/api/divisions', { name: newDivision })
      const updatedDivisions = [...divisions, response.data].sort((a, b) =>
        a.name.localeCompare(b.name),
      )
      setDivisions(updatedDivisions)
      setNewDivision('')
      toast.success('Division created successfully')
    } catch (error) {
      toast.error('Error creating division')
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleEdit = async () => {
    try {
      const response = await axios.put(`http://localhost:5000/api/divisions/${editModal.division._id}`, {
        name: editDivisionName,
      })
      const updatedDivisions = divisions
        .map((d) => (d._id === editModal.division._id ? response.data : d))
        .sort((a, b) => a.name.localeCompare(b.name))
      setDivisions(updatedDivisions)
      setEditModal({ show: false, division: null })
      toast.success('Division updated successfully')
    } catch (error) {
      toast.error('Error updating division')
    }
  }

  const handleDelete = async () => {
    try {
      await axios.delete(`http://localhost:5000/api/divisions/${deleteModal.division._id}`)
      setDivisions(divisions.filter((d) => d._id !== deleteModal.division._id))
      setDeleteModal({ show: false, division: null })
      toast.success('Division deleted successfully')
    } catch (error) {
      toast.error('Error deleting division')
    }
  }

  return (
    <div className="p-4">
      <CCard>
        <CCardHeader>Create Division</CCardHeader>
        <CCardBody>
          <CForm onSubmit={handleCreateDivision}>
            <CFormInput
              type="text"
              placeholder="Enter division name"
              value={newDivision}
              onChange={(e) => setNewDivision(e.target.value)}
              required
              className="mb-3"
            />
            <CButton type="submit" color="primary" disabled={isSubmitting}>
              {isSubmitting ? <CSpinner size="sm" /> : 'Create Division'}
            </CButton>
          </CForm>

          {loading ? (
            <CSpinner className="mt-3" />
          ) : error ? (
            <CAlert color="danger" className="mt-3">{error}</CAlert>
          ) : (
            <CListGroup className="mt-3">
              {divisions.map((division) => (
                <CListGroupItem key={division._id} className="d-flex justify-content-between align-items-center">
                  {division.name}
                  <div>
                    <CButton
                      color="info"
                      size="sm"
                      className="me-2"
                      onClick={() => {
                        setEditModal({ show: true, division });
                        setEditDivisionName(division.name);
                      }}
                    >
                      Edit
                    </CButton>
                    <CButton
                      color="danger"
                      size="sm"
                      onClick={() => setDeleteModal({ show: true, division })}
                    >
                      Delete
                    </CButton>
                  </div>
                </CListGroupItem>
              ))}
            </CListGroup>
          )}
        </CCardBody>
      </CCard>

      {/* Edit Modal */}
      <CModal visible={editModal.show} onClose={() => setEditModal({ show: false, division: null })}>
        <CModalHeader closeButton>Edit Division</CModalHeader>
        <CModalBody>
          <CFormInput
            type="text"
            value={editDivisionName}
            onChange={(e) => setEditDivisionName(e.target.value)}
          />
        </CModalBody>
        <CModalFooter>
          <CButton color="secondary" onClick={() => setEditModal({ show: false, division: null })}>
            Cancel
          </CButton>
          <CButton color="primary" onClick={handleEdit}>
            Save Changes
          </CButton>
        </CModalFooter>
      </CModal>

      {/* Delete Modal */}
      <CModal visible={deleteModal.show} onClose={() => setDeleteModal({ show: false, division: null })}>
        <CModalHeader closeButton>Delete Division</CModalHeader>
        <CModalBody>
          Are you sure you want to delete {deleteModal.division?.name}?
        </CModalBody>
        <CModalFooter>
          <CButton color="secondary" onClick={() => setDeleteModal({ show: false, division: null })}>
            Cancel
          </CButton>
          <CButton color="danger" onClick={handleDelete}>
            Delete
          </CButton>
        </CModalFooter>
      </CModal>
    </div>
  )
}

export default CreateDivision
