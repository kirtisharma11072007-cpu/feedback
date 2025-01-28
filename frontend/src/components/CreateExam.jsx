import React, { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  CCard,
  CCardBody,
  CCardHeader,
  CForm,
  CFormInput,
  CButton,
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
  CFormSelect,
} from '@coreui/react'
import { toast } from 'react-toastify'
import axios from '../utils'

const CreateExam = () => {
  const [exams, setExams] = useState([])
  const [newExam, setNewExam] = useState({ category: '', code: '', type: 'Internal' })
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [editModal, setEditModal] = useState({ show: false, exam: null })
  const [deleteModal, setDeleteModal] = useState({ show: false, exam: null })
  const [editExamData, setEditExamData] = useState({ category: '', code: '', type: 'Internal' })

  const navigate = useNavigate()

  useEffect(() => {
    const fetchExams = async () => {
      setLoading(true)
      setError(null)
      try {
        const response = await axios.get('/api/examcategory')
        const sortedExams = response.data.sort((a, b) => a.category.localeCompare(b.category))
        setExams(sortedExams)
      } catch (error) {
        if (error.response?.status === 401) {
          navigate('/login')
          toast.error('Please login to continue')
          return
        }
        setError('Error fetching exams')
        console.error('Error:', error)
      } finally {
        setLoading(false)
      }
    }

    fetchExams()
  }, [navigate])

  const handleCreateExam = async (e) => {
    e.preventDefault()
    if (!newExam.category.trim()) {
      toast.error('Exam category cannot be empty')
      return
    }

    if (!newExam.code.trim()) {
      toast.error('Exam code cannot be empty')
      return
    }

    setIsSubmitting(true)
    try {
      const existingExam = exams.find(
        (e) =>
          e.category.toLowerCase() === newExam.category.toLowerCase() ||
          e.code.toLowerCase() === newExam.code.toLowerCase(),
      )

      if (existingExam) {
        toast.error('An exam with this category or code already exists')
        return
      }

      const response = await axios.post('/api/examcategory', {
        category: newExam.category.trim(),
        code: newExam.code.trim(),
        type: newExam.type,
        adminId: localStorage.getItem('adminId'),
      })

      const updatedExams = [...exams, response.data].sort((a, b) =>
        a.category.localeCompare(b.category),
      )
      setExams(updatedExams)
      setNewExam({ category: '', code: '', type: 'Internal' })
      toast.success('Exam created successfully')
    } catch (error) {
      const errorMsg = error.response?.data?.message || 'Error creating exam'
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
      const response = await axios.put(`/api/examcategory/${editModal.exam._id}`, {
        category: editExamData.category.trim(),
        code: editExamData.code.trim(),
        type: editExamData.type,
      })
      const updatedExams = exams
        .map((e) => (e._id === editModal.exam._id ? response.data : e))
        .sort((a, b) => a.category.localeCompare(b.category))
      setExams(updatedExams)
      setEditModal({ show: false, exam: null })
      toast.success('Exam updated successfully')
    } catch (error) {
      if (error.response?.status === 401) {
        navigate('/login')
        return
      }
      toast.error('Error updating exam')
    }
  }

  const handleDelete = async () => {
    try {
      await axios.delete(`/api/examcategory/${deleteModal.exam._id}`)
      setExams(exams.filter((e) => e._id !== deleteModal.exam._id))
      setDeleteModal({ show: false, exam: null })
      toast.success('Exam deleted successfully')
    } catch (error) {
      if (error.response?.status === 401) {
        navigate('/login')
        return
      }
      toast.error('Error deleting exam')
    }
  }

  if (loading) {
    return (
      <div className="d-flex justify-content-center p-4">
        <CSpinner />
      </div>
    )
  }

  return (
    <div className="p-4">
      <CCard>
        <CCardHeader>
          <strong>Create Exam</strong>
        </CCardHeader>
        <CCardBody>
          {error && <CAlert color="danger">{error}</CAlert>}
          <CForm onSubmit={handleCreateExam}>
            <div className="row g-3">
              <div className="col-md-4">
                <CFormInput
                  type="text"
                  placeholder="Enter exam category"
                  value={newExam.category}
                  onChange={(e) => setNewExam({ ...newExam, category: e.target.value })}
                  required
                  label="Exam Category"
                />
              </div>
              <div className="col-md-4">
                <CFormInput
                  type="text"
                  placeholder="Enter exam code"
                  value={newExam.code}
                  onChange={(e) => setNewExam({ ...newExam, code: e.target.value })}
                  required
                  label="Exam Code"
                />
              </div>
              <div className="col-md-4">
                <CFormSelect
                  value={newExam.type}
                  onChange={(e) => setNewExam({ ...newExam, type: e.target.value })}
                  required
                  label="Type"
                >
                  <option value="Internal">Internal</option>
                  <option value="External">External</option>
                </CFormSelect>
              </div>
            </div>
            <CButton type="submit" color="primary" className="mt-3" disabled={isSubmitting}>
              {isSubmitting ? <CSpinner size="sm" /> : 'Create Exam'}
            </CButton>
          </CForm>
        </CCardBody>
      </CCard>

      <CCard className="mt-4">
        <CCardHeader>
          <strong>Exams</strong>
        </CCardHeader>
        <CCardBody>
          <CTable align="middle" hover responsive>
            <CTableHead>
              <CTableRow>
                <CTableHeaderCell>Category</CTableHeaderCell>
                <CTableHeaderCell>Code</CTableHeaderCell>
                <CTableHeaderCell>Type</CTableHeaderCell>
                <CTableHeaderCell>Actions</CTableHeaderCell>
              </CTableRow>
            </CTableHead>
            <CTableBody>
              {exams.map((exam) => (
                <CTableRow key={exam._id}>
                  <CTableDataCell>{exam.category}</CTableDataCell>
                  <CTableDataCell>{exam.code}</CTableDataCell>
                  <CTableDataCell>{exam.type}</CTableDataCell>
                  <CTableDataCell>
                    <CButton
                      color="info"
                      size="sm"
                      className="me-2"
                      onClick={() => {
                        setEditModal({ show: true, exam })
                        setEditExamData({
                          category: exam.category,
                          code: exam.code,
                          type: exam.type,
                        })
                      }}
                    >
                      Edit
                    </CButton>
                    <CButton
                      color="danger"
                      size="sm"
                      onClick={() => setDeleteModal({ show: true, exam })}
                    >
                      Delete
                    </CButton>
                  </CTableDataCell>
                </CTableRow>
              ))}
            </CTableBody>
          </CTable>
        </CCardBody>
      </CCard>

      <CModal visible={editModal.show} onClose={() => setEditModal({ show: false, exam: null })}>
        <CModalHeader closeButton>Edit Exam</CModalHeader>
        <CModalBody>
          <div className="row g-3">
            <div className="col-12">
              <CFormInput
                type="text"
                value={editExamData.category}
                onChange={(e) => setEditExamData({ ...editExamData, category: e.target.value })}
                label="Exam Category"
                required
              />
            </div>
            <div className="col-12">
              <CFormInput
                type="text"
                value={editExamData.code}
                onChange={(e) => setEditExamData({ ...editExamData, code: e.target.value })}
                label="Exam Code"
                required
              />
            </div>
            <div className="col-12">
              <CFormSelect
                value={editExamData.type}
                onChange={(e) => setEditExamData({ ...editExamData, type: e.target.value })}
                required
                label="Type"
              >
                <option value="Internal">Internal</option>
                <option value="External">External</option>
              </CFormSelect>
            </div>
          </div>
        </CModalBody>
        <CModalFooter>
          <CButton color="secondary" onClick={() => setEditModal({ show: false, exam: null })}>
            Cancel
          </CButton>
          <CButton color="primary" onClick={handleEdit}>
            Save Changes
          </CButton>
        </CModalFooter>
      </CModal>

      <CModal>
        <CModal
          visible={deleteModal.show}
          onClose={() => setDeleteModal({ show: false, exam: null })}
        ></CModal>
        <CModalHeader closeButton>Delete Exam</CModalHeader>
        <CModalBody>
          Are you sure you want to delete the exam &quot;{deleteModal.exam?.category}&quot;?
        </CModalBody>
        <CModalFooter>
          <CButton color="secondary" onClick={() => setDeleteModal({ show: false, exam: null })}>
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

export default CreateExam
