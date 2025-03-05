import React, { useState, useEffect } from 'react'
import {
  CCard,
  CCardBody,
  CCardHeader,
  CFormSelect,
  CButton,
  CSpinner,
  CForm,
  CRow,
  CCol,
  CAlert,
} from '@coreui/react'
import axios from '../utils'
import { toast } from 'react-toastify'
import ExportButtons from './ExportButtons'

const HallTicket = () => {
  const [loading, setLoading] = useState(true)
  const [searchParams, setSearchParams] = useState({
    branch_id: '',
    year_id: '',
    examCategory: '',
  })
  const [options, setOptions] = useState({
    branches: [],
    years: [],
    examCategories: [],
  })
  const [showHallTicket, setShowHallTicket] = useState(false)
  const [institution, setInstitution] = useState(null)
  const [studentData, setStudentData] = useState([])
  const [examTimetable, setExamTimetable] = useState([])
  const [error, setError] = useState(null)

  useEffect(() => {
    fetchInitialData()
  }, [])

  const fetchInitialData = async () => {
    try {
      console.log('Fetching initial data...')
      const [branchRes, yearRes, examRes, institutionRes] = await Promise.all([
        axios.get('/api/branches'),
        axios.get('/api/years'),
        axios.get('/api/examcategory'),
        axios.get('/api/institution'),
      ])

      console.log('Branch data:', branchRes.data)
      console.log('Year data:', yearRes.data)
      console.log('Exam category data:', examRes.data)
      console.log('Institution data:', institutionRes.data)

      setOptions({
        branches: branchRes.data,
        years: yearRes.data,
        examCategories: examRes.data,
      })
      setInstitution(institutionRes.data)
      setLoading(false)
    } catch (error) {
      console.error('Error in fetchInitialData:', error)
      setError('Error fetching initial data: ' + error.message)
      setLoading(false)
    }
  }

  const handleInputChange = async (e) => {
    const { name, value } = e.target
    console.log('Input changed:', { name, value })

    setSearchParams((prev) => ({
      ...prev,
      [name]: value,
    }))
  }

  const handleSearch = async (e) => {
    e.preventDefault()
    setLoading(true)
    setError(null)

    try {
      console.log('Searching with params:', searchParams)
      const response = await axios.get('/api/exam-timetable/hall-ticket/data', {
        params: searchParams,
      })

      console.log('Hall ticket data:', response.data)

      const filteredStudents = response.data.students
        .filter((student) => student.rollNumber)
        .sort((a, b) => a.rollNumber.localeCompare(b.rollNumber))

      setExamTimetable(response.data.timetable)
      setStudentData(filteredStudents)
      setShowHallTicket(true)
    } catch (error) {
      console.error('Error in handleSearch:', error)
      setError('Error fetching hall ticket data: ' + error.message)
      toast.error('Error fetching hall ticket data')
    } finally {
      setLoading(false)
    }
  }

  const renderSearchForm = () => (
    <CForm onSubmit={handleSearch}>
      <CRow className="g-3">
        <CCol md={4}>
          <CFormSelect
            name="branch_id"
            value={searchParams.branch_id}
            onChange={handleInputChange}
            label="Branch *"
            required
          >
            <option value="">Select Branch</option>
            {options.branches.map((branch) => (
              <option key={branch._id} value={branch._id}>
                {branch.name}
              </option>
            ))}
          </CFormSelect>
        </CCol>

        <CCol md={4}>
          <CFormSelect
            name="year_id"
            value={searchParams.year_id}
            onChange={handleInputChange}
            label="Year *"
            required
          >
            <option value="">Select Year</option>
            {options.years.map((year) => (
              <option key={year._id} value={year._id}>
                {year.name}
              </option>
            ))}
          </CFormSelect>
        </CCol>

        <CCol md={4}>
          <CFormSelect
            name="examCategory"
            value={searchParams.examCategory}
            onChange={handleInputChange}
            label="Exam *"
            required
          >
            <option value="">Select Exam</option>
            {options.examCategories.map((exam) => (
              <option key={exam._id} value={exam._id}>
                {exam.category} - {exam.code}
              </option>
            ))}
          </CFormSelect>
        </CCol>

        <CCol xs={12} className="text-end">
          <CButton type="submit" color="primary" disabled={loading}>
            {loading ? (
              <>
                <CSpinner size="sm" className="me-2" />
                Searching...
              </>
            ) : (
              'Generate Hall Tickets'
            )}
          </CButton>
        </CCol>
      </CRow>
    </CForm>
  )

  const formatDate = (date) => {
    const d = new Date(date)
    const day = d.getDate().toString().padStart(2, '0')
    const month = (d.getMonth() + 1).toString().padStart(2, '0')
    const year = d.getFullYear()
    return `${day}-${month}-${year}`
  }

  const formatTime = (timeFrom, timeTo) => {
    const formatHourTo12 = (hours, minutes) => {
      const hour = hours % 12 || 12
      const period = hours >= 12 ? 'PM' : 'AM'
      return `${hour.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')} ${period}`
    }

    const from = formatHourTo12(timeFrom.hours, timeFrom.minutes)
    const to = formatHourTo12(timeTo.hours, timeTo.minutes)
    return `${from} - ${to}`
  }

  const renderHallTicket = () => {
    if (!showHallTicket || !studentData.length) return null

    const selectedExam = options.examCategories.find((e) => e._id === searchParams.examCategory)
    const selectedBranch = options.branches.find((b) => b._id === searchParams.branch_id)
    const selectedYear = options.years.find((y) => y._id === searchParams.year_id)

    return (
      <div>
        <div className="text-end mb-3">
          <ExportButtons
            elementId="hallTicketContainer"
            filename={`hall_tickets_${selectedExam?.code}_${selectedBranch?.name}_${selectedYear?.name}`}
            reportTitle="HALL TICKETS"
            institution={institution}
            isHallTicket={true}
          />
        </div>

        <div id="hallTicketContainer">
          {studentData.map((student) => (
            <div key={student._id} className="hall-ticket">
              <div className="border hall-ticket-content">
                <div className="text-center mb-2">
                  <div className="d-flex align-items-center justify-content-between mb-1">
                    <img
                      src={institution?.logo_path}
                      alt="College Logo"
                      className="institution-logo"
                    />

                    <div className="flex-grow-1 text-center mx-2">
                      <p className="mb-0 fw-bold small">{institution?.society_name}</p>
                      <h6 className="mb-0 fw-bold">{institution?.college_name}</h6>
                      <p className="text-muted small mb-0 fw-bold">
                        {institution?.college_address}
                      </p>
                    </div>
                    <div className="text-end">
                      <strong>
                        College Code
                        <br />
                        {institution?.college_code}
                      </strong>
                    </div>
                  </div>
                </div>
                <div className="text-center mb-2">
                  <h6 className="border-top border-bottom py-1 fw-bold">ADMISSION TICKET</h6>
                  <p className="small mb-0">
                    <strong>
                      {selectedExam?.category} - {selectedExam?.code}
                    </strong>
                  </p>
                </div>

                <div className="row g-1 mb-2">
                  <div className="col-md-6">
                    <p className="small mb-0">
                      <strong>Branch: {selectedBranch?.name}</strong>
                    </p>
                    <p className="small mb-0">
                      <strong>Candidate&apos;s Name: {student.fullName}</strong>
                    </p>
                  </div>
                  <div className="col-md-6">
                    <p className="small mb-0">
                      <strong>Class/Year: {selectedYear?.name}</strong>
                    </p>
                    <p className="small mb-0">
                      <strong>Roll Number: {student.rollNumber}</strong>
                    </p>
                  </div>
                </div>

                <div>
                  <table className="table table-bordered table-sm">
                    <thead>
                      <tr className="text-center">
                        <th style={{ width: '20%' }}>Subject</th>
                        <th style={{ width: '6%' }}>Date</th>
                        <th style={{ width: '2%' }}>Day</th>
                        <th style={{ width: '8%' }}>Time</th>
                        <th style={{ width: '15%' }}>Invigilator&apos;s Sign</th>
                      </tr>
                    </thead>
                    <tbody>
                      {examTimetable.map((exam) => (
                        <tr key={exam._id}>
                          <td className="small">
                            {exam.subject?.name} ({exam.subject?.subject_code})
                          </td>
                          <td className="text-left small">{formatDate(exam.date)}</td>
                          <td className="text-left small">
                            {new Date(exam.date).toLocaleString('en-us', { weekday: 'long' })}
                          </td>
                          <td className="text-left small">
                            {formatTime(exam.timeFrom, exam.timeTo)}
                          </td>
                          <td></td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <div className="row mt-3">
                  <div className="col-4">
                    <div className="text-center pt-4 small fw-bold mt-5">
                      Candidate&apos;s Signature
                    </div>
                  </div>
                  <div className="col-4"></div>
                  <div className="col-4">
                    <div className="text-center pt-4 small fw-bold mt-5">
                      Principal&lsquo;s Signature
                    </div>
                  </div>
                </div>

                <div className="mt-1">
                  <p className="small mb-0 fw-bold">
                    Note: Any correction in the name, subject, etc., should be intimated and
                    corrected immediately in the college office before the exam.
                  </p>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    )
  }

  if (error) {
    return <CAlert color="danger">{error}</CAlert>
  }

  return (
    <div className="p-4">
      <style>
        {`
          /* Hall ticket specific styling */
          .hall-ticket {
            break-inside: avoid;
            page-break-inside: avoid;
            margin-bottom: 16mm; /* Add consistent margin between tickets on screen */
            padding: 0;
            box-sizing: border-box;
          }

          /* Last hall-ticket should not have a bottom margin */
          .hall-ticket:last-child {
            margin-bottom: 0;
          }

          .hall-ticket-content {
            border: 1px solid #000 !important;
            padding: 1.5rem !important;
            box-sizing: border-box;
          }

          .hall-ticket .border {
            border: 1px solid #000 !important;
          }

          .hall-ticket .table {
            margin-bottom: 0.5rem;
            width: 100%;
            border-collapse: collapse !important;
          }

          .hall-ticket .table th,
          .hall-ticket .table td {
            padding: 0.5rem;
            font-size: 0.85rem;
            border: 1px solid #000 !important;
            vertical-align: middle;
          }

          .hall-ticket h6 {
            margin-bottom: 0.5rem;
            font-size: 1rem;
          }

          /* Style for institution logo */
          .hall-ticket .institution-logo {
            height: 90px;
            object-fit: contain;
          }

          /* Consistent text styling */
          .hall-ticket .fw-bold {
            font-weight: 700 !important;
          }

          .hall-ticket .small {
            font-size: 0.875rem;
          }

          #hallTicketContainer {
            display: flex;
            flex-direction: column;
          }

          .hall-ticket .border-top {
            border-top: 1px solid #000 !important;
          }

          .hall-ticket .border-bottom {
            border-bottom: 1px solid #000 !important;
          }

          @media print {
            body {
              -webkit-print-color-adjust: exact;
              print-color-adjust: exact;
              background-color: #fff;
            }

            .hall-ticket {
              page-break-inside: avoid !important;
              break-inside: avoid !important;
              margin-bottom: 0 !important;
              margin-top: 0 !important;
              padding: 0 !important;
              height: 48% !important; /* Each ticket takes up roughly half a page */
              box-sizing: border-box;
            }

            /* Ensure exactly two hall tickets per page by forcing page breaks */
            .hall-ticket:nth-child(2n) {
              page-break-after: always !important;
            }

            #hallTicketContainer {
              display: flex;
              flex-direction: column;
              gap: 5mm; /* Small gap between tickets when printing */
            }

            .hall-ticket-content {
              padding: 1.5rem !important;
              border: 1px solid #000 !important;
              box-sizing: border-box;
            }

            .hall-ticket .border-top {
              border-top: 1px solid #000 !important;
            }

            .hall-ticket .border-bottom {
              border-bottom: 1px solid #000 !important;
            }

            table {
              border-collapse: collapse !important;
            }

            .table th, .table td {
              border: 1px solid #000 !important;
              padding: 0.5rem !important;
              font-size: 0.85rem !important;
            }

            @page {
              margin: 5mm;
              size: A4 portrait;
            }
          }
        `}
      </style>
      <CCard>
        <CCardHeader>
          <strong>Generate Hall Ticket</strong>
        </CCardHeader>
        <CCardBody>
          {renderSearchForm()}
          {renderHallTicket()}
        </CCardBody>
      </CCard>
    </div>
  )
}

export default HallTicket
