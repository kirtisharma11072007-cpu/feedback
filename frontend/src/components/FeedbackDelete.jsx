import React, { useState, useEffect } from 'react'
import {
  CCard,
  CCardBody,
  CTable,
  CTableHead,
  CTableBody,
  CTableRow,
  CTableHeaderCell,
  CTableDataCell,
  CSpinner,
  CButton,
  CModal,
  CModalHeader,
  CModalBody,
  CModalFooter,
  CFormSelect,
  CForm,
} from '@coreui/react'
import axios from 'axios'
import { toast } from 'react-toastify'

const FeedbackDelete = () => {
  const [loading, setLoading] = useState(true)
  const [feedbackGroups, setFeedbackGroups] = useState([])
  const [deleteModal, setDeleteModal] = useState({ show: false, group: null })
  const [options, setOptions] = useState({
    branches: [],
    years: [],
    divisions: [],
  })
  const [filters, setFilters] = useState({
    branch: '',
    year: '',
    division: '',
  })
  const [showResults, setShowResults] = useState(false)

  const getAuthHeaders = () => {
    const token = localStorage.getItem('token')
    if (!token) {
      throw new Error('No authentication token found')
    }
    return {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    }
  }

  useEffect(() => {
    const fetchOptions = async () => {
      try {
        setLoading(true)
        const [branchRes, yearRes, divisionRes] = await Promise.all([
          axios.get('/api/branches', getAuthHeaders()),
          axios.get('/api/years', getAuthHeaders()),
          axios.get('/api/divisions', getAuthHeaders()),
        ])

        setOptions({
          branches: branchRes.data,
          years: yearRes.data,
          divisions: divisionRes.data,
        })
      } catch (error) {
        console.error('Error fetching options:', error)
        if (error.response?.status === 401) {
          toast.error('Please login to continue')
          // Optionally redirect to login page here
        } else {
          toast.error('Failed to load form options')
        }
      } finally {
        setLoading(false)
      }
    }

    fetchOptions()
  }, [])

  const handleFilterChange = (e) => {
    const { name, value } = e.target
    setFilters((prev) => ({
      ...prev,
      [name]: value,
    }))
  }

  const handleSearch = async () => {
    if (!filters.branch || !filters.year || !filters.division) {
      toast.error('Please select all required fields')
      return
    }

    try {
      setLoading(true)
      const response = await axios.get('/api/feedbacks', {
        ...getAuthHeaders(),
        params: {
          branch_id: filters.branch,
          year_id: filters.year,
          division_id: filters.division,
          deleted: false,
        },
      })

      if (!response.data || !Array.isArray(response.data)) {
        throw new Error('Invalid feedback data format')
      }

      const groups = [
        {
          branch: options.branches.find((b) => b._id === filters.branch)?.name || '',
          year: options.years.find((y) => y._id === filters.year)?.name || '',
          division: options.divisions.find((d) => d._id === filters.division)?.name || '',
          count: response.data.length,
          feedbacks: response.data.map((f) => f._id),
        },
      ]

      setFeedbackGroups(groups)
      setShowResults(true)
    } catch (error) {
      console.error('Error fetching feedbacks:', error)
      if (error.response?.status === 401) {
        toast.error('Please login to continue')
      } else {
        toast.error('Failed to fetch feedback data')
      }
      setFeedbackGroups([])
    } finally {
      setLoading(false)
    }
  }

  const handleDelete = async (group) => {
    try {
      setLoading(true)
      const response = await axios.post(
        '/api/feedbacks/delete',
        { feedbackIds: group.feedbacks },
        getAuthHeaders(),
      )

      if (response.data.modifiedCount > 0) {
        // Refresh the data instead of filtering
        await handleSearch()
        toast.success(`Successfully deleted ${response.data.modifiedCount} feedback records`)
        setDeleteModal({ show: false, group: null })
      } else {
        toast.warning('No records were deleted')
      }
    } catch (error) {
      console.error('Error deleting feedbacks:', error)
      toast.error(error.response?.data?.message || 'Failed to delete feedback records')
    } finally {
      setLoading(false)
    }
  }

  if (loading) {
    return (
      <div
        className="d-flex justify-content-center align-items-center"
        style={{ minHeight: '200px' }}
      >
        <CSpinner />
      </div>
    )
  }

  return (
    <div className="p-4">
      <CCard className="mb-4">
        <CCardBody>
          <h4 className="mb-4">Delete Feedback Records</h4>
          <CForm className="row g-3">
            <div className="col-md-4">
              <CFormSelect
                name="branch"
                label="Branch *"
                value={filters.branch}
                onChange={handleFilterChange}
              >
                <option value="">Select Branch</option>
                {options.branches.map((branch) => (
                  <option key={branch._id} value={branch._id}>
                    {branch.name}
                  </option>
                ))}
              </CFormSelect>
            </div>
            <div className="col-md-4">
              <CFormSelect
                name="year"
                label="Year *"
                value={filters.year}
                onChange={handleFilterChange}
              >
                <option value="">Select Year</option>
                {options.years.map((year) => (
                  <option key={year._id} value={year._id}>
                    {year.name}
                  </option>
                ))}
              </CFormSelect>
            </div>
            <div className="col-md-4">
              <CFormSelect
                name="division"
                label="Division *"
                value={filters.division}
                onChange={handleFilterChange}
              >
                <option value="">Select Division</option>
                {options.divisions.map((division) => (
                  <option key={division._id} value={division._id}>
                    {division.name}
                  </option>
                ))}
              </CFormSelect>
            </div>
            <div className="col-12">
              <CButton
                color="primary"
                onClick={handleSearch}
                disabled={!filters.branch || !filters.year || !filters.division}
              >
                Search Records
              </CButton>
            </div>
          </CForm>
        </CCardBody>
      </CCard>

      {showResults && (
        <CCard>
          <CCardBody>
            <h4 className="mb-4">Feedback Records</h4>
            <CTable bordered hover>
              <CTableHead>
                <CTableRow>
                  <CTableHeaderCell>Class Details</CTableHeaderCell>
                  <CTableHeaderCell className="text-center">Count</CTableHeaderCell>
                  <CTableHeaderCell className="text-center">Action</CTableHeaderCell>
                </CTableRow>
              </CTableHead>
              <CTableBody>
                {feedbackGroups.map((group, index) => (
                  <CTableRow key={index}>
                    <CTableDataCell>
                      <div>
                        <strong>Branch:</strong> {group.branch}
                      </div>
                      <div>
                        <strong>Year:</strong> {group.year}
                      </div>
                      <div>
                        <strong>Division:</strong> {group.division}
                      </div>
                    </CTableDataCell>
                    <CTableDataCell className="text-center align-middle">
                      {group.count}
                    </CTableDataCell>
                    <CTableDataCell className="text-center align-middle">
                      <CButton
                        color="danger"
                        size="sm"
                        onClick={() => setDeleteModal({ show: true, group })}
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
      )}

      <CModal
        visible={deleteModal.show}
        onClose={() => setDeleteModal({ show: false, group: null })}
      >
        <CModalHeader closeButton>Confirm Delete</CModalHeader>
        <CModalBody>
          Are you sure you want to delete all feedback records for:
          <br />
          <br />
          <strong>Branch:</strong> {deleteModal.group?.branch}
          <br />
          <strong>Year:</strong> {deleteModal.group?.year}
          <br /> <strong>Division:</strong> {deleteModal.group?.division}
          <br />
          <strong>Count:</strong> {deleteModal.group?.count} records
        </CModalBody>
        <CModalFooter>
          <CButton color="secondary" onClick={() => setDeleteModal({ show: false, group: null })}>
            Cancel
          </CButton>
          <CButton color="danger" onClick={() => handleDelete(deleteModal.group)}>
            Delete
          </CButton>
        </CModalFooter>
      </CModal>
    </div>
  )
}

export default FeedbackDelete
