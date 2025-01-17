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
  CTableBody,
  CTableRow,
  CTableHeaderCell,
  CTableDataCell,
  CBadge,
} from '@coreui/react'
import { toast } from 'react-toastify'

const CreateTeacher = () => {
  const [teachers, setTeachers] = useState([])
  const [subjects, setSubjects] = useState([])
  const [newTeacher, setNewTeacher] = useState({
    name: '',
    subject_ids: [],
  })
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [editModal, setEditModal] = useState({ show: false, teacher: null })
  const [deleteModal, setDeleteModal] = useState({ show: false, teacher: null })
  const [editTeacherData, setEditTeacherData] = useState({
    name: '',
    subject_ids: [],
  })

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
    const fetchData = async () => {
      try {
        const [teachersRes, subjectsRes] = await Promise.all([
          axios.get('http://localhost:5000/api/registers/teachers', getAuthHeaders()),
          axios.get('http://localhost:5000/api/subjects', getAuthHeaders()),
        ])
        setTeachers(teachersRes.data)
        setSubjects(subjectsRes.data)
      } catch (error) {
        console.error('Error:', error)
        setError('Error fetching data. Please ensure you are logged in.')
        toast.error('Please login to continue')
      } finally {
        setLoading(false)
      }
    }

    fetchData()
  }, [])

  const handleCreateTeacher = async (e) => {
    e.preventDefault()
    setIsSubmitting(true)
    try {
      if (!newTeacher.name.trim()) {
        throw new Error('Teacher name is required')
      }
      if (newTeacher.subject_ids.length === 0) {
        throw new Error('Please select at least one subject')
      }

      const response = await axios.post(
        'http://localhost:5000/api/registers/teachers',
        {
          name: newTeacher.name.trim(),
          subject_ids: newTeacher.subject_ids,
        },
        getAuthHeaders(),
      )

      setTeachers((prev) => [...prev, response.data].sort((a, b) => a.name.localeCompare(b.name)))
      setNewTeacher({ name: '', subject_ids: [] })
      toast.success('Teacher created successfully')
    } catch (error) {
      toast.error(error.message || 'Error creating teacher')
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleEdit = async () => {
    try {
      const response = await axios.put(
        `http://localhost:5000/api/registers/teachers/${editModal.teacher._id}`,
        editTeacherData,
        getAuthHeaders(),
      )
      const updatedTeachers = teachers
        .map((t) => (t._id === editModal.teacher._id ? response.data : t))
        .sort((a, b) => a.name.localeCompare(b.name))
      setTeachers(updatedTeachers)
      setEditModal({ show: false, teacher: null })
      toast.success('Teacher updated successfully')
    } catch (error) {
      toast.error('Error updating teacher')
    }
  }

  const handleDelete = async () => {
    try {
      await axios.delete(
        `http://localhost:5000/api/registers/teachers/${deleteModal.teacher._id}`,
        getAuthHeaders(),
      )
      setTeachers(teachers.filter((t) => t._id !== deleteModal.teacher._id))
      setDeleteModal({ show: false, teacher: null })
      toast.success('Teacher deleted successfully')
    } catch (error) {
      toast.error('Error deleting teacher')
    }
  }

  const SubjectsSelect = ({ value, onChange, isMulti = true }) => (
    <CFormSelect
      multiple={isMulti}
      value={value}
      onChange={(e) => {
        const values = isMulti
          ? Array.from(e.target.selectedOptions, (option) => option.value)
          : e.target.value
        onChange(values)
      }}
    >
      {subjects.map((subject) => (
        <option key={subject._id} value={subject._id}>
          {`${subject.name} (${subject.subjects_abbr || 'No abbr'})`}
        </option>
      ))}
    </CFormSelect>
  )

  return (
    <div className="p-4">
      <CCard>
        <CCardHeader>
          <strong>Create Teacher</strong>
        </CCardHeader>
        <CCardBody>
          <CForm onSubmit={handleCreateTeacher}>
            <div className="row mb-3">
              <div className="col-md-6">
                <CFormInput
                  type="text"
                  placeholder="Enter teacher name"
                  value={newTeacher.name}
                  onChange={(e) => setNewTeacher({ ...newTeacher, name: e.target.value })}
                  required
                />
              </div>
              <div className="col-md-6">
                <SubjectsSelect
                  value={newTeacher.subject_ids}
                  onChange={(subject_ids) =>
                    setNewTeacher({
                      ...newTeacher,
                      subject_ids,
                    })
                  }
                />
              </div>
            </div>
            <CButton type="submit" color="primary" disabled={isSubmitting}>
              {isSubmitting ? <CSpinner size="sm" /> : 'Create Teacher'}
            </CButton>
          </CForm>
        </CCardBody>
      </CCard>

      <CCard className="mt-4">
        <CCardHeader>
          <strong>Teachers</strong>
        </CCardHeader>
        <CCardBody>
          {loading ? (
            <CSpinner />
          ) : error ? (
            <CAlert color="danger">{error}</CAlert>
          ) : (
            <CTable align="middle" hover responsive>
              <CTableHead>
                <CTableRow>
                  <CTableHeaderCell>Name</CTableHeaderCell>
                  <CTableHeaderCell>Subjects</CTableHeaderCell>
                  <CTableHeaderCell>Actions</CTableHeaderCell>
                </CTableRow>
              </CTableHead>
              <CTableBody>
                {teachers.map((teacher) => (
                  <CTableRow key={teacher._id}>
                    <CTableDataCell>
                      <div className="fw">{teacher.name}</div>
                    </CTableDataCell>
                    <CTableDataCell>
                      <div className="d-flex gap-1 flex-wrap">
                        {teacher.subject_ids?.map((subject) => (
                          <CBadge key={subject._id} color="info" className="me-1">
                            {subject.subjects_abbr || subject.name}
                          </CBadge>
                        ))}
                      </div>
                    </CTableDataCell>
                    <CTableDataCell>
                      <CButton
                        color="info"
                        size="sm"
                        className="me-2"
                        onClick={() => {
                          setEditModal({ show: true, teacher })
                          setEditTeacherData({
                            name: teacher.name,
                            subject_ids: teacher.subjects?.map((s) => s._id) || [],
                          })
                        }}
                      >
                        Edit
                      </CButton>
                      <CButton
                        color="danger"
                        size="sm"
                        onClick={() => setDeleteModal({ show: true, teacher })}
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

      {/* Edit Modal */}
      <CModal visible={editModal.show} onClose={() => setEditModal({ show: false, teacher: null })}>
        <CModalHeader closeButton>Edit Teacher</CModalHeader>
        <CModalBody>
          <CFormInput
            type="text"
            value={editTeacherData.name}
            onChange={(e) => setEditTeacherData({ ...editTeacherData, name: e.target.value })}
            className="mb-3"
          />
          <SubjectsSelect
            value={editTeacherData.subject_ids}
            onChange={(subject_ids) =>
              setEditTeacherData({
                ...editTeacherData,
                subject_ids,
              })
            }
          />
        </CModalBody>
        <CModalFooter>
          <CButton color="secondary" onClick={() => setEditModal({ show: false, teacher: null })}>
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
        onClose={() => setDeleteModal({ show: false, teacher: null })}
      >
        <CModalHeader closeButton>Delete Teacher</CModalHeader>
        <CModalBody>Are you sure you want to delete {deleteModal.teacher?.name}?</CModalBody>
        <CModalFooter>
          <CButton color="secondary" onClick={() => setDeleteModal({ show: false, teacher: null })}>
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

export default CreateTeacher
