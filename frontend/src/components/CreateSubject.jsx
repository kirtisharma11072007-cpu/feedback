import React, { useState, useEffect } from 'react'
import axios from 'axios'
import {
  CCard,
  CCardBody,
  CCardHeader,
  CForm,
  CFormInput,
  CFormSelect,
  CButton,
  CListGroup,
  CListGroupItem,
  CSpinner,
  CAlert,
  CModal,
  CModalHeader,
  CModalBody,
  CModalFooter,
  CTable,
  CTableHead,
  CTableRow,
  CTableHeaderCell,
  CTableBody,
  CTableDataCell,
  CBadge,
} from '@coreui/react'
import { toast } from 'react-toastify'

const CreateSubject = () => {
  const [subjects, setSubjects] = useState([])
  const [newSubject, setNewSubject] = useState({ name: '', type: 'main' })
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [editModal, setEditModal] = useState({ show: false, subject: null })
  const [deleteModal, setDeleteModal] = useState({ show: false, subject: null })
  const [editSubjectData, setEditSubjectData] = useState({ name: '', type: 'main' })

  const formatSubjectType = (type) => {
    const validType = type || 'main'
    return validType.charAt(0).toUpperCase() + validType.slice(1)
  }

  useEffect(() => {
    const fetchSubjects = async () => {
      try {
        const response = await axios.get('http://localhost:5000/api/subjects')
        const sortedSubjects = response.data.sort((a, b) => a.name.localeCompare(b.name))
        setSubjects(sortedSubjects)
      } catch (error) {
        setError('Error fetching subjects')
      } finally {
        setLoading(false)
      }
    }

    fetchSubjects()
  }, [])

  const handleCreateSubject = async (e) => {
    e.preventDefault()
    setIsSubmitting(true)
    try {
      if (!newSubject.name.trim()) {
        throw new Error('Subject name is required')
      }
      const response = await axios.post('http://localhost:5000/api/subjects', newSubject)
      const updatedSubjects = [...subjects, response.data].sort((a, b) =>
        a.name.localeCompare(b.name),
      )
      setSubjects(updatedSubjects)
      setNewSubject({ name: '', type: 'main' })
      toast.success('Subject created successfully')
    } catch (error) {
      toast.error(error.response?.data?.message || error.message || 'Error creating subject')
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleEdit = async () => {
    try {
      const response = await axios.put(
        `http://localhost:5000/api/subjects/${editModal.subject._id}`,
        editSubjectData,
      )
      const updatedSubjects = subjects
        .map((s) => (s._id === editModal.subject._id ? response.data : s))
        .sort((a, b) => a.name.localeCompare(b.name))
      setSubjects(updatedSubjects)
      setEditModal({ show: false, subject: null })
      toast.success('Subject updated successfully')
    } catch (error) {
      toast.error('Error updating subject')
    }
  }

  const handleDelete = async () => {
    try {
      await axios.delete(`http://localhost:5000/api/subjects/${deleteModal.subject._id}`)
      setSubjects(subjects.filter((s) => s._id !== deleteModal.subject._id))
      setDeleteModal({ show: false, subject: null })
      toast.success('Subject deleted successfully')
    } catch (error) {
      toast.error('Error deleting subject')
    }
  }

  return (
    <div className="p-4">
      <CCard>
        <CCardHeader>Create Subject</CCardHeader>
        <CCardBody>
          <CForm onSubmit={handleCreateSubject}>
            <div className="row mb-3">
              <div className="col-md-6">
                <CFormInput
                  type="text"
                  placeholder="Enter subject name"
                  value={newSubject.name}
                  onChange={(e) => setNewSubject({ ...newSubject, name: e.target.value })}
                  required
                />
              </div>
              <div className="col-md-6">
                <CFormSelect
                  value={newSubject.type}
                  onChange={(e) => setNewSubject({ ...newSubject, type: e.target.value })}
                >
                  <option value="main">Main</option>
                  <option value="elective">Elective</option>
                </CFormSelect>
              </div>
            </div>
            <CButton type="submit" color="primary" disabled={isSubmitting}>
              {isSubmitting ? <CSpinner size="sm" /> : 'Create Subject'}
            </CButton>
          </CForm>

          {loading ? (
            <CSpinner className="mt-3" />
          ) : error ? (
            <CAlert color="danger" className="mt-3">
              {error}
            </CAlert>
          ) : (
            <CTable align="middle" className="mt-4" hover responsive>
              <CTableHead>
                <CTableRow>
                  <CTableHeaderCell>Name</CTableHeaderCell>
                  <CTableHeaderCell>Type</CTableHeaderCell>
                  <CTableHeaderCell>Actions</CTableHeaderCell>
                </CTableRow>
              </CTableHead>
              <CTableBody>
                {subjects.map((subject) => (
                  <CTableRow key={subject._id}>
                    <CTableDataCell>
                      <div className="fw-bold">{subject.name}</div>
                    </CTableDataCell>
                    <CTableDataCell>
                      <CBadge color={subject.type === 'main' ? 'primary' : 'success'}>
                        {formatSubjectType(subject.type)}
                      </CBadge>
                    </CTableDataCell>
                    <CTableDataCell>
                      <CButton
                        color="info"
                        size="sm"
                        className="me-2"
                        onClick={() => {
                          setEditModal({ show: true, subject })
                          setEditSubjectData({
                            name: subject.name,
                            type: subject.type,
                          })
                        }}
                      >
                        Edit
                      </CButton>
                      <CButton
                        color="danger"
                        size="sm"
                        onClick={() => setDeleteModal({ show: true, subject })}
                      >
                        Delete
                      </CButton>
                    </CTableDataCell>
                  </CTableRow>
                ))}
              </CTableBody>
            </CTable>
          )}
        </CCardBody>
      </CCard>

      <CModal visible={editModal.show} onClose={() => setEditModal({ show: false, subject: null })}>
        <CModalHeader closeButton>Edit Subject</CModalHeader>
        <CModalBody>
          <CFormInput
            type="text"
            value={editSubjectData.name}
            onChange={(e) => setEditSubjectData({ ...editSubjectData, name: e.target.value })}
            className="mb-3"
          />
          <CFormSelect
            value={editSubjectData.type}
            onChange={(e) => setEditSubjectData({ ...editSubjectData, type: e.target.value })}
          >
            <option value="main">Main</option>
            <option value="elective">Elective</option>
          </CFormSelect>
        </CModalBody>
        <CModalFooter>
          <CButton color="secondary" onClick={() => setEditModal({ show: false, subject: null })}>
            Cancel
          </CButton>
          <CButton color="primary" onClick={handleEdit}>
            Save Changes
          </CButton>
        </CModalFooter>
      </CModal>

      <CModal
        visible={deleteModal.show}
        onClose={() => setDeleteModal({ show: false, subject: null })}
      >
        <CModalHeader closeButton>Delete Subject</CModalHeader>
        <CModalBody>
          Are you sure you want to delete the subject &quot;{deleteModal.subject?.name}&quot;?
        </CModalBody>
        <CModalFooter>
          <CButton color="secondary" onClick={() => setDeleteModal({ show: false, subject: null })}>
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

export default CreateSubject
