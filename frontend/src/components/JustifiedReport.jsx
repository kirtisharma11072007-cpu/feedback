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
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      }
    } catch (error) {
      toast.error('Please login to continue')
      navigate('/login')
      throw error
    }
  }

  useEffect(() => {
    const fetchFilterData = async () => {
      try {
        setLoading(true)
        const headers = getAuthHeaders()

        const [facultyRes, branchRes, subjectRes, divisionRes, yearRes, batchRes] =
          await Promise.all([
            axios.get('/api/faculty', headers),
            axios.get('/api/branches', headers),
            axios.get('/api/subjects', headers),
            axios.get('/api/divisions', headers),
            axios.get('/api/years', headers),
            axios.get('/api/batches', headers),
          ])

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
          setError('Failed to load filter options')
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
        const response = await axios.get('/api/institution', headers)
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
      !filterData.facultyName ||
      !filterData.branch ||
      !filterData.subject ||
      !filterData.division ||
      !filterData.year ||
      !filterData.batch
    ) {
      toast.error('All fields are mandatory')
      return
    }

    try {
      setLoading(true)
      const headers = getAuthHeaders()
      console.log('Fetching feedback with params:', filterData)

      const response = await axios.get('/api/feedbacks/justified', {
        ...headers,
        params: {
          facultyId: filterData.facultyName,
          branchId: filterData.branch,
          subjectId: filterData.subject,
          divisionId: filterData.division,
          yearId: filterData.year,
          batchId: filterData.batch,
        },
      })

      console.log('Feedback response:', response.data)

      if (!response.data || !response.data.students || !response.data.questionRatings) {
        throw new Error('Invalid feedback data format')
      }

      const names = {
        faculty: options.facultyList.find((f) => f._id === filterData.facultyName)?.fullName,
        branch: options.branches.find((b) => b._id === filterData.branch)?.name,
        subject: options.subjects.find((s) => s._id === filterData.subject)?.name,
        division: options.divisions.find((d) => d._id === filterData.division)?.name,
        year: options.years.find((y) => y._id === filterData.year)?.name,
        batch: options.batches.find((b) => b._id === filterData.batch)?.name,
      }

      const classDetails = `Branch: ${names.branch || ''}, Year: ${names.year || ''}, Division: ${names.division || ''}, Batch: ${names.batch || ''}`

      setFeedbackData({
        ...response.data,
        facultyName: names.faculty || 'Not Specified',
        classDetails: classDetails,
        subjectName: names.subject || 'Not Specified',
      })
      setShowResults(true)
    } catch (error) {
      console.error('Error fetching feedback:', error)
      if (error.response?.status === 401) {
        toast.error('Please login to continue')
        navigate('/login')
      } else {
        toast.error('Failed to fetch feedback data')
      }
    } finally {
      setLoading(false)
    }
  }

  const calculateRowStats = (ratings) => {
    const total = Object.values(ratings).reduce((sum, val) => sum + (val || 0), 0)
    const maxPossible = Object.keys(ratings).length * 5
    const percentage = (total / maxPossible) * 100
    return {
      total,
      percentage: percentage.toFixed(2),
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
    const headers = ['Question']
    feedbackData.students?.forEach((student) => {
      headers.push(`${student.name} (${student.rollNo})`)
    })
    headers.push('Total', 'Average %')

    const rows = feedbackData.questionRatings?.map((row) => {
      const totalRatings = row.ratings.reduce((sum, r) => sum + (r || 0), 0)
      const avgPercentage = ((totalRatings / (row.ratings.length * 5)) * 100).toFixed(2)

      return [
        row.question,
        ...row.ratings.map((rating) => rating || 0),
        totalRatings,
        `${avgPercentage}%`,
      ]
    })

    return [
      [`Faculty Name: ${feedbackData.facultyName}`],
      [`Class Details: ${feedbackData.classDetails}`],
      [`Subject: ${feedbackData.subjectName}`],
      [],
      headers,
      ...rows,
    ]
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
      <h4 className="mb-4">Justified Report</h4>

      <CCard className="mb-4">
        <CCardBody>
          <CForm className="row g-3">
            <CCol md={6}>
              <CFormSelect
                name="facultyName"
                label="Faculty Name *"
                value={filterData.facultyName}
                onChange={handleFilterChange}
                required
              >
                <option value="">Select Faculty</option>
                {options.facultyList.map((faculty) => (
                  <option key={faculty._id} value={faculty._id}>
                    {faculty.fullName}
                  </option>
                ))}
              </CFormSelect>
            </CCol>
            <CCol md={6}>
              <CFormSelect
                name="branch"
                label="Branch *"
                value={filterData.branch}
                onChange={handleFilterChange}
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
            <CCol md={6}>
              <CFormSelect
                name="subject"
                label="Subject *"
                value={filterData.subject}
                onChange={handleFilterChange}
                required
              >
                <option value="">Select Subject</option>
                {options.subjects.map((subject) => (
                  <option key={subject._id} value={subject._id}>
                    {subject.name}
                  </option>
                ))}
              </CFormSelect>
            </CCol>
            <CCol md={6}>
              <CFormSelect
                name="division"
                label="Division *"
                value={filterData.division}
                onChange={handleFilterChange}
                required
              >
                <option value="">Select Division</option>
                {options.divisions.map((division) => (
                  <option key={division._id} value={division._id}>
                    {division.name}
                  </option>
                ))}
              </CFormSelect>
            </CCol>
            <CCol md={6}>
              <CFormSelect
                name="year"
                label="Year *"
                value={filterData.year}
                onChange={handleFilterChange}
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
            <CCol md={6}>
              <CFormSelect
                name="batch"
                label="Batch *"
                value={filterData.batch}
                onChange={handleFilterChange}
                required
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
                  !filterData.facultyName ||
                  !filterData.branch ||
                  !filterData.subject ||
                  !filterData.division ||
                  !filterData.year ||
                  !filterData.batch
                }
              >
                View Results
              </CButton>
            </CCol>
          </CForm>
        </CCardBody>
      </CCard>

      {showResults && feedbackData && (
        <CCard>
          <CCardBody>
            <div className="d-flex justify-content-between align-items-center mb-3">
              <ExportButtons
                elementId="report-container"
                filename="justified-feedback-report"
                reportTitle="JUSTIFIED FEEDBACK REPORT"
                excelData={prepareExcelData()}
                institution={institution}
              />
            </div>

            <div id="report-container">
              <div className="mb-4 bg-light p-3 rounded">
                <div className="text-center">
                  <h5 className="mb-1 fw-bold text-primary">{institution.college_name}</h5>
                  <p className="small text-muted mb-3">{institution.college_address}</p>
                  <h3 className="mb-1 fw-bold small text-bold">JUSTIFIED FEEDBACK REPORT</h3>
                </div>
                <div className="feedback-details">
                  <table className="table table-borderless mb-0">
                    <tbody>
                      <tr>
                        <td style={{ width: '150px' }}>
                          <strong>Name of Faculty</strong>
                        </td>
                        <td>{feedbackData.facultyName || feedbackData.faculty}</td>
                      </tr>
                      <tr>
                        <td>
                          <strong>Class</strong>
                        </td>
                        <td>{feedbackData.classDetails}</td>
                      </tr>
                      <tr>
                        <td>
                          <strong>Subject</strong>
                        </td>
                        <td>{feedbackData.subjectName}</td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </div>

              <div className="table-responsive">
                <CTable bordered hover style={{ border: '2px solid #ccc' }}>
                  <thead>
                    <tr
                      className="bg-primary text-white"
                      style={{ borderBottom: '2px solid #000' }}
                    >
                      <th style={{ width: '30%', border: '1px solid #dee2e6' }}>Question</th>
                      {feedbackData.students
                        ?.sort((a, b) => parseInt(a.rollNo) - parseInt(b.rollNo))
                        .map((student) => (
                          <th
                            key={student._id}
                            className="text-center"
                            style={{ border: '1px solid #dee2e6' }}
                          >
                            {student.name} ({student.rollNo})
                          </th>
                        ))}
                      <th className="text-center" style={{ border: '1px solid #dee2e6' }}>
                        Total
                      </th>
                      <th className="text-center" style={{ border: '1px solid #dee2e6' }}>
                        Avg %
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {feedbackData.questionRatings?.map((row, index) => {
                      const totalRatings = row.ratings.reduce((sum, r) => sum + (r || 0), 0)
                      const avgPercentage = (
                        (totalRatings / (row.ratings.length * 5)) *
                        100
                      ).toFixed(2)

                      return (
                        <tr key={index}>
                          <td style={{ border: '1px solid #dee2e6' }}>{row.question}</td>
                          {row.ratings.map((rating, idx) => (
                            <td
                              key={idx}
                              className="text-center"
                              style={{ border: '1px solid #dee2e6' }}
                            >
                              {rating || 0}
                            </td>
                          ))}
                          <td
                            className="text-center fw-bold"
                            style={{ border: '1px solid #dee2e6' }}
                          >
                            {totalRatings}
                          </td>
                          <td
                            className="text-center fw-bold"
                            style={{ border: '1px solid #dee2e6' }}
                          >
                            {avgPercentage}%
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </CTable>
              </div>
            </div>
          </CCardBody>
        </CCard>
      )}
    </div>
  )
}

export default FacultyFeedbackView
