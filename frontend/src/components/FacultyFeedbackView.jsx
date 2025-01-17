import React, { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  CCard,
  CCardBody,
  CTable,
  CSpinner,
  CForm,
  CFormSelect,
  CButton,
  CCol,
  CAlert,
} from '@coreui/react'
import axios from 'axios'
import { toast } from 'react-toastify'
import ExportButtons from './ExportButtons'

const FacultyFeedbackView = () => {
  const navigate = useNavigate()
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [filterData, setFilterData] = useState({
    facultyName: '',
    branch: '',
    subject: '',
    division: '',
    year: '',
    batch: '',
  })
  const [feedbackData, setFeedbackData] = useState(null)
  const [showResults, setShowResults] = useState(false)
  const [totals, setTotals] = useState({
    rating1: 0,
    rating2: 0,
    rating3: 0,
    rating4: 0,
    rating5: 0,
  })
  const [institution, setInstitution] = useState(null)

  const [options, setOptions] = useState({
    facultyList: [],
    branches: [],
    subjects: [],
    divisions: [],
    years: [],
    batches: [],
  })

  const getAuthHeaders = () => {
    try {
      const token = localStorage.getItem('token')
      if (!token) {
        throw new Error('Authentication token not found')
      }
      return {
        headers: {
          'x-auth-token': token,
          'Content-Type': 'application/json',
        },
      }
    } catch (error) {
      toast.error('Please login to continue')
      navigate('/login')
      throw error // Re-throw to be caught by the calling function
    }
  }

  useEffect(() => {
    const fetchFilterData = async () => {
      try {
        setLoading(true)
        setError(null)
        const headers = getAuthHeaders()

        const [facultyRes, branchRes, subjectRes, divisionRes, yearRes, batchRes] =
          await Promise.all([
            axios.get('http://localhost:5000/api/registers/teachers', headers),
            axios.get('http://localhost:5000/api/branches', headers),
            axios.get('http://localhost:5000/api/subjects', headers),
            axios.get('http://localhost:5000/api/divisions', headers),
            axios.get('http://localhost:5000/api/years', headers),
            axios.get('http://localhost:5000/api/batches', headers),
          ])

        // Validate responses
        const responses = [facultyRes, branchRes, subjectRes, divisionRes, yearRes, batchRes]
        responses.forEach(res => {
          if (!res.data) {
            throw new Error('Invalid response received from server')
          }
        })

        setOptions({
          facultyList: facultyRes.data,
          branches: branchRes.data,
          subjects: subjectRes.data,
          divisions: divisionRes.data,
          years: yearRes.data,
          batches: batchRes.data,
        })
      } catch (error) {
        console.error('Error fetching filter data:', error)
        if (error.response?.status === 401 || error.message.includes('token')) {
          toast.error('Please login to continue')
          navigate('/login')
        } else {
          const errorMessage = error.response?.data?.message || error.message
          setError(`Failed to load filter options: ${errorMessage}`)
          toast.error('Error loading filter options')
        }
      } finally {
        setLoading(false)
      }
    }

    fetchFilterData()
  }, [navigate])

  useEffect(() => {
    const fetchInstitution = async () => {
      try {
        const headers = getAuthHeaders()
        const response = await axios.get('http://localhost:5000/api/institution', headers)
        if (!response.data) {
          throw new Error('Invalid institution data received')
        }
        setInstitution(response.data)
      } catch (error) {
        console.error('Error fetching institution:', error)
        if (error.response?.status === 401 || error.message.includes('token')) {
          toast.error('Please login to continue')
          navigate('/login')
        }
      }
    }

    fetchInstitution()
  }, [navigate])

  useEffect(() => {
    if (feedbackData && feedbackData.ratings) {
      const newTotals = feedbackData.ratings.reduce(
        (acc, row) => ({
          rating1: acc.rating1 + (row.rating1 || 0),
          rating2: acc.rating2 + (row.rating2 || 0),
          rating3: acc.rating3 + (row.rating3 || 0),
          rating4: acc.rating4 + (row.rating4 || 0),
          rating5: acc.rating5 + (row.rating5 || 0),
        }),
        {
          rating1: 0,
          rating2: 0,
          rating3: 0,
          rating4: 0,
          rating5: 0,
        },
      )
      setTotals(newTotals)
    }
  }, [feedbackData])

  const handleFilterChange = (e) => {
    setFilterData((prev) => ({
      ...prev,
      [e.target.name]: e.target.value,
    }))
  }

  const handleViewResults = async () => {
    if (
      !filterData.facultyName &&
      !filterData.branch &&
      !filterData.subject &&
      !filterData.division
    ) {
      toast.error('Please select at least one filter')
      return
    }

    try {
      setLoading(true)
      const headers = getAuthHeaders()
      const params = new URLSearchParams(filterData)
      const response = await axios.get(
        `http://localhost:5000/api/feedbacks/statistics?${params}`,
        headers
      )

      if (!response.data) {
        throw new Error('No data received from server')
      }

      const names = {
        faculty: options.facultyList.find((f) => f._id === filterData.facultyName)?.name,
        branch: options.branches.find((b) => b._id === filterData.branch)?.name,
        subject: options.subjects.find((s) => s._id === filterData.subject)?.name,
        division: options.divisions.find((d) => d._id === filterData.division)?.name,
        year: options.years.find((y) => y._id === filterData.year)?.name,
        batch: options.batches.find((b) => b._id === filterData.batch)?.name,
      }

      const detailsParts = []
      if (names.branch) detailsParts.push(names.branch)
      if (names.subject) detailsParts.push(names.subject)
      if (names.division) detailsParts.push(`Division ${names.division}`)
      if (names.year) detailsParts.push(` ${names.year}`)
      if (names.batch) detailsParts.push(`Batch ${names.batch}`)

      setFeedbackData({
        ...response.data,
        facultyName: names.faculty || 'All Faculty',
        details: detailsParts.join(' • ') || 'All Sections',
      })
      setShowResults(true)
    } catch (error) {
      console.error('Error fetching feedback:', error)
      if (error.response?.status === 401 || error.message.includes('token')) {
        toast.error('Please login to continue')
        navigate('/login')
      } else {
        const errorMessage = error.response?.data?.message || error.message
        toast.error(`Failed to fetch feedback data: ${errorMessage}`)
      }
    } finally {
      setLoading(false)
    }
  }

  const calculateRowTotal = (row) => {
    return (
      (row.rating1 || 0) +
      (row.rating2 || 0) +
      (row.rating3 || 0) +
      (row.rating4 || 0) +
      (row.rating5 || 0)
    )
  }

  const prepareExcelData = () => {
    return [
      [`Faculty Name: ${feedbackData.facultyName}`],
      [`Details: ${feedbackData.details}`],
      ['Question', '1', '2', '3', '4', '5', 'Total'],
      ...feedbackData.ratings.map((row) => {
        const rowTotal = calculateRowTotal(row)
        return [
          row.question,
          row.rating1 || 0,
          row.rating2 || 0,
          row.rating3 || 0,
          row.rating4 || 0,
          row.rating5 || 0,
          rowTotal,
        ]
      }),
      [
        'GRAND TOTAL',
        totals.rating1,
        totals.rating2,
        totals.rating3,
        totals.rating4,
        totals.rating5,
        Object.values(totals).reduce((a, b) => a + b, 0),
      ],
    ]
  }

  const ErrorAlert = () =>
    error && (
      <CAlert color="danger" dismissible onClose={() => setError(null)}>
        {error}
      </CAlert>
    )

  const renderFilterForm = () => (
    <CForm className="row g-3">
      <CCol md={4}>
        <CFormSelect
          name="facultyName"
          label="Faculty Name"
          value={filterData.facultyName}
          onChange={handleFilterChange}
        >
          <option value="">Select Faculty</option>
          {options.facultyList.map((faculty) => (
            <option key={faculty._id} value={faculty._id}>
              {faculty.name}
            </option>
          ))}
        </CFormSelect>
      </CCol>
      <CCol md={4}>
        <CFormSelect
          name="branch"
          label="Branch"
          value={filterData.branch}
          onChange={handleFilterChange}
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
          name="subject"
          label="Subject"
          value={filterData.subject}
          onChange={handleFilterChange}
        >
          <option value="">Select Subject</option>
          {options.subjects.map((subject) => (
            <option key={subject._id} value={subject._id}>
              {subject.name}
            </option>
          ))}
        </CFormSelect>
      </CCol>
      <CCol md={4}>
        <CFormSelect
          name="division"
          label="Division"
          value={filterData.division}
          onChange={handleFilterChange}
        >
          <option value="">Select Division</option>
          {options.divisions.map((division) => (
            <option key={division._id} value={division._id}>
              {division.name}
            </option>
          ))}
        </CFormSelect>
      </CCol>
      <CCol md={4}>
        <CFormSelect name="year" label="Year" value={filterData.year} onChange={handleFilterChange}>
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
          name="batch"
          label="Batch"
          value={filterData.batch}
          onChange={handleFilterChange}
        >
          <option value="">Select Batch</option>
          {options.batches.map((batch) => (
            <option key={batch._id} value={batch._id}>
              {batch.name}
            </option>
          ))}
        </CFormSelect>
      </CCol>
      <CCol xs={12}>
        <CButton
          color="primary"
          onClick={handleViewResults}
          disabled={
            !filterData.facultyName &&
            !filterData.branch &&
            !filterData.subject &&
            !filterData.division
          }
        >
          View Results
        </CButton>
      </CCol>
    </CForm>
  )

  const renderResultsTable = () => (
    <div className="table-responsive">
      <CTable hover bordered className="border-2">
        <thead>
          <tr className="bg-primary text-white" style={{ borderBottom: '2px solid #000' }}>
            <th style={{ width: '40%', border: '1px solid #dee2e6' }}>Question</th>
            <th className="text-center" style={{ border: '1px solid #dee2e6' }}>
              1
            </th>
            <th className="text-center" style={{ border: '1px solid #dee2e6' }}>
              2
            </th>
            <th className="text-center" style={{ border: '1px solid #dee2e6' }}>
              3
            </th>
            <th className="text-center" style={{ border: '1px solid #dee2e6' }}>
              4
            </th>
            <th className="text-center" style={{ border: '1px solid #dee2e6' }}>
              5
            </th>
            <th className="text-center bg-light text-dark" style={{ border: '1px solid #dee2e6' }}>
              Total
            </th>
          </tr>
        </thead>
        <tbody>
          {feedbackData.ratings.map((row, index) => {
            const rowTotal = calculateRowTotal(row)
            return (
              <tr key={index}>
                <td style={{ border: '1px solid #dee2e6' }}>{row.question}</td>
                <td className="text-center" style={{ border: '1px solid #dee2e6' }}>
                  {row.rating1 || 0}
                </td>
                <td className="text-center" style={{ border: '1px solid #dee2e6' }}>
                  {row.rating2 || 0}
                </td>
                <td className="text-center" style={{ border: '1px solid #dee2e6' }}>
                  {row.rating3 || 0}
                </td>
                <td className="text-center" style={{ border: '1px solid #dee2e6' }}>
                  {row.rating4 || 0}
                </td>
                <td className="text-center" style={{ border: '1px solid #dee2e6' }}>
                  {row.rating5 || 0}
                </td>
                <td
                  className="text-center fw-bold bg-light"
                  style={{ border: '1px solid #dee2e6' }}
                >
                  {rowTotal}
                </td>
              </tr>
            )
          })}
          <tr className="fw-bold table-secondary" style={{ borderTop: '2px solid #000' }}>
            <td style={{ border: '1px solid #dee2e6' }}>GRAND TOTAL</td>
            <td className="text-center" style={{ border: '1px solid #dee2e6' }}>
              {totals.rating1}
            </td>
            <td className="text-center" style={{ border: '1px solid #dee2e6' }}>
              {totals.rating2}
            </td>
            <td className="text-center" style={{ border: '1px solid #dee2e6' }}>
              {totals.rating3}
            </td>
            <td className="text-center" style={{ border: '1px solid #dee2e6' }}>
              {totals.rating4}
            </td>
            <td className="text-center" style={{ border: '1px solid #dee2e6' }}>
              {totals.rating5}
            </td>
            <td
              className="text-center bg-primary text-white"
              style={{ border: '1px solid #dee2e6' }}
            >
              {Object.values(totals).reduce((a, b) => a + b, 0)}
            </td>
          </tr>
        </tbody>
      </CTable>
    </div>
  )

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
      <h4 className="mb-4">Faculty Feedback Analysis</h4>
      <ErrorAlert />

      <CCard className="mb-4">
        <CCardBody>{renderFilterForm()}</CCardBody>
      </CCard>

      {loading ? (
        <div className="text-center p-4">
          <CSpinner />
        </div>
      ) : showResults && feedbackData ? (
        <CCard>
          <CCardBody>
            <div className="d-flex justify-content-between align-items-center mb-3">
              <ExportButtons
                elementId="report-container"
                filename="faculty-feedback-report"
                reportTitle="FACULTY FEEDBACK REPORT"
                excelData={prepareExcelData()}
                institution={institution}
              />
            </div>

            <div id="report-container">
              <div className="mb-4 bg-light p-3 rounded">
                <div className="text-center">
                  <h5 className="mb-1 fw-bold text-primary">{institution.college_name}</h5>
                  <p className="small text-muted mb-3">{institution.college_address}</p>
                  <h3 className="mb-1 fw-bold small text-bold">FACULTY FEEDBACK REPORT</h3>
                </div>
                <p className="mb-1 fw-bold">
                  <strong>Faculty Name:</strong> {feedbackData.facultyName}
                </p>
                <p className="mb-1 fw-bold">
                  <strong>Details:</strong> {feedbackData.details}
                </p>
              </div>

              {renderResultsTable()}
            </div>
          </CCardBody>
        </CCard>
      ) : null}
    </div>
  )
}

export default FacultyFeedbackView
