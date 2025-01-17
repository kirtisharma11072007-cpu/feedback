import React, { useState, useEffect } from 'react'
import axios from 'axios'
import { useNavigate } from 'react-router-dom'
import {
  CCard,
  CCardBody,
  CCardHeader,
  CForm,
  CFormTextarea,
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
} from '@coreui/react'
import { toast } from 'react-toastify'

const CreateQuestion = () => {
  const [questions, setQuestions] = useState([])
  const [newQuestion, setNewQuestion] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [editModal, setEditModal] = useState({ show: false, question: null })
  const [deleteModal, setDeleteModal] = useState({ show: false, question: null })
  const [editQuestionText, setEditQuestionText] = useState('')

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
    const fetchQuestions = async () => {
      setLoading(true)
      setError(null)
      try {
        const response = await axios.get('http://localhost:5000/api/questions', getAuthHeaders())
        const sortedQuestions = response.data.sort((a, b) =>
          a.question_text.localeCompare(b.question_text),
        )
        setQuestions(sortedQuestions)
      } catch (error) {
        if (error.message === 'No authentication token found' || error.response?.status === 401) {
          navigate('/login')
          toast.error('Please login to continue')
          return
        }
        setError('Error fetching questions')
        console.error('Error:', error)
      } finally {
        setLoading(false)
      }
    }

    fetchQuestions()
  }, [navigate])

  const handleCreateQuestion = async (e) => {
    e.preventDefault()
    if (!newQuestion.trim()) {
      toast.error('Question text cannot be empty')
      return
    }

    setIsSubmitting(true)
    try {
      const headers = getAuthHeaders()
      const response = await axios.post(
        'http://localhost:5000/api/questions',
        {
          question_text: newQuestion.trim(),
          adminId: localStorage.getItem('adminId'),
        },
        headers,
      )

      const updatedQuestions = [...questions, response.data].sort((a, b) =>
        a.question_text.localeCompare(b.question_text),
      )
      setQuestions(updatedQuestions)
      setNewQuestion('')
      toast.success('Question created successfully')
    } catch (error) {
      const errorMsg =
        error.response?.data?.message ||
        (error.message === 'No authentication token found'
          ? 'Please login again'
          : 'Error creating question')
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
      const response = await axios.put(
        `http://localhost:5000/api/questions/${editModal.question._id}`,
        { question_text: editQuestionText },
        getAuthHeaders(),
      )
      // Update and sort questions
      const updatedQuestions = questions
        .map((q) => (q._id === editModal.question._id ? response.data : q))
        .sort((a, b) => a.question_text.localeCompare(b.question_text))
      setQuestions(updatedQuestions)
      setEditModal({ show: false, question: null })
      toast.success('Question updated successfully')
    } catch (error) {
      if (error.response?.status === 401) {
        navigate('/login')
        return
      }
      toast.error('Error updating question')
    }
  }

  const handleDelete = async () => {
    try {
      await axios.delete(
        `http://localhost:5000/api/questions/${deleteModal.question._id}`,
        getAuthHeaders(),
      )
      setQuestions(questions.filter((q) => q._id !== deleteModal.question._id))
      setDeleteModal({ show: false, question: null })
      toast.success('Question deleted successfully')
    } catch (error) {
      if (error.response?.status === 401) {
        navigate('/login')
        return
      }
      toast.error('Error deleting question')
    }
  }

  return (
    <div className="p-4">
      <CCard>
        <CCardHeader>
          <strong>Create Question</strong>
        </CCardHeader>
        <CCardBody>
          <CForm onSubmit={handleCreateQuestion}>
            <div className="mb-3">
              <CFormTextarea
                placeholder="Enter question text"
                value={newQuestion}
                onChange={(e) => setNewQuestion(e.target.value)}
                rows={3}
                required
              />
            </div>
            <CButton type="submit" color="primary" disabled={isSubmitting}>
              {isSubmitting ? <CSpinner size="sm" /> : 'Create Question'}
            </CButton>
          </CForm>
        </CCardBody>
      </CCard>

      <CCard className="mt-4">
        <CCardHeader>
          <strong>Questions</strong>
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
                  <CTableHeaderCell>Question</CTableHeaderCell>
                  <CTableHeaderCell>Actions</CTableHeaderCell>
                </CTableRow>
              </CTableHead>
              <CTableBody>
                {questions.map((question) => (
                  <CTableRow key={question._id}>
                    <CTableDataCell>{question.question_text}</CTableDataCell>
                    <CTableDataCell>
                      <CButton
                        color="info"
                        size="sm"
                        className="me-2"
                        onClick={() => {
                          setEditModal({ show: true, question })
                          setEditQuestionText(question.question_text)
                        }}
                      >
                        Edit
                      </CButton>
                      <CButton
                        color="danger"
                        size="sm"
                        onClick={() => setDeleteModal({ show: true, question })}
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

      <CModal
        visible={editModal.show}
        onClose={() => setEditModal({ show: false, question: null })}
      >
        <CModalHeader closeButton>Edit Question</CModalHeader>
        <CModalBody>
          <CFormTextarea
            value={editQuestionText}
            onChange={(e) => setEditQuestionText(e.target.value)}
            rows={3}
          />
        </CModalBody>
        <CModalFooter>
          <CButton color="secondary" onClick={() => setEditModal({ show: false, question: null })}>
            Cancel
          </CButton>
          <CButton color="primary" onClick={handleEdit}>
            Save Changes
          </CButton>
        </CModalFooter>
      </CModal>

      <CModal
        visible={deleteModal.show}
        onClose={() => setDeleteModal({ show: false, question: null })}
      >
        <CModalHeader closeButton>Delete Question</CModalHeader>
        <CModalBody>Are you sure you want to delete this question?</CModalBody>
        <CModalFooter>
          <CButton
            color="secondary"
            onClick={() => setDeleteModal({ show: false, question: null })}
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

export default CreateQuestion
