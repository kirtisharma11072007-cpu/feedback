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
    email: '',
    password: '',
    dateOfBirth: '',
    mobileNumber: '',
    comment: '',
    department: '',
    subject_ids: [],
  })
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [editModal, setEditModal] = useState({ show: false, teacher: null })
  const [deleteModal, setDeleteModal] = useState({ show: false, teacher: null })
  const [editTeacherData, setEditTeacherData] = useState({
    name: '',
    email: '',
    password: '', // Optional during edit
    dateOfBirth: '',
    mobileNumber: '',
    department: '',
    comment: '',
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
        setLoading(true)
        const [teachersRes, subjectsRes] = await Promise.all([
          axios.get('/api/teachers', getAuthHeaders()),
          axios.get('/api/subjects', getAuthHeaders()),
        ])

        // Transform teacher data to ensure subject_ids is available
        const formattedTeachers = teachersRes.data.map((teacher) => ({
          ...teacher,
          // Get subject_ids from either direct property or teacherProfile
          subject_ids: teacher.subject_ids || teacher.teacherProfile?.subject_ids || []
        }))

        setTeachers(formattedTeachers)
        setSubjects(subjectsRes.data)
      } catch (error) {
        console.error('Error details:', error.response?.data || error)
        setError('Error fetching data. Please ensure you are logged in.')
        toast.error(error.response?.data?.message || 'Failed to load teacher data')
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
      // Validate all required fields
      if (!newTeacher.name.trim()) throw new Error('Teacher name is required')
      if (!newTeacher.email.trim()) throw new Error('Email is required')
      if (!newTeacher.password.trim()) throw new Error('Password is required')
      if (!newTeacher.dateOfBirth) throw new Error('Date of Birth is required')
      if (!newTeacher.mobileNumber.trim()) throw new Error('Mobile number is required')
      if (!newTeacher.department.trim()) throw new Error('Department is required')
      if (!newTeacher.subject_ids?.length) throw new Error('Please select at least one subject')

      const formattedData = {
        ...newTeacher,
        dateOfBirth: new Date(newTeacher.dateOfBirth).toISOString(),
        subject_ids: newTeacher.subject_ids.map((id) => id.toString()),
      }

      const response = await axios.post('/api/teachers', formattedData, getAuthHeaders())

      setTeachers((prev) => [...prev, response.data].sort((a, b) => a.name.localeCompare(b.name)))
      setNewTeacher({
        name: '',
        email: '',
        password: '',
        dateOfBirth: '',
        mobileNumber: '',
        comment: '',
        department: '',
        subject_ids: [],
      })
      toast.success('Teacher created successfully')
    } catch (error) {
      console.error('Create teacher error:', error)
      toast.error(error.response?.data?.message || error.message || 'Error creating teacher')
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleEditClick = (teacher) => {
    setEditModal({ show: true, teacher })
    setEditTeacherData({
      name: teacher.name,
      email: teacher.email,
      dateOfBirth: teacher.dateOfBirth
        ? new Date(teacher.dateOfBirth).toISOString().split('T')[0]
        : '',
      mobileNumber: teacher.mobileNumber || '',
      department: teacher.department || '',
      comment: teacher.comment || '',
      // Ensure we're getting the correct subject IDs
      subject_ids: teacher.subject_ids?.map((subject) => subject._id || subject) || [],
    })
  }

  const handleEdit = async () => {
    try {
      if (!editTeacherData.name.trim()) throw new Error('Name is required')
      if (!editTeacherData.email.trim()) throw new Error('Email is required')
      if (!editTeacherData.dateOfBirth) throw new Error('Date of Birth is required')
      if (!editTeacherData.mobileNumber.trim()) throw new Error('Mobile number is required')
      if (!editTeacherData.department.trim()) throw new Error('Department is required')
      if (editTeacherData.subject_ids.length === 0)
        throw new Error('Please select at least one subject')

      const response = await axios.put(
        `/api/teachers/${editModal.teacher._id}`,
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
      toast.error(error.message || 'Error updating teacher')
    }
  }

  const handleDelete = async () => {
    try {
      await axios.delete(`/api/teachers/${deleteModal.teacher._id}`, getAuthHeaders())
      setTeachers(teachers.filter((t) => t._id !== deleteModal.teacher._id))
      setDeleteModal({ show: false, teacher: null })
      toast.success('Teacher deleted successfully')
    } catch (error) {
      toast.error('Error deleting teacher')
    }
  }

  const SubjectsSelect = ({ value = [], onChange, isMulti = true }) => (
    <CFormSelect
      multiple={isMulti}
      value={Array.isArray(value) ? value : []}
      onChange={(e) => {
        const values = isMulti
          ? Array.from(e.target.selectedOptions, (option) => option.value)
          : e.target.value
        onChange(values)
      }}
    >
      {subjects.map((subject) => (
        <option
          key={subject._id}
          value={subject._id}
          // Add this to show pre-selected values
          selected={value.includes(subject._id)}
        >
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
              <div className="col-md-6 mb-3">
                <CFormInput
                  type="text"
                  placeholder="Enter teacher name"
                  value={newTeacher.name}
                  onChange={(e) => setNewTeacher({ ...newTeacher, name: e.target.value })}
                  required
                  label="Name"
                />
              </div>
              <div className="col-md-6 mb-3">
                <CFormInput
                  type="email"
                  placeholder="Enter email"
                  value={newTeacher.email}
                  onChange={(e) => setNewTeacher({ ...newTeacher, email: e.target.value })}
                  required
                  label="Email"
                />
              </div>
              <div className="col-md-6 mb-3">
                <CFormInput
                  type="password"
                  placeholder="Enter password"
                  value={newTeacher.password}
                  onChange={(e) => setNewTeacher({ ...newTeacher, password: e.target.value })}
                  required
                  label="Password"
                />
              </div>
              <div className="col-md-6 mb-3">
                <CFormInput
                  type="date"
                  value={newTeacher.dateOfBirth}
                  onChange={(e) => setNewTeacher({ ...newTeacher, dateOfBirth: e.target.value })}
                  required
                  label="Date of Birth"
                />
              </div>
              <div className="col-md-6 mb-3">
                <CFormInput
                  type="tel"
                  placeholder="Enter mobile number"
                  value={newTeacher.mobileNumber}
                  onChange={(e) => setNewTeacher({ ...newTeacher, mobileNumber: e.target.value })}
                  required
                  label="Mobile Number"
                />
              </div>
              <div className="col-md-6 mb-3">
                <CFormInput
                  type="text"
                  placeholder="Enter department"
                  value={newTeacher.department}
                  onChange={(e) => setNewTeacher({ ...newTeacher, department: e.target.value })}
                  required
                  label="Department"
                />
              </div>
              <div className="col-md-6 mb-3">
                <CFormInput
                  type="text"
                  placeholder="Enter comments"
                  value={newTeacher.comment}
                  onChange={(e) => setNewTeacher({ ...newTeacher, comment: e.target.value })}
                  label="Comments"
                />
              </div>
              <div className="col-md-6 mb-3">
                <label className="form-label">Subjects</label>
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
                        {/* Check both direct subject_ids and teacherProfile subjects */}
                        {(teacher.subject_ids || teacher.teacherProfile?.subject_ids || []).length > 0 ? (
                          (teacher.subject_ids || teacher.teacherProfile?.subject_ids).map((subject) => {
                            // Find full subject details from subjects array
                            const subjectDetail = subjects.find(s => s._id === (subject._id || subject))
                            return (
                              <CBadge
                                key={subject._id || subject}
                                color="info"
                                className="me-1"
                              >
                                {subjectDetail?.subjects_abbr || subjectDetail?.name || 'Unknown Subject'}
                              </CBadge>
                            )
                          })
                        ) : (
                          <span className="text-muted">No subjects assigned</span>
                        )}
                      </div>
                    </CTableDataCell>
                    <CTableDataCell>
                      <CButton
                        color="info"
                        size="sm"
                        className="me-2"
                        onClick={() => handleEditClick(teacher)}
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
          <div className="row">
            <div className="col-12 mb-3">
              <CFormInput
                type="text"
                value={editTeacherData.name}
                onChange={(e) => setEditTeacherData({ ...editTeacherData, name: e.target.value })}
                label="Name"
                required
              />
            </div>
            <div className="col-12 mb-3">
              <CFormInput
                type="email"
                value={editTeacherData.email}
                onChange={(e) => setEditTeacherData({ ...editTeacherData, email: e.target.value })}
                label="Email"
                required
              />
            </div>
            <div className="col-12 mb-3">
              <CFormInput
                type="password"
                value={editTeacherData.password}
                onChange={(e) =>
                  setEditTeacherData({ ...editTeacherData, password: e.target.value })
                }
                label="New Password (Leave empty to keep current)"
                placeholder="Enter new password"
              />
            </div>
            <div className="col-12 mb-3">
              <CFormInput
                type="date"
                value={editTeacherData.dateOfBirth}
                onChange={(e) =>
                  setEditTeacherData({ ...editTeacherData, dateOfBirth: e.target.value })
                }
                label="Date of Birth"
                required
              />
            </div>
            <div className="col-12 mb-3">
              <CFormInput
                type="tel"
                value={editTeacherData.mobileNumber}
                onChange={(e) =>
                  setEditTeacherData({ ...editTeacherData, mobileNumber: e.target.value })
                }
                label="Mobile Number"
                required
              />
            </div>
            <div className="col-12 mb-3">
              <CFormInput
                type="text"
                value={editTeacherData.department}
                onChange={(e) =>
                  setEditTeacherData({ ...editTeacherData, department: e.target.value })
                }
                label="Department"
                required
              />
            </div>
            <div className="col-12 mb-3">
              <CFormInput
                type="text"
                value={editTeacherData.comment}
                onChange={(e) =>
                  setEditTeacherData({ ...editTeacherData, comment: e.target.value })
                }
                label="Comments"
              />
            </div>
            <div className="col-12 mb-3">
              <label className="form-label">Subjects</label>
              <SubjectsSelect
                value={editTeacherData.subject_ids}
                onChange={(subject_ids) => setEditTeacherData({ ...editTeacherData, subject_ids })}
              />
            </div>
          </div>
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
