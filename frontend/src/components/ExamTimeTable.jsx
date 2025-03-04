import React, { useState, useEffect } from 'react'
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
  CFormCheck,
  CPagination,
  CPaginationItem,
} from '@coreui/react'
import { toast } from 'react-toastify'
import axios from '../utils'
import ExportButtons from './ExportButtons'
import DatePicker from 'react-datepicker'
import 'react-datepicker/dist/react-datepicker.css'

const ExamTimeTable = () => {
  const [loading, setLoading] = useState(true)
  const [exams, setExams] = useState([])
  const [error, setError] = useState(null)
  const [activeExam, setActiveExam] = useState(null)
  const [modalVisible, setModalVisible] = useState(false)
  const [modalMode, setModalMode] = useState('create')
  const [subjects, setSubjects] = useState([])
  const [timetableData, setTimetableData] = useState([])
  const [originalTimetableData, setOriginalTimetableData] = useState([])
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [deleteModal, setDeleteModal] = useState({ show: false, examId: null })
  const [loadTimetableModal, setLoadTimetableModal] = useState({
    show: false,
    selectedExam: null,
    showConfirmation: false,
  })
  const [currentPage, setCurrentPage] = useState(1)
  const [itemsPerPage] = useState(5)
  const [institution, setInstitution] = useState(null)

  useEffect(() => {
    fetchData()
  }, [])

  const fetchData = async () => {
    try {
      setLoading(true)
      const [examResponse, subjectsResponse, timetableResponse, institutionResponse] =
        await Promise.all([
          axios.get('/api/examcategory'),
          axios.get('/api/subjects?is_deleted=false'),
          axios.get('/api/exam-timetable'),
          axios.get('/api/institution'),
        ])

      const processedExams = examResponse.data
        .filter((exam) => !exam.is_deleted)
        .map((exam) => ({
          ...exam,
          hasTimeTable: timetableResponse.data.some(
            (entry) => entry.examCategory._id === exam._id && !entry.is_deleted,
          ),
        }))

      setExams(processedExams)
      setSubjects(subjectsResponse.data)
      setInstitution(institutionResponse.data)
      setLoading(false)
    } catch (error) {
      console.error('Error fetching data:', error)
      setError('Error loading data')
      setLoading(false)
    }
  }

  const handleCreate = (exam) => {
    setActiveExam(exam)
    setTimetableData(
      subjects.map((subject) => ({
        subjectId: subject._id,
        subjectName: subject.name,
        type: 'Theory',
        date: null,
        timeFrom: { hours: '', minutes: '' },
        timeTo: { hours: '', minutes: '' },
      })),
    )
    setOriginalTimetableData([])
    setModalMode('create')
    setModalVisible(true)
  }

  const handleView = async (exam) => {
    try {
      const response = await axios.get(`/api/exam-timetable/examcategory/${exam._id}`)
      const userRole = localStorage.getItem('userRole')

      let formattedData
      if (userRole === 'admin' || userRole === 'faculty') {
        formattedData = subjects.map((subject) => {
          const timeEntry = response.data.find((entry) => entry.subject._id === subject._id) || {}
          return {
            subjectId: subject._id,
            subjectName: subject.name,
            type: timeEntry.type || 'Theory',
            date: timeEntry.date ? new Date(timeEntry.date) : null,
            timeFrom: timeEntry.timeFrom || { hours: '', minutes: '' },
            timeTo: timeEntry.timeTo || { hours: '', minutes: '' },
          }
        })
      } else {
        formattedData = response.data.map((entry) => ({
          subjectId: entry.subject._id,
          subjectName: entry.subject.name,
          type: entry.type,
          date: entry.date ? new Date(entry.date) : null,
          timeFrom: entry.timeFrom || { hours: '', minutes: '' },
          timeTo: entry.timeTo || { hours: '', minutes: '' },
        }))
      }

      setActiveExam(exam)
      setTimetableData(formattedData)
      setOriginalTimetableData(formattedData)
      setModalMode('view')
      setModalVisible(true)
    } catch (error) {
      toast.error('Error loading exam timetable')
    }
  }

  const handleEdit = async (exam) => {
    await handleView(exam)
    setModalMode('edit')
  }

  const handleDelete = async (examId) => {
    try {
      const response = await axios.delete(`/api/exam-timetable/examcategory/${examId}`)
      toast.success(response.data.message || 'Timetable deleted successfully')
      await fetchData()
      setDeleteModal({ show: false, examId: null })
    } catch (error) {
      toast.error(error.response?.data?.message || 'Error deleting timetable')
    }
  }

  const handleLoadTimeTable = async (selectedExam) => {
    try {
      const response = await axios.get(`/api/exam-timetable/examcategory/${selectedExam._id}`)
      const formattedData = subjects.map((subject) => {
        const timeEntry = response.data.find((entry) => entry.subject._id === subject._id) || {}
        return {
          subjectId: subject._id,
          subjectName: subject.name,
          type: timeEntry.type || 'Theory',
          date: timeEntry.date ? new Date(timeEntry.date) : null,
          timeFrom: timeEntry.timeFrom || { hours: '', minutes: '' },
          timeTo: timeEntry.timeTo || { hours: '', minutes: '' },
        }
      })
      setTimetableData(formattedData)
      setLoadTimetableModal({ show: false, selectedExam: null, showConfirmation: false })
      toast.success('Timetable loaded successfully')
    } catch (error) {
      toast.error('Error loading exam timetable')
    }
  }

  const validateTimetable = (data) => {
    for (const subject of data) {
      if (!subject.date) {
        toast.error(`${subject.subjectName}: Date is required`)
        return false
      }

      const timeFrom = subject.timeFrom
      const timeTo = subject.timeTo
      if (!timeFrom.hours || !timeFrom.minutes || !timeTo.hours || !timeTo.minutes) {
        toast.error(`${subject.subjectName}: Time fields are required`)
        return false
      }

      const fromTime = new Date(subject.date)
      fromTime.setHours(parseInt(timeFrom.hours), parseInt(timeFrom.minutes))
      const toTime = new Date(subject.date)
      toTime.setHours(parseInt(timeTo.hours), parseInt(timeTo.minutes))

      if (fromTime >= toTime) {
        toast.error(`${subject.subjectName}: End time must be after start time`)
        return false
      }
    }
    return true
  }

  const handleSave = async () => {
    if (!validateTimetable(timetableData)) return
    try {
      setIsSubmitting(true)
      const changedRecords = timetableData.filter((subject) => {
        const original = originalTimetableData.find((orig) => orig.subjectId === subject.subjectId)
        if (!original) return true
        return [
          'type',
          'date',
          'timeFrom.hours',
          'timeFrom.minutes',
          'timeTo.hours',
          'timeTo.minutes',
        ].some((field) => {
          const [first, second] = field.split('.')
          if (second) {
            return subject[first][second] !== original[first][second]
          }
          return JSON.stringify(subject[field]) !== JSON.stringify(original[field])
        })
      })

      const payload = {
        records: changedRecords.map((subject) => ({
          examCategory: activeExam._id,
          subject: subject.subjectId,
          type: subject.type,
          date: subject.date,
          timeFrom: subject.timeFrom,
          timeTo: subject.timeTo,
        })),
      }

      if (modalMode === 'create') {
        await axios.post('/api/exam-timetable', payload)
        toast.success('Timetable created successfully')
      } else {
        await axios.put(`/api/exam-timetable/examcategory/${activeExam._id}`, payload)
        toast.success('Timetable updated successfully')
      }

      await fetchData()
      setModalVisible(false)
    } catch (error) {
      toast.error(
        error.response?.data?.message ||
          `Error ${modalMode === 'create' ? 'creating' : 'updating'} timetable`,
      )
    } finally {
      setIsSubmitting(false)
    }
  }

  const renderMainTable = () => {
    const userRole = localStorage.getItem('userRole')
    return (
      <div>
        <div className="d-flex justify-content-between align-items-center mb-3">
          <div>
            <strong>Exam Categories & Timetable</strong>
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
                  {userRole === 'admin' ? (
                    !exam.hasTimeTable ? (
                      <CButton color="primary" size="sm" onClick={() => handleCreate(exam)}>
                        Create Timetable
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
                    )
                  ) : exam.hasTimeTable ? (
                    <CButton color="info" size="sm" onClick={() => handleView(exam)}>
                      View
                    </CButton>
                  ) : null}
                </CTableDataCell>
              </CTableRow>
            ))}
          </CTableBody>
        </CTable>
      </div>
    )
  }

  const indexOfLastItem = currentPage * itemsPerPage
  const indexOfFirstItem = indexOfLastItem - itemsPerPage
  const currentItems = timetableData.slice(indexOfFirstItem, indexOfLastItem)
  const totalPages = Math.ceil(timetableData.length / itemsPerPage)

  const paginate = (pageNumber) => setCurrentPage(pageNumber)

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

  const formatTime = (time) => {
    if (!time.hours && !time.minutes) return ''
    return `${time.hours.toString().padStart(2, '0')}:${time.minutes.toString().padStart(2, '0')}`
  }

  const getAllItemsForExport = () => {
    return {
      headers: ['Sr No', 'Subject Name', 'Type', 'Date', 'Time From', 'Time To'],
      rows: timetableData.map((subject, index) => [
        index + 1,
        subject.subjectName,
        subject.type,
        subject.date?.toLocaleDateString() || '',
        formatTime(subject.timeFrom),
        formatTime(subject.timeTo),
      ]),
    }
  }

  const handleInputChange = (displayIndex, field, value) => {
    const actualIndex = indexOfFirstItem + displayIndex
    const updatedData = [...timetableData]
    if (field === 'timeFrom' || field === 'timeTo') {
      const [hours, minutes] = value.split(':')
      updatedData[actualIndex] = {
        ...updatedData[actualIndex],
        [field]: {
          hours: hours || '',
          minutes: minutes || '',
        },
      }
    } else {
      updatedData[actualIndex] = {
        ...updatedData[actualIndex],
        [field]: value,
      }
    }
    setTimetableData(updatedData)
  }

  return (
    <div className="p-4">
      <CCard>
        <CCardHeader>
          <strong>Exam Categories & Timetable</strong>
        </CCardHeader>
        <CCardBody>
          {error && <CAlert color="danger">{error}</CAlert>}
          {renderMainTable()}
        </CCardBody>
      </CCard>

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
              {modalMode === 'view' ? 'View' : modalMode === 'edit' ? 'Edit' : 'Create'} Exam
              Timetable
            </strong>
            {modalMode === 'view' && timetableData.length > 0 && (
              <ExportButtons
                elementId="timetableDetailTable"
                filename={`${activeExam?.category}_${activeExam?.code}_timetable`}
                reportTitle="Exam Timetable"
                institution={institution}
                excelData={[
                  ['Sr No', 'Subject Name', 'Type', 'Date', 'Time From', 'Time To'],
                  ...timetableData.map((subject, index) => [
                    index + 1,
                    subject.subjectName,
                    subject.type,
                    subject.date?.toLocaleDateString() || '',
                    formatTime(subject.timeFrom),
                    formatTime(subject.timeTo),
                  ]),
                ]}
              />
            )}
            {modalMode === 'create' && (
              <CButton
                color="info"
                size="sm"
                onClick={() => {
                  const existingExams = exams.filter(
                    (e) => e.hasTimeTable && e._id !== activeExam._id,
                  )
                  if (existingExams.length > 0) {
                    setLoadTimetableModal({ show: true, selectedExam: existingExams[0] })
                  } else {
                    toast.warning('No existing exam timetable available to load from')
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
            <div id="timetableDetailTable" className="px-3">
              <div className="mb-4">
                <div className="text-center">
                  <h5 className="mb-1 fw-bold text-primary">{institution?.college_name}</h5>
                  <p className="small text-muted mb-3">{institution?.college_address}</p>
                  <h3 className="mb-1 fw-bold small">EXAM TIMETABLE</h3>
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
                      <CTableHeaderCell style={{ width: '50px' }}>#</CTableHeaderCell>
                      <CTableHeaderCell>Subject Name</CTableHeaderCell>
                      <CTableHeaderCell style={{ width: '120px' }}>Type</CTableHeaderCell>
                      <CTableHeaderCell style={{ width: '200px' }}>Date</CTableHeaderCell>
                      <CTableHeaderCell style={{ width: '150px' }}>Time From</CTableHeaderCell>
                      <CTableHeaderCell style={{ width: '150px' }}>Time To</CTableHeaderCell>
                    </CTableRow>
                  </CTableHead>
                  <CTableBody>
                    {timetableData.map((subject, index) => (
                      <CTableRow key={subject.subjectId}>
                        <CTableDataCell className="text-center align-middle">
                          {index + 1}
                        </CTableDataCell>
                        <CTableDataCell className="align-middle">
                          {subject.subjectName}
                        </CTableDataCell>
                        <CTableDataCell className="text-center align-middle">
                          {subject.type}
                        </CTableDataCell>
                        <CTableDataCell className="text-center">
                          {subject.date?.toLocaleDateString()}
                        </CTableDataCell>
                        <CTableDataCell className="text-center">
                          {formatTime(subject.timeFrom)}
                        </CTableDataCell>
                        <CTableDataCell className="text-center">
                          {formatTime(subject.timeTo)}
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
                    <CTableHeaderCell style={{ width: '50px' }}>#</CTableHeaderCell>
                    <CTableHeaderCell>Subject Name</CTableHeaderCell>
                    <CTableHeaderCell style={{ width: '120px' }}>Type</CTableHeaderCell>
                    <CTableHeaderCell style={{ width: '200px' }}>Date</CTableHeaderCell>
                    <CTableHeaderCell style={{ width: '150px' }}>Time From</CTableHeaderCell>
                    <CTableHeaderCell style={{ width: '150px' }}>Time To</CTableHeaderCell>
                  </CTableRow>
                </CTableHead>
                <CTableBody>
                  {(modalMode === 'view' ? timetableData : currentItems).map((subject, index) => (
                    <CTableRow key={subject.subjectId}>
                      <CTableDataCell className="text-center align-middle">
                        {modalMode === 'view' ? index + 1 : indexOfFirstItem + index + 1}
                      </CTableDataCell>
                      <CTableDataCell className="align-middle">
                        {subject.subjectName}
                      </CTableDataCell>
                      <CTableDataCell className="text-center align-middle">
                        {modalMode === 'view' ? (
                          subject.type
                        ) : (
                          <div className="d-flex gap-2 justify-content-center">
                            <CFormCheck
                              type="radio"
                              name={`type-${subject.subjectId}`}
                              value="Theory"
                              label="Theory"
                              checked={subject.type === 'Theory'}
                              onChange={(e) => handleInputChange(index, 'type', e.target.value)}
                            />
                            <CFormCheck
                              type="radio"
                              name={`type-${subject.subjectId}`}
                              value="Practical"
                              label="Practical"
                              checked={subject.type === 'Practical'}
                              onChange={(e) => handleInputChange(index, 'type', e.target.value)}
                            />
                          </div>
                        )}
                      </CTableDataCell>
                      <CTableDataCell className="text-center">
                        {modalMode === 'view' ? (
                          subject.date?.toLocaleDateString()
                        ) : (
                          <DatePicker
                            selected={subject.date}
                            onChange={(date) => handleInputChange(index, 'date', date)}
                            dateFormat="dd/MM/yyyy"
                            className="form-control"
                          />
                        )}
                      </CTableDataCell>
                      <CTableDataCell className="text-center">
                        {modalMode === 'view' ? (
                          formatTime(subject.timeFrom)
                        ) : (
                          <CFormInput
                            type="time"
                            value={formatTime(subject.timeFrom)}
                            onChange={(e) => handleInputChange(index, 'timeFrom', e.target.value)}
                          />
                        )}
                      </CTableDataCell>
                      <CTableDataCell className="text-center">
                        {modalMode === 'view' ? (
                          formatTime(subject.timeTo)
                        ) : (
                          <CFormInput
                            type="time"
                            value={formatTime(subject.timeTo)}
                            onChange={(e) => handleInputChange(index, 'timeTo', e.target.value)}
                          />
                        )}
                      </CTableDataCell>
                    </CTableRow>
                  ))}
                </CTableBody>
              </CTable>
            </div>
          )}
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
                'Create Timetable'
              ) : (
                'Update Timetable'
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
          Are you sure you want to delete the timetable for this exam? This action cannot be undone.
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

      <CModal
        visible={loadTimetableModal.show}
        onClose={() =>
          setLoadTimetableModal({ show: false, selectedExam: null, showConfirmation: false })
        }
        alignment="center"
      >
        {!loadTimetableModal.showConfirmation ? (
          <>
            <CModalHeader closeButton>Load Existing Timetable</CModalHeader>
            <CModalBody>
              <div className="mb-3">
                <label className="form-label">Select Exam to Load From:</label>
                <select
                  className="form-select"
                  value={loadTimetableModal.selectedExam?._id || ''}
                  onChange={(e) => {
                    const selected = exams.find((exam) => exam._id === e.target.value)
                    setLoadTimetableModal((prev) => ({ ...prev, selectedExam: selected }))
                  }}
                >
                  <option value="">Select an exam...</option>
                  {exams
                    .filter((exam) => exam.hasTimeTable && exam._id !== activeExam?._id)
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
                  setLoadTimetableModal({
                    show: false,
                    selectedExam: null,
                    showConfirmation: false,
                  })
                }
              >
                Cancel
              </CButton>
              <CButton
                color="primary"
                onClick={() =>
                  setLoadTimetableModal((prev) => ({ ...prev, showConfirmation: true }))
                }
                disabled={!loadTimetableModal.selectedExam}
              >
                Next
              </CButton>
            </CModalFooter>
          </>
        ) : (
          <>
            <CModalHeader closeButton>Confirm Load Timetable</CModalHeader>
            <CModalBody>
              <div className="alert alert-warning">
                <h6 className="alert-heading mb-2">Please Confirm</h6>
                <p className="mb-0">
                  You are about to load timetable from{' '}
                  <strong>{loadTimetableModal.selectedExam?.category}</strong> (
                  {loadTimetableModal.selectedExam?.code}). This will replace any existing values in
                  the current form. Are you sure you want to proceed?
                </p>
              </div>
            </CModalBody>
            <CModalFooter>
              <CButton
                color="secondary"
                onClick={() =>
                  setLoadTimetableModal((prev) => ({ ...prev, showConfirmation: false }))
                }
              >
                Back
              </CButton>
              <CButton
                color="primary"
                onClick={() => handleLoadTimeTable(loadTimetableModal.selectedExam)}
              >
                Load Timetable
              </CButton>
            </CModalFooter>
          </>
        )}
      </CModal>
    </div>
  )
}

export default ExamTimeTable
