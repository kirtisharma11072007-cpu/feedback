import React, { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  CCard,
  CCardBody,
  CCardHeader,
  CButton,
  CSpinner,
  CAlert,
  CTable,
  CTableHead,
  CTableRow,
  CTableHeaderCell,
  CTableBody,
  CTableDataCell,
  CModal,
  CModalHeader,
  CModalBody,
  CModalFooter,
  CFormInput,
  CPagination,
  CPaginationItem,
} from '@coreui/react'
import { toast } from 'react-toastify'
import axios from '../utils'
import ExportButtons from './ExportButtons'

const ExamMinMax = () => {
  const [loading, setLoading] = useState(true)
  const [exams, setExams] = useState([])
  const [error, setError] = useState(null)
  const [activeExam, setActiveExam] = useState(null)
  const [modalVisible, setModalVisible] = useState(false)
  const [modalMode, setModalMode] = useState('create')
  const [subjects, setSubjects] = useState([])
  const [marksData, setMarksData] = useState([])
  const [originalMarksData, setOriginalMarksData] = useState([])
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [deleteModal, setDeleteModal] = useState({ show: false, examId: null })
  const [loadMarksModal, setLoadMarksModal] = useState({
    show: false,
    selectedExam: null,
    showConfirmation: false,
  })
  const [currentPage, setCurrentPage] = useState(1)
  const [itemsPerPage] = useState(5)
  const [institution, setInstitution] = useState(null)

  const navigate = useNavigate()

  useEffect(() => {
    fetchData()
  }, [])

  const fetchData = async () => {
    try {
      setLoading(true)
      const [examResponse, subjectsResponse, marksResponse, institutionResponse] =
        await Promise.all([
          axios.get('/api/examcategory'),
          axios.get('/api/subjects?is_deleted=false'),
          axios.get('/api/exam-minmax'),
          axios.get('/api/institution'),
        ])

      const processedExams = examResponse.data
        .filter((exam) => !exam.is_deleted)
        .map((exam) => ({
          ...exam,
          hasMarks: marksResponse.data.some(
            (mark) => mark.examCategory._id === exam._id && !mark.is_deleted,
          ),
        }))

      setExams(processedExams)
      setSubjects(subjectsResponse.data)
      setInstitution(institutionResponse.data)
      setLoading(false)
    } catch (error) {
      console.error('Error fetching data:', error)
      setError('Error loading data')
      if (error.response?.status === 401) {
        navigate('/login')
      }
      setLoading(false)
    }
  }

  const handleLoadExamMarks = async (selectedExam) => {
    try {
      const response = await axios.get(`/api/exam-minmax/examcategory/${selectedExam._id}`)
      const formattedData = subjects.map((subject) => {
        const markData = response.data.find((mark) => mark.subject._id === subject._id) || {}
        return {
          subjectId: subject._id,
          subjectName: subject.name,
          minTheory: markData.minTheory || '0',
          maxTheory: markData.maxTheory || '0',
          minPractical: markData.minPractical || '0',
          maxPractical: markData.maxPractical || '0',
          minAssignment: markData.minAssignment || '0',
          maxAssignment: markData.maxAssignment || '0',
          minPass: markData.minSubjectPass || '0',
          maxTotal: markData.maxSubject || '0',
        }
      })
      setMarksData(formattedData)
      setLoadMarksModal({ show: false, selectedExam: null, showConfirmation: false })
      toast.success('Marks criteria loaded successfully')
    } catch (error) {
      toast.error('Error loading exam marks')
    }
  }

  const handleCreate = (exam) => {
    setActiveExam(exam)
    setMarksData(
      subjects.map((subject) => ({
        subjectId: subject._id,
        subjectName: subject.name,
        minTheory: '',
        maxTheory: '',
        minPractical: '',
        maxPractical: '',
        minAssignment: '',
        maxAssignment: '',
        minPass: '',
        maxTotal: '0',
      })),
    )
    setOriginalMarksData([])
    setModalMode('create')
    setModalVisible(true)
  }

  const handleView = async (exam) => {
    try {
      const response = await axios.get(`/api/exam-minmax/examcategory/${exam._id}`)
      const formattedData = subjects.map((subject) => {
        const markData = response.data.find((mark) => mark.subject._id === subject._id) || {}
        return {
          subjectId: subject._id,
          subjectName: subject.name,
          minTheory: markData.minTheory || '0',
          maxTheory: markData.maxTheory || '0',
          minPractical: markData.minPractical || '0',
          maxPractical: markData.maxPractical || '0',
          minAssignment: markData.minAssignment || '0',
          maxAssignment: markData.maxAssignment || '0',
          minPass: markData.minSubjectPass || '0',
          maxTotal: markData.maxSubject || '0',
        }
      })
      setActiveExam(exam)
      setMarksData(formattedData)
      setOriginalMarksData(formattedData)
      setModalMode('view')
      setModalVisible(true)
    } catch (error) {
      toast.error('Error loading exam marks')
    }
  }

  const handleEdit = async (exam) => {
    await handleView(exam)
    setModalMode('edit')
  }

  const handleDelete = async (examId) => {
    try {
      const response = await axios.delete(`/api/exam-minmax/examcategory/${examId}`)
      toast.success(response.data.message || 'Marks criteria deleted successfully')
      await fetchData()
      setDeleteModal({ show: false, examId: null })
    } catch (error) {
      const errorMessage =
        error.response?.data?.message ||
        error.response?.data?.error ||
        'Error deleting marks criteria'
      toast.error(errorMessage)
      console.error('Error deleting marks:', error)
    }
  }

  const validateMarks = (data) => {
    for (const subject of data) {
      const fields = [
        { name: 'minTheory', label: 'Minimum Theory' },
        { name: 'maxTheory', label: 'Maximum Theory' },
        { name: 'minPractical', label: 'Minimum Practical' },
        { name: 'maxPractical', label: 'Maximum Practical' },
        { name: 'minAssignment', label: 'Minimum Assignment' },
        { name: 'maxAssignment', label: 'Maximum Assignment' },
        { name: 'minPass', label: 'Minimum Passing' },
      ]

      for (const field of fields) {
        const value = Number(subject[field.name])
        if (isNaN(value) || value < 0) {
          toast.error(`${subject.subjectName}: ${field.label} must be a non-negative number`)
          return false
        }
      }

      if (Number(subject.minTheory) > Number(subject.maxTheory)) {
        toast.error(`${subject.subjectName}: Minimum theory marks cannot exceed maximum`)
        return false
      }
      if (Number(subject.minPractical) > Number(subject.maxPractical)) {
        toast.error(`${subject.subjectName}: Minimum practical marks cannot exceed maximum`)
        return false
      }
      if (Number(subject.minAssignment) > Number(subject.maxAssignment)) {
        toast.error(`${subject.subjectName}: Minimum assignment marks cannot exceed maximum`)
        return false
      }

      const totalMax =
        Number(subject.maxTheory || 0) +
        Number(subject.maxPractical || 0) +
        Number(subject.maxAssignment || 0)

      if (Number(subject.minPass) > totalMax) {
        toast.error(`${subject.subjectName}: Minimum passing marks cannot exceed total marks`)
        return false
      }

      subject.maxTotal = String(totalMax)
    }
    return true
  }

  const handleSave = async () => {
    if (!validateMarks(marksData)) return

    try {
      setIsSubmitting(true)
      const changedRecords = marksData.filter((subject) => {
        const original = originalMarksData.find((orig) => orig.subjectId === subject.subjectId)
        if (!original) return true

        return [
          'minTheory',
          'maxTheory',
          'minPractical',
          'maxPractical',
          'minAssignment',
          'maxAssignment',
          'minPass',
          'maxTotal',
        ].some((field) => subject[field] !== original[field])
      })

      const payload = {
        records: changedRecords.map((subject) => ({
          examCategory: activeExam._id,
          subject: subject.subjectId,
          minTheory: Number(subject.minTheory || 0),
          maxTheory: Number(subject.maxTheory || 0),
          minPractical: Number(subject.minPractical || 0),
          maxPractical: Number(subject.maxPractical || 0),
          minAssignment: Number(subject.minAssignment || 0),
          maxAssignment: Number(subject.maxAssignment || 0),
          minSubjectPass: Number(subject.minPass || 0),
          maxSubject: Number(subject.maxTotal || 0),
        })),
      }

      if (modalMode === 'create') {
        await axios.post('/api/exam-minmax', payload)
        toast.success('Marks criteria created successfully')
      } else {
        await axios.put(`/api/exam-minmax/examcategory/${activeExam._id}`, payload)
        toast.success('Marks criteria updated successfully')
      }

      await fetchData()
      setModalVisible(false)
    } catch (error) {
      const errorMessage =
        error.response?.data?.message ||
        error.response?.data?.error ||
        `Error ${modalMode === 'create' ? 'creating' : 'updating'} marks criteria`
      toast.error(errorMessage)
      console.error('Error saving marks:', error)
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleInputChange = (displayIndex, field, value) => {
    if (value && !/^\d+$/.test(value)) {
      return
    }

    // Calculate the actual index in the full data array
    const actualIndex = indexOfFirstItem + displayIndex

    const updatedData = [...marksData]
    updatedData[actualIndex] = {
      ...updatedData[actualIndex],
      [field]: value,
    }

    if (['maxTheory', 'maxPractical', 'maxAssignment'].includes(field)) {
      const total =
        Number(field === 'maxTheory' ? value : updatedData[actualIndex].maxTheory || 0) +
        Number(field === 'maxPractical' ? value : updatedData[actualIndex].maxPractical || 0) +
        Number(field === 'maxAssignment' ? value : updatedData[actualIndex].maxAssignment || 0)
      updatedData[actualIndex].maxTotal = String(total)
    }

    setMarksData(updatedData)
  }

  const getAllItemsForExport = () => {
    // Return all data for export instead of just current page
    return marksData.map((subject, index) => [
      index + 1,
      subject.subjectName,
      subject.minTheory,
      subject.maxTheory,
      subject.minPractical,
      subject.maxPractical,
      subject.minAssignment,
      subject.maxAssignment,
      subject.minPass,
      subject.maxTotal,
    ])
  }

  const handleExportData = (type) => {
    const element = document.getElementById('marksDetailTable')
    if (element) {
      if (type === 'excel') {
        ExportButtons.exportToExcel(
          element,
          `${activeExam?.category}_${activeExam?.code}_marks_criteria_complete`,
        )
      } else if (type === 'pdf') {
        ExportButtons.exportToPDF(
          element,
          `${activeExam?.category}_${activeExam?.code}_marks_criteria_complete`,
        )
      }
    }
  }

  const indexOfLastItem = currentPage * itemsPerPage
  const indexOfFirstItem = indexOfLastItem - itemsPerPage
  const currentItems = marksData.slice(indexOfFirstItem, indexOfLastItem)
  const totalPages = Math.ceil(marksData.length / itemsPerPage)

  const paginate = (pageNumber) => setCurrentPage(pageNumber)

  const renderMainTable = () => (
    <div>
      <div className="d-flex justify-content-between align-items-center mb-3">
        <div>
          <strong>Exam Categories & Marks Criteria</strong>
        </div>
      </div>
      <CTable bordered hover responsive>
        <CTableHead>
          <CTableRow className="text-center bg-light">
            <CTableHeaderCell style={{ width: '25%' }}>Category</CTableHeaderCell>
            <CTableHeaderCell style={{ width: '30%' }}>Code</CTableHeaderCell>
            <CTableHeaderCell style={{ width: '25%' }}>Type</CTableHeaderCell>
            <CTableHeaderCell style={{ width: '20%' }}>Actions</CTableHeaderCell>
          </CTableRow>
        </CTableHead>
        <CTableBody>
          {exams.map((exam) => (
            <CTableRow key={exam._id} className="text-center">
              <CTableDataCell className="align-middle">{exam.category}</CTableDataCell>
              <CTableDataCell className="align-middle">{exam.code}</CTableDataCell>
              <CTableDataCell className="align-middle">{exam.type}</CTableDataCell>
              <CTableDataCell>
                {!exam.hasMarks ? (
                  <CButton color="primary" size="sm" onClick={() => handleCreate(exam)}>
                    Create Marks Criteria
                  </CButton>
                ) : (
                  <div className="d-flex gap-2 justify-content-center">
                    <CButton color="info" size="sm" onClick={() => handleView(exam)}>
                      View
                    </CButton>
                    <CButton color="warning" size="sm" onClick={() => handleEdit(exam)}>
                      Edit
                    </CButton>
                    <CButton
                      color="danger"
                      size="sm"
                      onClick={() => setDeleteModal({ show: true, examId: exam._id })}
                    >
                      Delete
                    </CButton>
                  </div>
                )}
              </CTableDataCell>
            </CTableRow>
          ))}
        </CTableBody>
      </CTable>
    </div>
  )

  if (loading) {
    return (
      <div className="d-flex justify-content-center p-4">
        <CSpinner />
      </div>
    )
  }

  if (error) {
    return (
      <CAlert color="danger" className="m-4">
        {error}
      </CAlert>
    )
  }

  const renderTableRows = () => {
    return marksData.map((subject, index) => (
      <CTableRow
        key={subject.subjectId}
        style={{
          display:
            (index >= indexOfFirstItem && index < indexOfLastItem) || exportMode
              ? 'table-row'
              : 'none',
        }}
      >
        <CTableDataCell className="text-center align-middle">{index + 1}</CTableDataCell>
        <CTableDataCell className="align-middle">{subject.subjectName}</CTableDataCell>
        <CTableDataCell className="text-center">{subject.minTheory}</CTableDataCell>
        <CTableDataCell className="text-center">{subject.maxTheory}</CTableDataCell>
        <CTableDataCell className="text-center">{subject.minPractical}</CTableDataCell>
        <CTableDataCell className="text-center">{subject.maxPractical}</CTableDataCell>
        <CTableDataCell className="text-center">{subject.minAssignment}</CTableDataCell>
        <CTableDataCell className="text-center">{subject.maxAssignment}</CTableDataCell>
        <CTableDataCell className="text-center">{subject.minPass}</CTableDataCell>
        <CTableDataCell className="text-center fw-bold">{subject.maxTotal}</CTableDataCell>
      </CTableRow>
    ))
  }

  return (
    <div className="p-4">
      <CCard>
        <CCardHeader>
          <strong>Exam Categories & Marks Criteria</strong>
        </CCardHeader>
        <CCardBody>
          {error && <CAlert color="danger">{error}</CAlert>}
          {renderMainTable()}
        </CCardBody>
      </CCard>

      <CModal
        visible={loadMarksModal.show}
        onClose={() =>
          setLoadMarksModal({ show: false, selectedExam: null, showConfirmation: false })
        }
        alignment="center"
      >
        {!loadMarksModal.showConfirmation ? (
          <>
            <CModalHeader closeButton>Load Existing Marks Criteria</CModalHeader>
            <CModalBody>
              <div className="mb-3">
                <label className="form-label">Select Exam to Load From:</label>
                <select
                  className="form-select"
                  value={loadMarksModal.selectedExam?._id || ''}
                  onChange={(e) => {
                    const selected = exams.find((exam) => exam._id === e.target.value)
                    setLoadMarksModal((prev) => ({ ...prev, selectedExam: selected }))
                  }}
                >
                  <option value="">Select an exam...</option>
                  {exams
                    .filter((exam) => exam.hasMarks && exam._id !== activeExam?._id)
                    .map((exam) => (
                      <option key={exam._id} value={exam._id}>
                        {exam.category} - {exam.code} ({exam.type})
                      </option>
                    ))}
                </select>
              </div>
            </CModalBody>
            <CModalFooter>
              <CButton
                color="secondary"
                onClick={() =>
                  setLoadMarksModal({ show: false, selectedExam: null, showConfirmation: false })
                }
              >
                Cancel
              </CButton>
              <CButton
                color="primary"
                onClick={() => setLoadMarksModal((prev) => ({ ...prev, showConfirmation: true }))}
                disabled={!loadMarksModal.selectedExam}
              >
                Next
              </CButton>
            </CModalFooter>
          </>
        ) : (
          <>
            <CModalHeader closeButton>Confirm Load Marks</CModalHeader>
            <CModalBody>
              <div className="alert alert-warning">
                <h6 className="alert-heading mb-2">Please Confirm</h6>
                <p className="mb-0">
                  You are about to load marks criteria from{' '}
                  <strong>{loadMarksModal.selectedExam?.category}</strong> (
                  {loadMarksModal.selectedExam?.code}). This will replace any existing values in the
                  current form. Are you sure you want to proceed?
                </p>
              </div>
            </CModalBody>
            <CModalFooter>
              <CButton
                color="secondary"
                onClick={() => setLoadMarksModal((prev) => ({ ...prev, showConfirmation: false }))}
              >
                Back
              </CButton>
              <CButton
                color="primary"
                onClick={() => handleLoadExamMarks(loadMarksModal.selectedExam)}
              >
                Load Marks
              </CButton>
            </CModalFooter>
          </>
        )}
      </CModal>

      <CModal
        visible={modalVisible}
        onClose={() => {
          if (!isSubmitting) {
            setModalVisible(false)
            setCurrentPage(1)
          }
        }}
        size="xl"
        backdrop="static"
      >
        <CModalHeader closeButton>
          <div className="d-flex justify-content-between align-items-center w-100">
            <strong>
              {modalMode === 'view' ? 'View' : modalMode === 'edit' ? 'Edit' : 'Create'} Marks
              Criteria
            </strong>
            {modalMode === 'view' && marksData.length > 0 && (
              <ExportButtons
                elementId="marksDetailTable"
                filename={`${activeExam?.category}_${activeExam?.code}_marks_criteria_complete`}
                reportTitle="Exam Marks Criteria"
                institution={institution}
                excelData={[
                  [
                    'Sr No',
                    'Subject Name',
                    'Theory Marks - Min',
                    'Theory Marks - Max',
                    'Practical Marks - Min',
                    'Practical Marks - Max',
                    'Assignment Marks - Min',
                    'Assignment Marks - Max',
                    'Min Passing',
                    'Max Total',
                  ],
                  ...getAllItemsForExport(),
                ]}
                beforePDFExport={() => {
                  const rows = document.querySelectorAll('#marksDetailTable .d-none')
                  rows.forEach((row) => row.classList.remove('d-none'))
                  const pagination = document.querySelector('#marksDetailTable .pagination')
                  if (pagination) pagination.style.display = 'none'
                }}
                afterPDFExport={() => {
                  const rows = document.querySelectorAll('#marksDetailTable tr')
                  rows.forEach((row) => {
                    const index = parseInt(row.querySelector('td:first-child')?.textContent) - 1
                    if (index < indexOfFirstItem || index >= indexOfLastItem) {
                      row.classList.add('d-none')
                    }
                  })
                  const pagination = document.querySelector('#marksDetailTable .pagination')
                  if (pagination) pagination.style.display = 'flex'
                }}
              />
            )}
            {modalMode === 'create' && (
              <CButton
                color="info"
                size="sm"
                onClick={() => {
                  const existingExams = exams.filter((e) => e.hasMarks && e._id !== activeExam._id)
                  if (existingExams.length > 0) {
                    setLoadMarksModal({ show: true, selectedExam: existingExams[0] })
                  } else {
                    toast.warning('No existing exam marks criteria available to load from')
                  }
                }}
              >
                Load from Existing
              </CButton>
            )}
          </div>
        </CModalHeader>
        <CModalBody className="px-0">
          {modalMode === 'view' && (
            <div id="marksDetailTable">
              <div className="mb-4 p-3">
                <div className="text-center">
                  <h5 className="mb-1 fw-bold text-primary">{institution?.college_name}</h5>
                  <p className="small text-muted mb-3">{institution?.college_address}</p>
                  <h3 className="mb-1 fw-bold small text-bold">EXAM MARKS CRITERIA</h3>
                  {activeExam && (
                    <p className="mb-0">
                      <strong>{activeExam.category}</strong> ({activeExam.code} - {activeExam.type})
                    </p>
                  )}
                </div>
              </div>

              <div className="table-responsive">
                <CTable bordered hover className="m-0">
                  <CTableHead>
                    <CTableRow className="text-center">
                      <CTableHeaderCell style={{ width: '50px' }} className="align-middle">
                        #
                      </CTableHeaderCell>
                      <CTableHeaderCell style={{ width: '20%' }} className="align-middle">
                        Subject Name
                      </CTableHeaderCell>
                      <CTableHeaderCell colSpan="2">Theory Marks</CTableHeaderCell>
                      <CTableHeaderCell colSpan="2">Practical Marks</CTableHeaderCell>
                      <CTableHeaderCell colSpan="2">Assignment Marks</CTableHeaderCell>
                      <CTableHeaderCell style={{ width: '120px' }} className="align-middle">
                        Min Passing
                      </CTableHeaderCell>
                      <CTableHeaderCell style={{ width: '120px' }} className="align-middle">
                        Max Total
                      </CTableHeaderCell>
                    </CTableRow>
                    <CTableRow className="text-center">
                      <CTableHeaderCell colSpan="2"></CTableHeaderCell>
                      <CTableHeaderCell>Min</CTableHeaderCell>
                      <CTableHeaderCell>Max</CTableHeaderCell>
                      <CTableHeaderCell>Min</CTableHeaderCell>
                      <CTableHeaderCell>Max</CTableHeaderCell>
                      <CTableHeaderCell>Min</CTableHeaderCell>
                      <CTableHeaderCell>Max</CTableHeaderCell>
                      <CTableHeaderCell colSpan="2"></CTableHeaderCell>
                    </CTableRow>
                  </CTableHead>
                  <CTableBody>
                    {marksData.map((subject, index) => (
                      <CTableRow key={subject.subjectId}>
                        <CTableDataCell className="text-center align-middle">
                          {index + 1}
                        </CTableDataCell>
                        <CTableDataCell className="align-middle">
                          {subject.subjectName}
                        </CTableDataCell>
                        <CTableDataCell className="text-center">{subject.minTheory}</CTableDataCell>
                        <CTableDataCell className="text-center">{subject.maxTheory}</CTableDataCell>
                        <CTableDataCell className="text-center">
                          {subject.minPractical}
                        </CTableDataCell>
                        <CTableDataCell className="text-center">
                          {subject.maxPractical}
                        </CTableDataCell>
                        <CTableDataCell className="text-center">
                          {subject.minAssignment}
                        </CTableDataCell>
                        <CTableDataCell className="text-center">
                          {subject.maxAssignment}
                        </CTableDataCell>
                        <CTableDataCell className="text-center">{subject.minPass}</CTableDataCell>
                        <CTableDataCell className="text-center fw-bold">
                          {subject.maxTotal}
                        </CTableDataCell>
                      </CTableRow>
                    ))}
                  </CTableBody>
                </CTable>
              </div>
            </div>
          )}

          {modalMode !== 'view' && (
            <div className="table-responsive">
              <CTable bordered hover className="m-0">
                <CTableHead>
                  <CTableRow className="text-center">
                    <CTableHeaderCell style={{ width: '50px' }} className="align-middle">
                      #
                    </CTableHeaderCell>
                    <CTableHeaderCell style={{ width: '20%' }} className="align-middle">
                      Subject Name
                    </CTableHeaderCell>
                    <CTableHeaderCell>
                      Theory Marks
                      <div className="d-flex justify-content-between px-2">
                        <span className="small text-muted">Min</span>
                        <span className="small text-muted">Max</span>
                      </div>
                    </CTableHeaderCell>
                    <CTableHeaderCell>
                      Practical Marks
                      <div className="d-flex justify-content-between px-2">
                        <span className="small text-muted">Min</span>
                        <span className="small text-muted">Max</span>
                      </div>
                    </CTableHeaderCell>
                    <CTableHeaderCell>
                      Assignment Marks
                      <div className="d-flex justify-content-between px-2">
                        <span className="small text-muted">Min</span>
                        <span className="small text-muted">Max</span>
                      </div>
                    </CTableHeaderCell>
                    <CTableHeaderCell style={{ width: '120px' }} className="align-middle">
                      Min Passing
                    </CTableHeaderCell>
                    <CTableHeaderCell style={{ width: '120px' }} className="align-middle">
                      Max Total
                    </CTableHeaderCell>
                  </CTableRow>
                </CTableHead>
                <CTableBody>
                  {currentItems.map((subject, index) => (
                    <CTableRow key={subject.subjectId}>
                      <CTableDataCell className="text-center align-middle">
                        {indexOfFirstItem + index + 1}
                      </CTableDataCell>
                      <CTableDataCell className="align-middle">
                        {subject.subjectName}
                      </CTableDataCell>
                      <CTableDataCell>
                        <div className="d-flex gap-2">
                          <CFormInput
                            type="text"
                            value={subject.minTheory}
                            onChange={(e) => handleInputChange(index, 'minTheory', e.target.value)}
                            disabled={modalMode === 'view'}
                            placeholder="Min"
                          />
                          <CFormInput
                            type="text"
                            value={subject.maxTheory}
                            onChange={(e) => handleInputChange(index, 'maxTheory', e.target.value)}
                            disabled={modalMode === 'view'}
                            placeholder="Max"
                          />
                        </div>
                      </CTableDataCell>
                      <CTableDataCell>
                        <div className="d-flex gap-2">
                          <CFormInput
                            type="text"
                            value={subject.minPractical}
                            onChange={(e) =>
                              handleInputChange(index, 'minPractical', e.target.value)
                            }
                            disabled={modalMode === 'view'}
                            placeholder="Min"
                          />
                          <CFormInput
                            type="text"
                            value={subject.maxPractical}
                            onChange={(e) =>
                              handleInputChange(index, 'maxPractical', e.target.value)
                            }
                            disabled={modalMode === 'view'}
                            placeholder="Max"
                          />
                        </div>
                      </CTableDataCell>
                      <CTableDataCell>
                        <div className="d-flex gap-2">
                          <CFormInput
                            type="text"
                            value={subject.minAssignment}
                            onChange={(e) =>
                              handleInputChange(index, 'minAssignment', e.target.value)
                            }
                            disabled={modalMode === 'view'}
                            placeholder="Min"
                          />
                          <CFormInput
                            type="text"
                            value={subject.maxAssignment}
                            onChange={(e) =>
                              handleInputChange(index, 'maxAssignment', e.target.value)
                            }
                            disabled={modalMode === 'view'}
                            placeholder="Max"
                          />
                        </div>
                      </CTableDataCell>
                      <CTableDataCell>
                        <CFormInput
                          type="text"
                          value={subject.minPass}
                          onChange={(e) => handleInputChange(index, 'minPass', e.target.value)}
                          disabled={modalMode === 'view'}
                          placeholder="Min Pass"
                        />
                      </CTableDataCell>
                      <CTableDataCell className="align-middle">
                        <CFormInput
                          type="text"
                          value={subject.maxTotal}
                          disabled={true}
                          className=" text-center fw-bold"
                        />
                      </CTableDataCell>
                    </CTableRow>
                  ))}
                </CTableBody>
              </CTable>
            </div>
          )}

          {/* Pagination - Only show for edit/create mode */}
          {modalMode !== 'view' && (
            <div className="d-flex justify-content-center mt-3">
              <CPagination aria-label="Page navigation">
                <CPaginationItem
                  aria-label="Previous"
                  disabled={currentPage === 1}
                  onClick={() => paginate(currentPage - 1)}
                >
                  <span aria-hidden="true">&laquo;</span>
                </CPaginationItem>

                {[...Array(totalPages)].map((_, index) => {
                  const pageNum = index + 1
                  // Show page numbers logic
                  if (
                    pageNum === 1 ||
                    pageNum === totalPages ||
                    (pageNum >= currentPage - 1 && pageNum <= currentPage + 1)
                  ) {
                    return (
                      <CPaginationItem
                        key={pageNum}
                        active={currentPage === pageNum}
                        onClick={() => paginate(pageNum)}
                      >
                        {pageNum}
                      </CPaginationItem>
                    )
                  }
                  if (pageNum === currentPage - 2 || pageNum === currentPage + 2) {
                    return (
                      <CPaginationItem key={`ellipsis-${pageNum}`} disabled>
                        ...
                      </CPaginationItem>
                    )
                  }
                  return null
                })}

                <CPaginationItem
                  aria-label="Next"
                  onClick={() => paginate(currentPage + 1)}
                  disabled={currentPage === totalPages}
                >
                  <span aria-hidden="true">&raquo;</span>
                </CPaginationItem>
              </CPagination>
            </div>
          )}
        </CModalBody>
        <CModalFooter>
          <CButton color="secondary" onClick={() => setModalVisible(false)} disabled={isSubmitting}>
            Close
          </CButton>
          {modalMode !== 'view' && (
            <CButton color="primary" onClick={handleSave} disabled={isSubmitting}>
              {isSubmitting ? (
                <>
                  <CSpinner size="sm" className="me-2" />
                  {modalMode === 'create' ? 'Creating...' : 'Updating...'}
                </>
              ) : modalMode === 'create' ? (
                'Create Marks'
              ) : (
                'Update Marks'
              )}
            </CButton>
          )}
        </CModalFooter>
      </CModal>

      <CModal
        visible={deleteModal.show}
        onClose={() => setDeleteModal({ show: false, examId: null })}
        alignment="center"
      >
        <CModalHeader closeButton>Confirm Delete</CModalHeader>
        <CModalBody>
          Are you sure you want to delete the marks criteria for this exam? This action cannot be
          undone.
        </CModalBody>
        <CModalFooter>
          <CButton color="secondary" onClick={() => setDeleteModal({ show: false, examId: null })}>
            Cancel
          </CButton>
          <CButton color="danger" onClick={() => handleDelete(deleteModal.examId)}>
            Delete
          </CButton>
        </CModalFooter>
      </CModal>
    </div>
  )
}

export default ExamMinMax
