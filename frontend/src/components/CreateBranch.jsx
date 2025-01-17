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

const CreateBranch = () => {
  const [branches, setBranches] = useState([])
  const [newBranch, setNewBranch] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [editModal, setEditModal] = useState({ show: false, branch: null })
  const [deleteModal, setDeleteModal] = useState({ show: false, branch: null })
  const [editBranchName, setEditBranchName] = useState('')

  const getAuthHeaders = () => {
    const token = localStorage.getItem('token')
    return {
      headers: {
        'x-auth-token': token,
        'Content-Type': 'application/json'
      }
    }
  }

  useEffect(() => {
    const fetchBranches = async () => {
      try {
        const response = await axios.get('http://localhost:5000/api/branches', getAuthHeaders())
        const sortedBranches = response.data.sort((a, b) => a.name.localeCompare(b.name))
        setBranches(sortedBranches)
      } catch (error) {
        if (error.response?.status === 401) {
          window.location.href = '/login'
        }
        setError('Error fetching branches')
      } finally {
        setLoading(false)
      }
    }

    fetchBranches()
  }, [])

  const handleCreateBranch = async (e) => {
    e.preventDefault()
    if (!newBranch.trim()) {
      toast.error('Branch name cannot be empty')
      return
    }

    setIsSubmitting(true)
    try {
      const headers = getAuthHeaders();
      // Check if branch already exists
      const existingBranch = branches.find(
        (b) => b.name.toLowerCase() === newBranch.toLowerCase()
      )
      if (existingBranch) {
        toast.error('Branch with this name already exists')
        return
      }

      const response = await axios.post(
        'http://localhost:5000/api/branches',
        {
          name: newBranch.trim(),
          adminId: localStorage.getItem('adminId')
        },
        headers
      );

      const updatedBranches = [...branches, response.data].sort((a, b) =>
        a.name.localeCompare(b.name),
      )
      setBranches(updatedBranches)
      setNewBranch('')
      toast.success('Branch created successfully')
    } catch (error) {
      const errorMsg = error.response?.data?.message ||
                      (error.message === 'No authentication token found' ?
                       'Please login again' : 'Error creating branch');
      toast.error(errorMsg);
      if (error.response?.status === 401) {
        // Handle unauthorized - perhaps redirect to login
        console.log('Unauthorized - redirect to login');
      }
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleEdit = async () => {
    try {
      const response = await axios.put(
        `http://localhost:5000/api/branches/${editModal.branch._id}`,
        {
          name: editBranchName
        },
        getAuthHeaders()
      )
      // Update branch and sort
      const updatedBranches = branches
        .map((b) => (b._id === editModal.branch._id ? response.data : b))
        .sort((a, b) => a.name.localeCompare(b.name))
      setBranches(updatedBranches)
      setEditModal({ show: false, branch: null })
      toast.success('Branch updated successfully')
    } catch (error) {
      toast.error(error.response?.data?.message || 'Error updating branch')
    }
  }

  const handleDelete = async () => {
    try {
      await axios.delete(`http://localhost:5000/api/branches/${deleteModal.branch._id}`, getAuthHeaders())
      setBranches(branches.filter((b) => b._id !== deleteModal.branch._id))
      setDeleteModal({ show: false, branch: null })
      toast.success('Branch deleted successfully')
    } catch (error) {
      toast.error(error.response?.data?.message || 'Error deleting branch')
    }
  }

  return (
    <div className="p-4">
      <CCard>
        <CCardHeader><strong>Create Branch</strong></CCardHeader>
        <CCardBody>
          <CForm onSubmit={handleCreateBranch}>
            <CFormInput
              type="text"
              placeholder="Enter branch name"
              value={newBranch}
              onChange={(e) => setNewBranch(e.target.value)}
              required
            />
            <CButton type="submit" color="primary" className="mt-3" disabled={isSubmitting}>
              {isSubmitting ? 'Submitting...' : 'Create Branch'}
            </CButton>
          </CForm>
        </CCardBody>
      </CCard>

      <CCard className="mt-4">
        <CCardHeader><strong>Branches</strong></CCardHeader>
        <CCardBody>
          {loading ? (
            <CSpinner />
          ) : error ? (
            <CAlert color="danger">{error}</CAlert>
          ) : (
            <CListGroup>
              {branches.map((branch) => (
                <CListGroupItem
                  key={branch._id}
                  className="d-flex justify-content-between align-items-center"
                >
                  {branch.name}
                  <div className="d-flex gap-2">
                    <CButton
                      color="info"
                      size="sm"
                      onClick={() => {
                        setEditBranchName(branch.name)
                        setEditModal({ show: true, branch })
                      }}
                    >
                      Edit
                    </CButton>
                    <CButton
                      color="danger"
                      size="sm"
                      onClick={() => setDeleteModal({ show: true, branch })}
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
      <CModal visible={editModal.show} onClose={() => setEditModal({ show: false, branch: null })}>
        <CModalHeader closeButton>Edit Branch</CModalHeader>
        <CModalBody>
          <CFormInput
            type="text"
            value={editBranchName}
            onChange={(e) => setEditBranchName(e.target.value)}
          />
        </CModalBody>
        <CModalFooter>
          <CButton color="secondary" onClick={() => setEditModal({ show: false, branch: null })}>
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
        onClose={() => setDeleteModal({ show: false, branch: null })}
      >
        <CModalHeader closeButton>Confirm Delete</CModalHeader>
        <CModalBody>
          Are you sure you want to delete the branch &quot;{deleteModal.branch?.name}&quot;?
        </CModalBody>
        <CModalFooter>
          <CButton color="secondary" onClick={() => setDeleteModal({ show: false, branch: null })}>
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

export default CreateBranch
