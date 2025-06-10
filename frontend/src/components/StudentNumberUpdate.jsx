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

const StudentNumberUpdate = () => {
  const navigate = useNavigate()
  const [startingNumber, setStartingNumber] = useState('')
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
  const [changedDivision, setChangedDivision] = useState(false)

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
      setOriginalStudents(JSON.parse(JSON.stringify(response.data.students))) // Deep copy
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
      const generatedStudents = sessionStorage.getItem('generatedStudents')

      if (generatedStudents) {
        const allStudents = JSON.parse(generatedStudents)
        const pageStart = (page - 1) * itemsPerPage
        const pageEnd = pageStart + itemsPerPage
        const currentPageStudents = allStudents.slice(pageStart, pageEnd)

        const updatedStudents = currentPageStudents.map((student) => ({
          ...student,
          universityRollNumber: changedFields[student._id]?.universityRollNumber
            ? students.find((s) => s._id === student._id)?.universityRollNumber
            : student.universityRollNumber,
          universityAdditionalNumber: changedFields[student._id]?.universityAdditionalNumber
            ? students.find((s) => s._id === student._id)?.universityAdditionalNumber
            : student.universityAdditionalNumber,
        }))

        setStudents(updatedStudents)
        setOriginalStudents(JSON.parse(JSON.stringify(currentPageStudents)))
        setCurrentPage(page)
        setTotalPages(Math.ceil(allStudents.length / itemsPerPage))
      } else {
        const response = await axios.get('/api/student-registration/search', {
          params: {
            branch_id: selectedBranch,
            year_id: selectedYear,
            division_id: selectedDivision,
            page: page,
            limit: itemsPerPage,
          },
        })

        const updatedStudents = response.data.students.map((student) => ({
          ...student,
          universityRollNumber: changedFields[student._id]?.universityRollNumber
            ? students.find((s) => s._id === student._id)?.universityRollNumber
            : student.universityRollNumber,
          universityAdditionalNumber: changedFields[student._id]?.universityAdditionalNumber
            ? students.find((s) => s._id === student._id)?.universityAdditionalNumber
            : student.universityAdditionalNumber,
        }))

        setStudents(updatedStudents)
        setOriginalStudents(JSON.parse(JSON.stringify(response.data.students)))
        setCurrentPage(page)
        setTotalPages(response.data.totalPages)
      }
    } catch (error) {
      console.error('Error fetching students:', error)
      toast.error(error.response?.data?.message || 'Failed to fetch students')
    } finally {
      setLoading(false)
    }
  }

  const generateNumbers = () => {
    if (!startingNumber || isNaN(startingNumber)) {
      toast.error('Please enter a valid starting number')
      return
    }

    const start = parseInt(startingNumber)
    if (start < 0) {
      toast.error('Starting number must be positive')
      return
    }

    const getAllStudentsAndUpdate = async () => {
      try {
        setLoading(true)
        const response = await axios.get('/api/student-registration/search', {
          params: {
            branch_id: selectedBranch,
            year_id: selectedYear,
            division_id: selectedDivision,
            page: 1,
            limit: 1000,
          },
        })

        const totalStudents = response.data.students
        console.log(
          `Generating numbers for ${totalStudents.length} students starting from ${start}`,
        )

        const updatedStudents = totalStudents.map((student, index) => {
          const newRollNumber = (start + index).toString().padStart(2, '0')
          console.log(`Student ${student._id}: New roll number ${newRollNumber}`)
          return {
            ...student,
            rollNumber: newRollNumber,
          }
        })

        const pageStart = (currentPage - 1) * itemsPerPage
        const pageEnd = pageStart + itemsPerPage
        const currentPageStudents = updatedStudents.slice(pageStart, pageEnd)

        setStudents(currentPageStudents)
        setTotalPages(Math.ceil(updatedStudents.length / itemsPerPage))
        sessionStorage.setItem('generatedStudents', JSON.stringify(updatedStudents))

        // Mark all roll numbers as changed
        const newChangedFields = {}
        updatedStudents.forEach((student) => {
          newChangedFields[student._id] = { rollNumber: true }
        })
        setChangedFields(newChangedFields)

        toast.success('Roll numbers generated for all students. Use pagination to view all.')
      } catch (error) {
        console.error('Error generating numbers:', error)
        toast.error(error.response?.data?.message || 'Failed to generate roll numbers')
      } finally {
        setLoading(false)
      }
    }

    getAllStudentsAndUpdate()
  }

  const handleUpdateAll = async () => {
    if (!students.length) {
      toast.error('No students to update')
      return
    }

    setUpdatingAll(true)
    const toastId = toast.loading('Updating student numbers...')

    try {
      const generatedStudents = sessionStorage.getItem('generatedStudents')
      let studentsToUpdate = students

      if (generatedStudents) {
        studentsToUpdate = JSON.parse(generatedStudents)
      }

      let successCount = 0
      let failCount = 0
      const updatedStudentsList = [...students]
      const updatedChangedFields = { ...changedFields }

      for (const student of studentsToUpdate) {
        const studentChanges = changedFields[student._id]
        if (!studentChanges) {
          continue // Skip if no changes for this student
        }

        const updateData = {
          changedFields: {},
        }

        // Check each field that might have changed
        if (studentChanges.rollNumber) {
          updateData.rollNumber = student.rollNumber
          updateData.changedFields.rollNumber = true
        }
        if (studentChanges.universityRollNumber) {
          updateData.universityRollNumber = student.universityRollNumber
          updateData.changedFields.universityRollNumber = true
        }
        if (studentChanges.universityAdditionalNumber) {
          updateData.universityAdditionalNumber = student.universityAdditionalNumber
          updateData.changedFields.universityAdditionalNumber = true
        }
        if (studentChanges.division_id) {
          updateData.division_id = student.division_id
          updateData.changedFields.division_id = true
        }

        if (Object.keys(updateData.changedFields).length === 0) {
          continue // Skip if no actual changes to update
        }

        try {
          const response = await axios.put(
            `/api/student-registration/${student._id}/numbers`,
            updateData,
          )

          if (response.data.student) {
            const index = updatedStudentsList.findIndex((s) => s._id === student._id)
            if (index !== -1) {
              updatedStudentsList[index] = response.data.student
              delete updatedChangedFields[student._id]
            }
            successCount++
          }
        } catch (error) {
          console.error(`Error updating student ${student._id}:`, error)
          failCount++
        }
      }

      setStudents(updatedStudentsList)
      setOriginalStudents(JSON.parse(JSON.stringify(updatedStudentsList)))
      setChangedFields(updatedChangedFields)

      if (failCount === 0) {
        toast.update(toastId, {
          render: `Successfully updated ${successCount} students`,
          type: 'success',
          isLoading: false,
          autoClose: 3000,
        })
        sessionStorage.removeItem('generatedStudents')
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

  const handleInputChange = (studentId, field, value) => {
    const originalStudent = originalStudents.find((s) => s._id === studentId)
    const hasChanged = originalStudent && originalStudent[field] !== value

    console.log(
      `Field change - Student: ${studentId}, Field: ${field}, Value: ${value}, Changed: ${hasChanged}`,
    )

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

  const handleStudentDivisionChange = (studentId, divisionId) => {
    // Mark division as changed
    setChangedDivision(true)
    toast.info('Generate Numbers feature disabled due to manual edits')

    setChangedFields((prev) => ({
      ...prev,
      [studentId]: {
        ...prev[studentId],
        division_id: true
      }
    }))

    setStudents((prevStudents) =>
      prevStudents.map((s) => (s._id === studentId ? { ...s, division_id: divisionId } : s))
    )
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
              <h3 className="mb-1 fw-bold small text-bold">STUDENT NUMBER UPDATE</h3>
            </div>

            <div className="mb-3 d-flex align-items-center gap-3">
              <div style={{ width: '200px' }}>
                <CFormInput
                  type="number"
                  value={startingNumber}
                  onChange={(e) => setStartingNumber(e.target.value)}
                  label="Starting Number"
                  placeholder="Enter starting number"
                />
              </div>
              <CButton
                color="success"
                onClick={generateNumbers}
                className="mt-3"
                disabled={changedDivision}
                title={changedDivision ? "Generate Numbers feature disabled due to manual edits" : ""}
              >
                Generate Numbers
              </CButton>
            </div>

            {changedDivision && (
              <CAlert color="warning" className="mt-3">
                Generate Numbers feature disabled due to manual edits
              </CAlert>
            )}

            <CTable bordered hover responsive>
              <CTableHead>
                <CTableRow>
                  <CTableHeaderCell>Full Name</CTableHeaderCell>
                  <CTableHeaderCell>Roll Number</CTableHeaderCell>
                  <CTableHeaderCell>
                    University Roll Number
                    <div className="small text-muted">Manual edit only</div>
                  </CTableHeaderCell>
                  <CTableHeaderCell>
                    University Additional Number
                    <div className="small text-muted">Manual edit only</div>
                  </CTableHeaderCell>
                  <CTableHeaderCell>Division</CTableHeaderCell>
                </CTableRow>
              </CTableHead>
              <CTableBody>
                {students.map((student) => {
                  const originalStudent = originalStudents.find((s) => s._id === student._id)
                  return (
                    <CTableRow key={student._id}>
                      <CTableDataCell>
                        {student.fullName || `${student.firstName} ${student.surName}`}
                      </CTableDataCell>
                      <CTableDataCell>
                        <CFormInput
                          type="text"
                          value={student.rollNumber || ''}
                          onChange={(e) =>
                            handleInputChange(student._id, 'rollNumber', e.target.value)
                          }
                          style={{
                            backgroundColor: changedFields[student._id]?.rollNumber
                              ? '#fff3cd'
                              : 'inherit',
                          }}
                        />
                        {changedFields[student._id]?.rollNumber && (
                          <div className="small text-muted">
                            Original: {originalStudent?.rollNumber || 'None'}
                          </div>
                        )}
                      </CTableDataCell>
                      <CTableDataCell>
                        <CFormInput
                          type="text"
                          value={student.universityRollNumber || ''}
                          onChange={(e) =>
                            handleInputChange(student._id, 'universityRollNumber', e.target.value)
                          }
                          style={{
                            backgroundColor: changedFields[student._id]?.universityRollNumber
                              ? '#fff3cd'
                              : 'inherit',
                          }}
                        />
                        {changedFields[student._id]?.universityRollNumber && (
                          <div className="small text-muted">
                            Original: {originalStudent?.universityRollNumber || 'None'}
                          </div>
                        )}
                      </CTableDataCell>
                      <CTableDataCell>
                        <CFormInput
                          type="text"
                          value={student.universityAdditionalNumber || ''}
                          onChange={(e) =>
                            handleInputChange(
                              student._id,
                              'universityAdditionalNumber',
                              e.target.value,
                            )
                          }
                          style={{
                            backgroundColor: changedFields[student._id]
                              ?.universityAdditionalNumber
                              ? '#fff3cd'
                              : 'inherit',
                          }}
                        />
                        {changedFields[student._id]?.universityAdditionalNumber && (
                          <div className="small text-muted">
                            Original: {originalStudent?.universityAdditionalNumber || 'None'}
                          </div>
                        )}
                      </CTableDataCell>
                      <CTableDataCell>
                        <CFormSelect
                          value={student.division_id?._id || student.division_id || ''}
                          onChange={(e) => handleStudentDivisionChange(student._id, e.target.value)}
                          style={{
                            backgroundColor: changedFields[student._id]?.division_id
                              ? '#fff3cd'
                              : 'inherit',
                          }}
                        >
                          <option value="">Choose division...</option>
                          {divisions.map((division) => (
                            <option key={division._id} value={division._id}>
                              {division.name}
                            </option>
                          ))}
                        </CFormSelect>
                        {changedFields[student._id]?.division_id && (
                          <div className="small text-muted">
                            Original: {divisions.find(d => d._id === originalStudents.find(s => s._id === student._id)?.division_id)?.name || 'None'}
                          </div>
                        )}
                      </CTableDataCell>
                    </CTableRow>
                  )
                })}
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

export default StudentNumberUpdate
