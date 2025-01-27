import React, { useState, useEffect } from 'react'
import axios from 'axios'
import { useNavigate } from 'react-router-dom'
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
  const navigate = useNavigate()

  const getAuthHeaders = () => {
    const token = localStorage.getItem('token')
    if (!token) {
      throw new Error('No authentication token found')
    }
    return {
      headers: {
        'x-auth-token': token,
      },
    }
  }

  useEffect(() => {
    const fetchDivisions = async () => {
      setLoading(true)
      setError(null)
      try {
        const response = await axios.get('http://localhost:5000/api/divisions', getAuthHeaders())
        const sortedDivisions = response.data.sort((a, b) => a.name.localeCompare(b.name))
        setDivisions(sortedDivisions)
      } catch (error) {
        if (error.message === 'No authentication token found' || error.response?.status === 401) {
          navigate('/login')
          toast.error('Please login to continue')
          return
        }
        setError('Error fetching divisions')
        console.error('Error:', error)
      } finally {
        setLoading(false)
      }
    }

    fetchDivisions()
  }, [navigate])

  const handleCreateDivision = async (e) => {
    e.preventDefault()
    if (!newDivision.trim()) {
      toast.error('Division name cannot be empty')
      return
    }

    setIsSubmitting(true)
    try {
      const headers = getAuthHeaders()
      // Check if division already exists
      const existingDivision = divisions.find(
        (d) => d.name.toLowerCase() === newDivision.toLowerCase(),
      )
      if (existingDivision) {
        toast.error('Division with this name already exists')
        return
      }

      const response = await axios.post(
        'http://localhost:5000/api/divisions',
        {
          name: newDivision.trim(),
          adminId: localStorage.getItem('adminId'),
        },
        headers,
      )

      const updatedDivisions = [...divisions, response.data].sort((a, b) =>
        a.name.localeCompare(b.name),
      )
      setDivisions(updatedDivisions)
      setNewDivision('')
      toast.success('Division created successfully')
    } catch (error) {
      const errorMsg =
        error.response?.data?.message ||
        (error.message === 'No authentication token found'
          ? 'Please login again'
          : 'Error creating division')
      toast.error(errorMsg)
      if (error.response?.status === 401) {
        navigate('/login')
      }
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleEdit = async () => {
    try {
      const headers = getAuthHeaders()
      const response = await axios.put(
        `http://localhost:5000/api/divisions/${editModal.division._id}`,
        { name: editDivisionName },
        headers,
      )
      const updatedDivisions = divisions
        .map((d) => (d._id === editModal.division._id ? response.data : d))
        .sort((a, b) => a.name.localeCompare(b.name))
      setDivisions(updatedDivisions)
      setEditModal({ show: false, division: null })
      toast.success('Division updated successfully')
    } catch (error) {
      if (error.response?.status === 401) {
        navigate('/login')
        return
      }
      toast.error('Error updating division')
    }
  }

  const handleDelete = async () => {
    try {
      const headers = getAuthHeaders()
      await axios.delete(`http://localhost:5000/api/divisions/${deleteModal.division._id}`, headers)
      setDivisions(divisions.filter((d) => d._id !== deleteModal.division._id))
      setDeleteModal({ show: false, division: null })
      toast.success('Division deleted successfully')
    } catch (error) {
      if (error.response?.status === 401) {
        navigate('/login')
        return
      }
      toast.error('Error deleting division')
    }
  }

  return (
    <div className="p-4">
      <CCard>
        <CCardHeader>
          <strong>Create Division</strong>
        </CCardHeader>
        <CCardBody>
          <CForm onSubmit={handleCreateDivision}>
            <CFormInput
              type="text"
              placeholder="Enter division name"
              value={newDivision}
              onChange={(e) => setNewDivision(e.target.value)}
              required
            />
            <CButton type="submit" color="primary" className="mt-3" disabled={isSubmitting}>
              {isSubmitting ? <CSpinner size="sm" /> : 'Create Division'}
            </CButton>
          </CForm>
        </CCardBody>
      </CCard>

      <CCard className="mt-4">
        <CCardHeader>
          <strong>Divisions</strong>
        </CCardHeader>
        <CCardBody>
          {loading ? (
            <CSpinner />
          ) : error ? (
            <CAlert color="danger">{error}</CAlert>
          ) : (
            <CListGroup>
              {divisions.map((division) => (
                <CListGroupItem
                  key={division._id}
                  className="d-flex justify-content-between align-items-center"
                >
                  {division.name}
                  <div className="d-flex gap-2">
                    <CButton
                      color="info"
                      size="sm"
                      onClick={() => {
                        setEditModal({ show: true, division })
                        setEditDivisionName(division.name)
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
      <CModal
        visible={editModal.show}
        onClose={() => setEditModal({ show: false, division: null })}
      >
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
      <CModal
        visible={deleteModal.show}
        onClose={() => setDeleteModal({ show: false, division: null })}
      >
        <CModalHeader closeButton>Delete Division</CModalHeader>
        <CModalBody>Are you sure you want to delete {deleteModal.division?.name}?</CModalBody>
        <CModalFooter>
          <CButton
            color="secondary"
            onClick={() => setDeleteModal({ show: false, division: null })}
          >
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
