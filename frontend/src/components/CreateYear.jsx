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

const CreateYear = () => {
  const [years, setYears] = useState([])
  const [newYear, setNewYear] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [editModal, setEditModal] = useState({ show: false, year: null })
  const [deleteModal, setDeleteModal] = useState({ show: false, year: null })
  const [editYearName, setEditYearName] = useState('')

  useEffect(() => {
    const fetchYears = async () => {
      try {
        const response = await axios.get('http://localhost:5000/api/years')
        const sortedYears = response.data.sort((a, b) => a.name.localeCompare(b.name))
        setYears(sortedYears)
      } catch (error) {
        setError('Error fetching years')
      } finally {
        setLoading(false)
      }
    }

    fetchYears()
  }, [])

  const handleCreateYear = async (e) => {
    e.preventDefault()
    setIsSubmitting(true)
    try {
      const response = await axios.post('http://localhost:5000/api/years', { name: newYear })
      const updatedYears = [...years, response.data].sort((a, b) => a.name.localeCompare(b.name))
      setYears(updatedYears)
      setNewYear('')
      toast.success('Year created successfully')
    } catch (error) {
      toast.error('Error creating year')
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleEdit = async () => {
    try {
      const response = await axios.put(`http://localhost:5000/api/years/${editModal.year._id}`, {
        name: editYearName,
      })
      const updatedYears = years
        .map((y) => (y._id === editModal.year._id ? response.data : y))
        .sort((a, b) => a.name.localeCompare(b.name))
      setYears(updatedYears)
      setEditModal({ show: false, year: null })
      toast.success('Year updated successfully')
    } catch (error) {
      toast.error('Error updating year')
    }
  }

  const handleDelete = async () => {
    try {
      await axios.delete(`http://localhost:5000/api/years/${deleteModal.year._id}`)
      setYears(years.filter((y) => y._id !== deleteModal.year._id))
      setDeleteModal({ show: false, year: null })
      toast.success('Year deleted successfully')
    } catch (error) {
      toast.error('Error deleting year')
    }
  }

  return (
    <div className="p-4">
      <CCard>
        <CCardHeader>Create Year</CCardHeader>
        <CCardBody>
          <CForm onSubmit={handleCreateYear}>
            <CFormInput
              type="text"
              placeholder="Enter year (e.g., First Year, Second Year)"
              value={newYear}
              onChange={(e) => setNewYear(e.target.value)}
              required
            />
            <CButton type="submit" color="primary" className="mt-3" disabled={isSubmitting}>
              {isSubmitting ? <CSpinner size="sm" /> : 'Create Year'}
            </CButton>
          </CForm>

          {loading ? (
            <CSpinner className="mt-3" />
          ) : error ? (
            <CAlert color="danger" className="mt-3">
              {error}
            </CAlert>
          ) : (
            <CListGroup className="mt-3">
              {years.map((year) => (
                <CListGroupItem
                  key={year._id}
                  className="d-flex justify-content-between align-items-center"
                >
                  {year.name}
                  <div>
                    <CButton
                      color="info"
                      size="sm"
                      className="me-2"
                      onClick={() => {
                        setEditModal({ show: true, year })
                        setEditYearName(year.name)
                      }}
                    >
                      Edit
                    </CButton>
                    <CButton
                      color="danger"
                      size="sm"
                      onClick={() => setDeleteModal({ show: true, year })}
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
      <CModal visible={editModal.show} onClose={() => setEditModal({ show: false, year: null })}>
        <CModalHeader closeButton>Edit Year</CModalHeader>
        <CModalBody>
          <CFormInput
            type="text"
            value={editYearName}
            onChange={(e) => setEditYearName(e.target.value)}
          />
        </CModalBody>
        <CModalFooter>
          <CButton color="secondary" onClick={() => setEditModal({ show: false, year: null })}>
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
        onClose={() => setDeleteModal({ show: false, year: null })}
      >
        <CModalHeader closeButton>Confirm Delete</CModalHeader>
        <CModalBody>Are you sure you want to delete this year?</CModalBody>
        <CModalFooter>
          <CButton color="secondary" onClick={() => setDeleteModal({ show: false, year: null })}>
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

export default CreateYear
