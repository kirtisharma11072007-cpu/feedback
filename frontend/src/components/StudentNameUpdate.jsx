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
  CFormInput,
} from '@coreui/react'
import { toast } from 'react-toastify'
import 'react-toastify/dist/ReactToastify.css'

const StudentNameUpdate = () => {
  const navigate = useNavigate()
  const [branches, setBranches] = useState([])
  const [years, setYears] = useState([])
  const [divisions, setDivisions] = useState([])
  const [selectedBranch, setSelectedBranch] = useState('')
  const [selectedYear, setSelectedYear] = useState('')
  const [selectedDivision, setSelectedDivision] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [showResults, setShowResults] = useState(false)
  const [institution, setInstitution] = useState(null)
  const [students, setStudents] = useState([])
  const [currentPage, setCurrentPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)
  const [itemsPerPage] = useState(100)
  const [updatingAll, setUpdatingAll] = useState(false)
  const [changedFields, setChangedFields] = useState({})
  const [originalStudents, setOriginalStudents] = useState([])

  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true)
        const [branchResponse, yearResponse, divisionResponse, institutionResponse] =
          await Promise.all([
            axios.get('/api/branches'),
            axios.get('/api/years'),
            axios.get('/api/divisions'),
            axios.get('/api/institution'),
          ])

        setBranches(branchResponse.data)
        setYears(yearResponse.data)
        setDivisions(divisionResponse.data)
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

  const handleInputChange = (studentId, field, value) => {
    setStudents((prevStudents) => {
      return prevStudents.map((student) => {
        if (student._id === studentId) {
          const originalStudent = originalStudents.find((s) => s._id === studentId)
          const hasChanged = originalStudent[field] !== value

          setChangedFields((prev) => ({
            ...prev,
            [studentId]: {
              ...prev[studentId],
              [field]: hasChanged,
            },
          }))

          return { ...student, [field]: value }
        }
        return student
      })
    })
  }

  const handleUpdateAll = async () => {
    if (!students.length) {
      toast.error('No students to update')
      return
    }

    setUpdatingAll(true)
    const toastId = toast.loading('Updating student names...')

    try {
      let successCount = 0
      let failCount = 0
      let errors = []

      for (const student of students) {
        const studentChanges = changedFields[student._id] || {}
        if (Object.keys(studentChanges).length === 0) continue

        const hasInvalidFields =
          !student.firstName?.trim() || !student.surName?.trim() || !student.fullName?.trim()

        if (hasInvalidFields) {
          failCount++
          errors.push(`${student.rollNumber}: First Name, Surname and Full Name are required`)
          continue
        }

        try {
          await axios.put(`/api/student-registration/${student._id}`, {
            firstName: student.firstName?.trim(),
            surName: student.surName?.trim(),
            fullName: student.fullName?.trim(),
            fatherName: student.fatherName?.trim() || '',
            motherName: student.motherName?.trim() || '',
            changedFields: studentChanges,
          })
          successCount++
        } catch (error) {
          console.error('Error updating student:', error)
          failCount++
          errors.push(`${student.rollNumber}: ${error.response?.data?.message || 'Update failed'}`)
        }
      }

      if (failCount === 0) {
        toast.update(toastId, {
          render: `Successfully updated ${successCount} students`,
          type: 'success',
          isLoading: false,
          autoClose: 3000,
        })
        setChangedFields({})
        setOriginalStudents([...students])
      } else {
        toast.update(toastId, {
          render: `Updated ${successCount} students, failed to update ${failCount} students`,
          type: 'warning',
          isLoading: false,
          autoClose: 5000,
        })
        console.error('Update errors:', errors)
      }
    } catch (error) {
      console.error('Error in batch update:', error)
      toast.update(toastId, {
        render: error.response?.data?.message || 'Failed to update student names',
        type: 'error',
        isLoading: false,
        autoClose: 3000,
      })
    } finally {
      setUpdatingAll(false)
    }
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!selectedBranch || !selectedYear || !selectedDivision) {
      toast.error('Please select all required fields')
      return
    }

    setIsSubmitting(true)
    try {
      const response = await axios.get('/api/student-registration/search', {
        params: {
          branch_id: selectedBranch,
          year_id: selectedYear,
          division_id: selectedDivision,
          page: currentPage,
          limit: itemsPerPage,
        },
      })

      if (response.data.students.length === 0) {
        toast.error('No students found for selected criteria')
        return
      }

      setStudents(response.data.students)
      setOriginalStudents(response.data.students)
      setTotalPages(response.data.totalPages)
      setShowResults(true)
      setChangedFields({})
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
      const response = await axios.get('/api/student-registration/search', {
        params: {
          branch_id: selectedBranch,
          year_id: selectedYear,
          division_id: selectedDivision,
          page: page,
          limit: itemsPerPage,
        },
      })
      setStudents(response.data.students)
      setCurrentPage(page)
    } catch (error) {
      console.error('Error fetching students:', error)
      toast.error(error.response?.data?.message || 'Failed to fetch students')
    } finally {
      setLoading(false)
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

  const renderTableRow = (student) => {
    const studentChanges = changedFields[student._id] || {}
    return (
      <CTableRow key={student._id}>
        <CTableDataCell>
          <span className="text-muted">{student.rollNumber}</span>
        </CTableDataCell>
        <CTableDataCell>
          <CFormInput
            type="text"
            value={student.firstName || ''}
            onChange={(e) => handleInputChange(student._id, 'firstName', e.target.value)}
            className={studentChanges.firstName ? 'border-primary' : ''}
            required
          />
        </CTableDataCell>
        <CTableDataCell>
          <CFormInput
            type="text"
            value={student.surName || ''}
            onChange={(e) => handleInputChange(student._id, 'surName', e.target.value)}
            className={studentChanges.surName ? 'border-primary' : ''}
            required
          />
        </CTableDataCell>
        <CTableDataCell>
          <CFormInput
            type="text"
            value={student.fullName || ''}
            onChange={(e) => handleInputChange(student._id, 'fullName', e.target.value)}
            className={studentChanges.fullName ? 'border-primary' : ''}
            required
          />
        </CTableDataCell>
        <CTableDataCell>
          <CFormInput
            type="text"
            value={student.fatherName || ''}
            onChange={(e) => handleInputChange(student._id, 'fatherName', e.target.value)}
            className={studentChanges.fatherName ? 'border-primary' : ''}
          />
        </CTableDataCell>
        <CTableDataCell>
          <CFormInput
            type="text"
            value={student.motherName || ''}
            onChange={(e) => handleInputChange(student._id, 'motherName', e.target.value)}
            className={studentChanges.motherName ? 'border-primary' : ''}
          />
        </CTableDataCell>
      </CTableRow>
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
                  required
                  label="Select Branch"
                >
                  <option value="">Choose branch...</option>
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
                  label="Select Year"
                >
                  <option value="">Choose year...</option>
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
                  'Search'
                )}
              </CButton>
            </div>
          </CForm>
        </CCardBody>
      </CCard>

      {showResults && (
        <CCard className="mt-4">
          <CCardHeader>
            <strong>Student List</strong>
          </CCardHeader>
          <CCardBody>
            <div className="text-center mb-4">
              <h5 className="mb-1 fw-bold text-primary">{institution?.college_name}</h5>
              <p className="small text-muted mb-3">{institution?.college_address}</p>
              <h3 className="mb-1 fw-bold small text-bold">STUDENT NAME UPDATE</h3>
            </div>

            <CTable bordered hover responsive>
              <CTableHead>
                <CTableRow>
                  <CTableHeaderCell>Roll Number</CTableHeaderCell>
                  <CTableHeaderCell>First Name</CTableHeaderCell>
                  <CTableHeaderCell>Surname</CTableHeaderCell>
                  <CTableHeaderCell>Full Name</CTableHeaderCell>
                  <CTableHeaderCell>Father&apos;s Name</CTableHeaderCell>
                  <CTableHeaderCell>Mother&apos;s Name</CTableHeaderCell>
                </CTableRow>
              </CTableHead>
              <CTableBody>
                {students.length > 0 ? (
                  students.map((student) => renderTableRow(student))
                ) : (
                  <CTableRow>
                    <CTableDataCell colSpan="6" className="text-center">
                      No students found
                    </CTableDataCell>
                  </CTableRow>
                )}
              </CTableBody>
            </CTable>

            {students.length > 0 && (
              <div className="mt-3 d-flex justify-content-between align-items-center">
                <CPagination aria-label="Page navigation">
                  <CPaginationItem
                    aria-label="Previous"
                    disabled={currentPage === 1}
                    onClick={() => handlePageChange(currentPage - 1)}
                  >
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
                    'Update All'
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

export default StudentNameUpdate
