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
import { getBrowserInfo, getClientInfo } from '../utils/browserInfo'

const CreateBranch = () => {
  const [branches, setBranches] = useState([])
  const [newBranch, setNewBranch] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [editModal, setEditModal] = useState({ show: false, branch: null })
  const [deleteModal, setDeleteModal] = useState({ show: false, branch: null })
  const [editBranchName, setEditBranchName] = useState('')

  useEffect(() => {
    const fetchBranches = async () => {
      try {
        const response = await axios.get('http://localhost:5000/api/branches')
        // Sort branches alphabetically by name
        const sortedBranches = response.data.sort((a, b) => a.name.localeCompare(b.name))
        setBranches(sortedBranches)
      } catch (error) {
        setError('Error fetching branches')
      } finally {
        setLoading(false)
      }
    }

    fetchBranches()
  }, [])

  const handleCreateBranch = async (e) => {
    e.preventDefault()
    setIsSubmitting(true)
    try {
      const response = await axios.post('http://localhost:5000/api/branches', {
        name: newBranch,
        metadata: getClientInfo()
      })
      const updatedBranches = [...branches, response.data].sort((a, b) =>
        a.name.localeCompare(b.name),
      )
      setBranches(updatedBranches)
      setNewBranch('')
      toast.success('Branch created successfully')
    } catch (error) {
      toast.error('Error creating branch')
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleEdit = async () => {
    try {
      const response = await axios.put(
        `http://localhost:5000/api/branches/${editModal.branch._id}`,
        {
          name: editBranchName,
          metadata: getClientInfo()
        },
      )
      // Update branch and sort
      const updatedBranches = branches
        .map((b) => (b._id === editModal.branch._id ? response.data : b))
        .sort((a, b) => a.name.localeCompare(b.name))
      setBranches(updatedBranches)
      setEditModal({ show: false, branch: null })
      toast.success('Branch updated successfully')
    } catch (error) {
      toast.error('Error updating branch')
    }
  }

  const handleDelete = async () => {
    try {
      await axios.delete(`http://localhost:5000/api/branches/${deleteModal.branch._id}`)
      setBranches(branches.filter((b) => b._id !== deleteModal.branch._id))
      setDeleteModal({ show: false, branch: null })
      toast.success('Branch deleted successfully')
    } catch (error) {
      toast.error('Error deleting branch')
    }
  }

  return (
    <div className="p-4">
      <CCard>
        <CCardHeader>Create Branch</CCardHeader>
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
        <CCardHeader>Branches</CCardHeader>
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
