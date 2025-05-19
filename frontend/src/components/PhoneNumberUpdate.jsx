import React, { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import axios from '../utils'
import {
  CCard,
  CCardHeader,
  CCardBody,
  CForm,
  CFormSelect,
  CButton,
  CSpinner,
  CAlert,
  CTable,
  CTableHead,
  CTableBody,
  CTableRow,
  CTableHeaderCell,
  CTableDataCell,
  CPagination,
  CPaginationItem,
} from '@coreui/react'
import { toast } from 'react-toastify'
import 'react-toastify/dist/ReactToastify.css'

const AllNumberUpdate = () => {
  const navigate = useNavigate()
  const [years, setYears] = useState([])
  const [divisions, setDivisions] = useState([])
  const [branches, setBranches] = useState([])
  const [selectedYear, setSelectedYear] = useState('')
  const [selectedDivision, setSelectedDivision] = useState('')
  const [selectedBranch, setSelectedBranch] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [showResults, setShowResults] = useState(false)
  const [institution, setInstitution] = useState(null)
  const [students, setStudents] = useState([])
  const [currentPage, setCurrentPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)
  const [itemsPerPage] = useState(10)
  const [updatingAll, setUpdatingAll] = useState(false)
  const [changedFields, setChangedFields] = useState({})
  const [originalStudents, setOriginalStudents] = useState([])

  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true)
        const [yearResponse, divisionResponse, branchResponse, institutionResponse] = await Promise.all([
          axios.get('/api/years'),
          axios.get('/api/divisions'),
          axios.get('/api/branches'),
          axios.get('/api/institution'),
        ])

        setYears(yearResponse.data)
        setDivisions(divisionResponse.data)
        setBranches(branchResponse.data)
        setInstitution(institutionResponse.data)
      } catch (error) {
        console.error('Error fetching data:', error)
        toast.error(error.response?.data?.message || 'Error loading form options')
        if (error.response?.status === 401) {
          navigate('/login')
        }
      } finally {
        setLoading(false)
      }
    }

    fetchData()
  }, [navigate])

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!selectedYear || !selectedDivision) {
      toast.error('Please select all required fields')
      return
    }

    setIsSubmitting(true)
    try {
      // Build query parameters
      const params = {
        year_id: selectedYear,
        division_id: selectedDivision,
        page: currentPage,
        limit: itemsPerPage,
      }

      // Only add branch_id to params if it's selected
      if (selectedBranch) {
        params.branch_id = selectedBranch
      }

      const response = await axios.get('/api/student-registration/search', { params })

      if (response.data.students.length === 0) {
        toast.error('No students found for selected criteria')
        return
      }

      setStudents(response.data.students)
      setOriginalStudents(JSON.parse(JSON.stringify(response.data.students)))
      setTotalPages(response.data.totalPages)
      setShowResults(true)
      toast.success('Students loaded successfully')
    } catch (error) {
      console.error('Error fetching students:', error)
      toast.error(error.response?.data?.message || 'Failed to fetch students')
    } finally {
      setIsSubmitting(false)
    }
  }

  const handlePageChange = async (page) => {
    try {
      setLoading(true)

      // Build query parameters
      const params = {
        year_id: selectedYear,
        division_id: selectedDivision,
        page: page,
        limit: itemsPerPage,
      }

      // Only add branch_id to params if it's selected
      if (selectedBranch) {
        params.branch_id = selectedBranch
      }

      const response = await axios.get('/api/student-registration/search', { params })

      const updatedStudents = response.data.students.map((student) => ({
        ...student,
        ...Object.fromEntries(
          Object.entries(changedFields[student._id] || {}).map(([key, value]) => [
            key,
            students.find((s) => s._id === student._id)?.[key],
          ]),
        ),
      }))

      setStudents(updatedStudents)
      setOriginalStudents(JSON.parse(JSON.stringify(response.data.students)))
      setCurrentPage(page)
      setTotalPages(response.data.totalPages)
    } catch (error) {
      console.error('Error fetching students:', error)
      toast.error(error.response?.data?.message || 'Failed to fetch students')
    } finally {
      setLoading(false)
    }
  }

  const handleInputChange = (studentId, field, value) => {
    const originalStudent = originalStudents.find((s) => s._id === studentId)
    const hasChanged = originalStudent && originalStudent[field] !== value

    setChangedFields((prev) => ({
      ...prev,
      [studentId]: {
        ...prev[studentId],
        [field]: hasChanged,
      },
    }))

    setStudents((prevStudents) =>
      prevStudents.map((s) => (s._id === studentId ? { ...s, [field]: value } : s)),
    )
  }

  const handleUpdateAll = async () => {
    if (!students.length) {
      toast.error('No students to update')
      return
    }

    setUpdatingAll(true)
    const toastId = toast.loading('Updating student numbers...')

    try {
      let successCount = 0
      let failCount = 0

      for (const student of students) {
        const studentChanges = changedFields[student._id]
        if (!studentChanges) continue

        const updateData = {
          changedFields: {},
        }

        // Update list of fields to check
        const numberFields = [
          'alternateNumbers',
          'smsNumbers',
          'fatherNumbers',
          'motherNumbers',
        ]

        numberFields.forEach((field) => {
          if (studentChanges[field]) {
            updateData[field] = student[field]
            updateData.changedFields[field] = true
          }
        })

        if (Object.keys(updateData.changedFields).length === 0) continue

        try {
          await axios.put(`/api/student-registration/${student._id}/phone-numbers`, updateData)
          successCount++
        } catch (error) {
          console.error(`Error updating student ${student._id}:`, error)
          failCount++
        }
      }

      if (failCount === 0) {
        toast.update(toastId, {
          render: `Successfully updated ${successCount} students`,
          type: 'success',
          isLoading: false,
          autoClose: 3000,
        })
        // Refresh the current page to show updated data
        handlePageChange(currentPage)
      } else {
        toast.update(toastId, {
          render: `Updated ${successCount} students, failed to update ${failCount} students`,
          type: 'warning',
          isLoading: false,
          autoClose: 3000,
        })
      }
    } catch (error) {
      console.error('Error updating all students:', error)
      toast.update(toastId, {
        render: error.response?.data?.message || 'Failed to update student numbers',
        type: 'error',
        isLoading: false,
        autoClose: 3000,
      })
    } finally {
      setUpdatingAll(false)
    }
  }

  if (loading) {
    return (
      <div
        className="d-flex justify-content-center align-items-center"
        style={{ minHeight: '400px' }}
      >
        <CSpinner />
      </div>
    )
  }
  return (
    <div className="p-4">
      <CCard>
        <CCardHeader>
          <strong>Select Class Details</strong>
        </CCardHeader>
        <CCardBody>
          {error && <CAlert color="danger">{error}</CAlert>}
          <CForm onSubmit={handleSubmit}>
            <div className="row">
              <div className="col-md-4 mb-3">
                <CFormSelect
                  value={selectedBranch}
                  onChange={(e) => setSelectedBranch(e.target.value)}
                  label="Select Branch"
                >
                  <option value="">Choose Branch...</option>
                  {branches.map((branch) => (
                    <option key={branch._id} value={branch._id}>
                      {branch.name}
                    </option>
                  ))}
                </CFormSelect>
              </div>
              <div className="col-md-4 mb-3">
                <CFormSelect
                  value={selectedYear}
                  onChange={(e) => setSelectedYear(e.target.value)}
                  required
                  label="Select Class"
                >
                  <option value="">Choose Class...</option>
                  {years.map((year) => (
                    <option key={year._id} value={year._id}>
                      {year.name}
                    </option>
                  ))}
                </CFormSelect>
              </div>
              <div className="col-md-4 mb-3">
                <CFormSelect
                  value={selectedDivision}
                  onChange={(e) => setSelectedDivision(e.target.value)}
                  required
                  label="Select Division"
                >
                  <option value="">Choose division...</option>
                  {divisions.map((division) => (
                    <option key={division._id} value={division._id}>
                      {division.name}
                    </option>
                  ))}
                </CFormSelect>
              </div>
            </div>
            <div className="mt-3">
              <CButton type="submit" color="primary" disabled={isSubmitting}>
                {isSubmitting ? (
                  <>
                    <CSpinner size="sm" className="me-2" />
                    Searching...
                  </>
                ) : (
                  'Submit'
                )}
              </CButton>
            </div>
          </CForm>
        </CCardBody>
      </CCard>
      {showResults && (
        <CCard className="mt-4">
          <CCardHeader>
            <strong>Student Details Update</strong>
          </CCardHeader>
          <CCardBody>
            <div className="text-center mb-4">
              <h5 className="mb-1 fw-bold text-primary">{institution?.college_name}</h5>
              <p className="small text-muted mb-3">{institution?.college_address}</p>
              <h3 className="mb-1 fw-bold small text-bold">UPDATE STUDENT NUMBERS</h3>
            </div>
            <CTable bordered hover responsive>
              <CTableHead>
                <CTableRow>
                  <CTableHeaderCell>Name</CTableHeaderCell>
                  <CTableHeaderCell>Branch</CTableHeaderCell>
                  <CTableHeaderCell>Roll Number</CTableHeaderCell>
                  <CTableHeaderCell>Mobile Number</CTableHeaderCell>
                  <CTableHeaderCell>Alternate Numbers</CTableHeaderCell>
                  <CTableHeaderCell>SMS Numbers</CTableHeaderCell>
                  <CTableHeaderCell>Father's Numbers</CTableHeaderCell>
                  <CTableHeaderCell>Mother's Numbers</CTableHeaderCell>
                </CTableRow>
              </CTableHead>
              <CTableBody>
                {students.map((student) => {
                  return (
                    <CTableRow key={student._id}>
                      <CTableDataCell>{student.fullName}</CTableDataCell>
                      <CTableDataCell>{student.branch_id?.name || 'N/A'}</CTableDataCell>
                      <CTableDataCell>
                        <input
                          type="text"
                          className="form-control"
                          value={student.rollNumber || ''}
                          disabled
                          style={{
                            backgroundColor: '#e9ecef',
                            cursor: 'not-allowed',
                          }}
                        />
                      </CTableDataCell>
                      <CTableDataCell>
                        <input
                          type="text"
                          className="form-control"
                          value={student.mobileNumber || ''}
                          disabled
                          style={{
                            backgroundColor: '#e9ecef',
                            cursor: 'not-allowed',
                          }}
                        />
                      </CTableDataCell>
                      <CTableDataCell>
                        <input
                          type="text"
                          className="form-control"
                          value={student.alternateNumbers?.join(', ') || ''}
                          onChange={(e) =>
                            handleInputChange(
                              student._id,
                              'alternateNumbers',
                              e.target.value.split(',').map((n) => n.trim()),
                            )
                          }
                          style={{
                            backgroundColor: changedFields[student._id]?.alternateNumbers
                              ? '#fff3cd'
                              : 'inherit',
                          }}
                        />
                      </CTableDataCell>
                      <CTableDataCell>
                        <input
                          type="text"
                          className="form-control"
                          value={student.smsNumbers?.join(', ') || ''}
                          onChange={(e) =>
                            handleInputChange(
                              student._id,
                              'smsNumbers',
                              e.target.value.split(',').map((n) => n.trim()),
                            )
                          }
                          style={{
                            backgroundColor: changedFields[student._id]?.smsNumbers
                              ? '#fff3cd'
                              : 'inherit',
                          }}
                        />
                      </CTableDataCell>
                      <CTableDataCell>
                        <input
                          type="text"
                          className="form-control"
                          value={student.fatherNumbers?.join(', ') || ''}
                          onChange={(e) =>
                            handleInputChange(
                              student._id,
                              'fatherNumbers',
                              e.target.value.split(',').map((n) => n.trim()),
                            )
                          }
                          style={{
                            backgroundColor: changedFields[student._id]?.fatherNumbers
                              ? '#fff3cd'
                              : 'inherit',
                          }}
                        />
                      </CTableDataCell>
                      <CTableDataCell>
                        <input
                          type="text"
                          className="form-control"
                          value={student.motherNumbers?.join(', ') || ''}
                          onChange={(e) =>
                            handleInputChange(
                              student._id,
                              'motherNumbers',
                              e.target.value.split(',').map((n) => n.trim()),
                            )
                          }
                          style={{
                            backgroundColor: changedFields[student._id]?.motherNumbers
                              ? '#fff3cd'
                              : 'inherit',
                          }}
                        />
                      </CTableDataCell>
                    </CTableRow>
                  )
                })}
              </CTableBody>
            </CTable>
            {students.length > 0 && (
              <div className="d-flex justify-content-between align-items-center mt-3">
                <CPagination aria-label="Page navigation">
                  <CPaginationItem
                    aria-label="Previous"
                    disabled={currentPage === 1}
                    onClick={() => handlePageChange(currentPage - 1)}
                  >
                    <span aria-hidden="true">&laquo;</span>
                    <span aria-hidden="true">&laquo;</span>
                  </CPaginationItem>
                  {[...Array(totalPages)].map((_, index) => (
                    <CPaginationItem
                      key={index + 1}
                      active={currentPage === index + 1}
                      onClick={() => handlePageChange(index + 1)}
                    >
                      {index + 1}
                    </CPaginationItem>
                  ))}
                  <CPaginationItem
                    aria-label="Next"
                    disabled={currentPage === totalPages}
                    onClick={() => handlePageChange(currentPage + 1)}
                  >
                    <span aria-hidden="true">&raquo;</span>
                    <span aria-hidden="true">&raquo;</span>
                  </CPaginationItem>
                </CPagination>
                <CButton
                  color="primary"
                  onClick={handleUpdateAll}
                  disabled={updatingAll || !students.length}
                >
                  {updatingAll ? (
                    <>
                      <CSpinner size="sm" className="me-2" />
                      Updating...
                    </>
                  ) : (
                    'Submit'
                  )}
                </CButton>
              </div>
            )}
          </CCardBody>
        </CCard>
      )}
    </div>
  )
}

export default AllNumberUpdate
