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
import { getClientInfo } from '../utils/browserInfo'

const CreateBatch = () => {
  const [batches, setBatches] = useState([])
  const [newBatch, setNewBatch] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [editModal, setEditModal] = useState({ show: false, batch: null })
  const [deleteModal, setDeleteModal] = useState({ show: false, batch: null })
  const [editBatchName, setEditBatchName] = useState('')

  useEffect(() => {
    const fetchBatches = async () => {
      try {
        const response = await axios.get('http://localhost:5000/api/batches')
        const sortedBatches = response.data.sort((a, b) => {
          const splitBatchName = (name) => {
            const match = name.match(/^([A-Za-z]+)(\d+)$/)
            if (!match) return { letters: name, numbers: 0 }
            return {
              letters: match[1],
              numbers: parseInt(match[2], 10),
            }
          }

          const batchA = splitBatchName(a.name)
          const batchB = splitBatchName(b.name)

          if (batchA.letters !== batchB.letters) {
            return batchA.letters.localeCompare(batchB.letters)
          }
          return batchA.numbers - batchB.numbers
        })
        setBatches(sortedBatches)
      } catch (error) {
        setError('Error fetching batches')
      } finally {
        setLoading(false)
      }
    }

    fetchBatches()
  }, [])

  const handleCreateBatch = async (e) => {w
    e.preventDefault()
    // Updated validation regex to only allow single letter followed by numbers
    if (!/^[A-Z][0-9]+$/i.test(newBatch)) {
      toast.error('Batch name must be a single letter followed by numbers (e.g., A1, B2)')
      return
    }

    setIsSubmitting(true)
    try {
      const response = await axios.post('http://localhost:5000/api/batches', {
        name: newBatch.toUpperCase(), // Normalize to uppercase
        metadata: {
          browser_name: navigator.userAgent,
          ip: await fetch('https://api.ipify.org?format=json')
            .then(res => res.json())
            .then(data => data.ip)
            .catch(() => 'unknown')
        }
      })
      setBatches([...batches, response.data].sort((a, b) => a.name.localeCompare(b.name)))
      setNewBatch('')
      toast.success('Batch created successfully')
    } catch (error) {
      toast.error(error.response?.data?.error || 'Error creating batch')
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleEdit = async () => {
    if (!/^[A-Z][0-9]+$/i.test(editBatchName)) {
      toast.error('Batch name must be a single letter followed by numbers (e.g., A1, B2)')
      return
    }

    try {
      const response = await axios.put(`http://localhost:5000/api/batches/${editModal.batch._id}`, {
        name: editBatchName.toUpperCase(),
        metadata: {
          browser_name: navigator.userAgent,
          ip: await fetch('https://api.ipify.org?format=json')
            .then(res => res.json())
            .then(data => data.ip)
            .catch(() => 'unknown')
        }
      })
      const updatedBatches = batches
        .map((b) => (b._id === editModal.batch._id ? response.data : b))
        .sort((a, b) => a.name.localeCompare(b.name))
      setBatches(updatedBatches)
      setEditModal({ show: false, batch: null })
      toast.success('Batch updated successfully')
    } catch (error) {
      toast.error('Error updating batch')
    }
  }

  const handleDelete = async () => {
    try {
      await axios.delete(`http://localhost:5000/api/batches/${deleteModal.batch._id}`)
      setBatches(batches.filter((b) => b._id !== deleteModal.batch._id))
      setDeleteModal({ show: false, batch: null })
      toast.success('Batch deleted successfully')
    } catch (error) {
      toast.error('Error deleting batch')
    }
  }

  return (
    <div className="p-4">
      <CCard>
        <CCardHeader>Create Batch</CCardHeader>
        <CCardBody>
          <CForm onSubmit={handleCreateBatch}>
            <CFormInput
              type="text"
              placeholder="Enter batch name (e.g., A1, B2)"
              value={newBatch}
              onChange={(e) => setNewBatch(e.target.value)}
              required
            />
            <CButton type="submit" color="primary" className="mt-3" disabled={isSubmitting}>
              {isSubmitting ? 'Submitting...' : 'Create Batch'}
            </CButton>
          </CForm>
        </CCardBody>
      </CCard>

      <CCard className="mt-4">
        <CCardHeader>Batches</CCardHeader>
        <CCardBody>
          {loading ? (
            <CSpinner />
          ) : error ? (
            <CAlert color="danger">{error}</CAlert>
          ) : (
            <CListGroup>
              {batches.map((batch) => (
                <CListGroupItem
                  key={batch._id}
                  className="d-flex justify-content-between align-items-center"
                >
                  {batch.name}
                  <div className="d-flex gap-2">
                    <CButton
                      color="info"
                      size="sm"
                      onClick={() => {
                        setEditBatchName(batch.name)
                        setEditModal({ show: true, batch })
                      }}
                    >
                      Edit
                    </CButton>
                    <CButton
                      color="danger"
                      size="sm"
                      onClick={() => setDeleteModal({ show: true, batch })}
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
      <CModal visible={editModal.show} onClose={() => setEditModal({ show: false, batch: null })}>
        <CModalHeader closeButton>Edit Batch</CModalHeader>
        <CModalBody>
          <CFormInput
            type="text"
            value={editBatchName}
            onChange={(e) => setEditBatchName(e.target.value)}
          />
        </CModalBody>
        <CModalFooter>
          <CButton color="secondary" onClick={() => setEditModal({ show: false, batch: null })}>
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
        onClose={() => setDeleteModal({ show: false, batch: null })}
      >
        <CModalHeader closeButton>Confirm Delete</CModalHeader>
        <CModalBody>
          Are you sure you want to delete the batch &quot;{deleteModal.batch?.name}&quot;?
        </CModalBody>
        <CModalFooter>
          <CButton color="secondary" onClick={() => setDeleteModal({ show: false, batch: null })}>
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

export default CreateBatch
