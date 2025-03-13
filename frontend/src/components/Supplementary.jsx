import React, { useState, useEffect, useCallback } from 'react'
import { toast } from 'react-toastify'
import {
  CCard,
  CCardBody,
  CCardHeader,
  CForm,
  CFormLabel,
  CFormSelect,
  CTable,
  CTableHead,
  CTableBody,
  CTableRow,
  CTableHeaderCell,
  CTableDataCell,
  CButton,
  CPagination,
  CPaginationItem,
  CDropdown,
  CDropdownToggle,
  CDropdownMenu,
  CDropdownItem,
  CSpinner,
  CRow,
  CCol,
} from '@coreui/react'

const Supplementary = () => {
  const [students, setStudents] = useState([])
  const [selectedStudents, setSelectedStudents] = useState({})
  const [loading, setLoading] = useState(false)
  const [options, setOptions] = useState({
    branches: [],
    years: [],
  })
  const [filters, setFilters] = useState({
    branch_id: '',
    year_id: '',
  })
  const [pagination, setPagination] = useState({
    currentPage: 1,
    totalPages: 1,
    pageSize: 10,
    total: 0,
    pageSizeOptions: [5, 10, 25, 50, 100],
  })
  const [isSearchSubmitted, setIsSearchSubmitted] = useState(false)

  const getAuthHeaders = (method = 'GET') => {
    const token = localStorage.getItem('token')?.trim()
    if (!token) {
      return null
    }
    return {
      method,
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
    }
  }

  const handleCheckboxChange = (studentId) => {
    console.log('Checkbox changed for student:', studentId)
    setSelectedStudents((prev) => ({
      ...prev,
      [studentId]: !prev[studentId],
    }))
  }

  const performSearch = useCallback(
    async (page = 1, pageSize = pagination.pageSize) => {
      if (!filters.branch_id || !filters.year_id) return

      setLoading(true)
      try {
        const headers = getAuthHeaders('POST')
        if (!headers) throw new Error('No auth token')

        console.log('Making API request to register supplementary endpoint for data fetch')

        const response = await fetch('/api/marks/supplementary/register', {
          ...headers,
          body: JSON.stringify({
            branch_id: filters.branch_id,
            year_id: filters.year_id,
          }),
        })

        if (!response.ok) throw new Error('Search failed')

        const data = await response.json()
        console.log('API Response:', data)

        // Calculate pagination
        const start = (page - 1) * pageSize
        const end = start + pageSize
        const paginatedStudents = data.students.slice(start, end)

        setStudents(paginatedStudents || [])
        setPagination((prev) => ({
          ...prev,
          currentPage: page,
          totalPages: Math.ceil(data.total / pageSize),
          total: data.total,
        }))
        setIsSearchSubmitted(true)
      } catch (error) {
        console.error('Search error:', error)
        toast.error(error.message || 'Failed to fetch students')
      } finally {
        setLoading(false)
      }
    },
    [filters, pagination.pageSize],
  )

  const handleSearch = async (e) => {
    e.preventDefault()
    setIsSearchSubmitted(true)
    await performSearch(1)
  }

  const handlePageChange = (newPage) => {
    if (newPage === pagination.currentPage) return
    setPagination((prev) => ({
      ...prev,
      currentPage: newPage,
    }))
    performSearch(newPage)
  }

  const handlePageSizeChange = (newSize) => {
    setPagination((prev) => ({
      ...prev,
      pageSize: newSize,
      currentPage: 1,
    }))
    performSearch(1, newSize)
  }

  const handleFilterChange = (field, value) => {
    console.log('Filter changed:', { field, value })
    setFilters((prev) => ({
      ...prev,
      [field]: value,
    }))
  }

  useEffect(() => {
    const fetchOptions = async () => {
      try {
        const headers = getAuthHeaders()
        if (!headers) return

        const [branchesRes, yearsRes] = await Promise.all([
          fetch('/api/branches', headers),
          fetch('/api/years', headers),
        ])

        if (!branchesRes.ok || !yearsRes.ok) throw new Error('Failed to fetch options')

        const [branchesData, yearsData] = await Promise.all([branchesRes.json(), yearsRes.json()])

        setOptions({
          branches: branchesData.map((branch) => ({
            value: branch._id,
            label: branch.name,
          })),
          years: yearsData.map((year) => ({
            value: year._id,
            label: year.name,
          })),
        })
      } catch (error) {
        console.error('Error fetching options:', error)
      }
    }

    fetchOptions()
  }, [])

  const handleSaveSelected = async () => {
    const selectedStudentIds = Object.entries(selectedStudents)
      .filter(([_, isSelected]) => isSelected)
      .map(([id]) => id)

    console.log('Saving selected students:', selectedStudentIds)

    try {
      const headers = getAuthHeaders('POST')
      if (!headers) throw new Error('No auth token')

      if (selectedStudentIds.length === 0) {
        toast.warn('Please select at least one student')
        return
      }

      const requestBody = {
        studentIds: selectedStudentIds,
        branch_id: filters.branch_id,
        year_id: filters.year_id,
      }
      console.log('Save request body:', requestBody)

      const response = await fetch('/api/marks/supplementary/register', {
        ...headers,
        body: JSON.stringify(requestBody),
      })

      if (!response.ok) throw new Error('Failed to save')
      const result = await response.json()
      toast.success(result.message || 'Students registered successfully')
      setSelectedStudents({})
      // Refresh the data
      performSearch(pagination.currentPage)
    } catch (error) {
      console.error('Error saving selected students:', error)
      toast.error(error.message || 'Failed to register students')
    }
  }

  return (
    <>
      <CCard className="mb-4">
        <CCardHeader>
          <strong>Supplementary Exam Registration</strong>
        </CCardHeader>
        <CCardBody>
          <CForm onSubmit={handleSearch}>
            <CRow className="g-3">
              <CCol md={6}>
                <CFormLabel>Branch</CFormLabel>
                <CFormSelect
                  value={filters.branch_id}
                  onChange={(e) => handleFilterChange('branch_id', e.target.value)}
                  required
                >
                  <option value="">Select Branch</option>
                  {options.branches.map((branch) => (
                    <option key={branch.value} value={branch.value}>
                      {branch.label}
                    </option>
                  ))}
                </CFormSelect>
              </CCol>
              <CCol md={6}>
                <CFormLabel>Year</CFormLabel>
                <CFormSelect
                  value={filters.year_id}
                  onChange={(e) => handleFilterChange('year_id', e.target.value)}
                  required
                >
                  <option value="">Select Year</option>
                  {options.years.map((year) => (
                    <option key={year.value} value={year.value}>
                      {year.label}
                    </option>
                  ))}
                </CFormSelect>
              </CCol>
            </CRow>
            <div className="d-flex justify-content-end mt-3">
              <CButton type="submit" color="primary">
                {loading ? (
                  <>
                    <CSpinner size="sm" className="me-2" />
                    Searching...
                  </>
                ) : (
                  'Search'
                )}
              </CButton>
            </div>
          </CForm>
        </CCardBody>
      </CCard>

      {loading ? (
        <div className="d-flex justify-content-center p-4">
          <CSpinner />
        </div>
      ) : (
        isSearchSubmitted && (
          <CCard className="mb-4">
            <CCardHeader>
              <strong>Search Results</strong>
            </CCardHeader>
            <CCardBody>
              <CTable responsive striped>
                <CTableHead>
                  <CTableRow>
                    <CTableHeaderCell>Roll Number</CTableHeaderCell>
                    <CTableHeaderCell>Full Name</CTableHeaderCell>
                    <CTableHeaderCell>URN</CTableHeaderCell>
                    <CTableHeaderCell>Division</CTableHeaderCell>
                    <CTableHeaderCell>Fail</CTableHeaderCell>
                    <CTableHeaderCell>Grace</CTableHeaderCell>
                    <CTableHeaderCell className="text-center">Register</CTableHeaderCell>
                  </CTableRow>
                </CTableHead>
                <CTableBody>
                  {students.length === 0 ? (
                    <CTableRow>
                      <CTableDataCell colSpan="7" className="text-center">
                        No students found
                      </CTableDataCell>
                    </CTableRow>
                  ) : (
                    students.map((student) => (
                      <CTableRow key={student._id}>
                        <CTableDataCell>{student.rollNumber}</CTableDataCell>
                        <CTableDataCell>{student.fullName}</CTableDataCell>
                        <CTableDataCell>{student.universityRollNumber}</CTableDataCell>
                        <CTableDataCell>{student.division}</CTableDataCell>
                        <CTableDataCell>{student.failCount}</CTableDataCell>
                        <CTableDataCell>{student.graceCount}</CTableDataCell>
                        <CTableDataCell className="text-center">
                          <input
                            type="checkbox"
                            className="form-check-input"
                            checked={selectedStudents[student._id] || false}
                            onChange={() => handleCheckboxChange(student._id)}
                          />
                        </CTableDataCell>
                      </CTableRow>
                    ))
                  )}
                </CTableBody>
              </CTable>

              <div className="d-flex justify-content-between align-items-center mt-3">
                <div className="d-flex align-items-center">
                  <span className="me-2">Show</span>
                  <CDropdown>
                    <CDropdownToggle caret color="secondary" size="sm">
                      {pagination.pageSize} entries
                    </CDropdownToggle>
                    <CDropdownMenu>
                      {pagination.pageSizeOptions.map((size) => (
                        <CDropdownItem
                          key={size}
                          onClick={() => handlePageSizeChange(size)}
                          active={pagination.pageSize === size}
                        >
                          {size} entries
                        </CDropdownItem>
                      ))}
                    </CDropdownMenu>
                  </CDropdown>
                  <span className="ms-2">
                    Showing {(pagination.currentPage - 1) * pagination.pageSize + 1} to{' '}
                    {Math.min(pagination.currentPage * pagination.pageSize, pagination.total)} of{' '}
                    {pagination.total} entries
                  </span>
                </div>

                {pagination.totalPages > 1 && (
                  <CPagination size="sm">
                    <CPaginationItem
                      onClick={() => handlePageChange(1)}
                      disabled={pagination.currentPage === 1}
                    >
                      «
                    </CPaginationItem>
                    <CPaginationItem
                      onClick={() => handlePageChange(pagination.currentPage - 1)}
                      disabled={pagination.currentPage === 1}
                    >
                      ‹
                    </CPaginationItem>

                    {[...Array(pagination.totalPages)].map((_, idx) => (
                      <CPaginationItem
                        key={idx + 1}
                        active={idx + 1 === pagination.currentPage}
                        onClick={() => handlePageChange(idx + 1)}
                      >
                        {idx + 1}
                      </CPaginationItem>
                    ))}

                    <CPaginationItem
                      onClick={() => handlePageChange(pagination.currentPage + 1)}
                      disabled={pagination.currentPage === pagination.totalPages}
                    >
                      ›
                    </CPaginationItem>
                    <CPaginationItem
                      onClick={() => handlePageChange(pagination.totalPages)}
                      disabled={pagination.currentPage === pagination.totalPages}
                    >
                      »
                    </CPaginationItem>
                  </CPagination>
                )}
              </div>

              <div className="d-flex justify-content-end mt-4">
                <CButton color="primary" onClick={handleSaveSelected}>
                  Save Selected Students
                </CButton>
              </div>
            </CCardBody>
          </CCard>
        )
      )}
    </>
  )
}

export default Supplementary
