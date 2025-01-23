import React, { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import axios from 'axios'
import {
  CCard,
  CCardBody,
  CForm,
  CFormSelect,
  CFormLabel,
  CButton,
  CContainer,
  CRow,
  CCol,
  CSpinner,
  CAlert,
} from '@coreui/react'
import { toast } from 'react-toastify'

const AllocationForm = () => {
  const { id } = useParams()
  const navigate = useNavigate()
  const editMode = Boolean(id)

  const [formData, setFormData] = useState({
    branch: '',
    subject: '',
    registers: [], // Changed to array
    batch: '',
    division: '',
    year: '',
    day: 'Sunday',
    startTime: { hours: '9', minutes: '00' },
    endTime: { hours: '10', minutes: '00' },
    maxClasses: '',
    hall: '', // Changed from location to hall
  })

  const days = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']
  const hours = Array.from({ length: 24 }, (_, i) => i.toString().padStart(2, '0'))
  const minutes = Array.from({ length: 60 }, (_, i) => i.toString().padStart(2, '0'))

  const [options, setOptions] = useState({
    branches: [],
    subjects: [],
    faculties: [],
    batches: [],
    divisions: [],
    years: [],
  })

  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [isSubmitting, setIsSubmitting] = useState(false)

  const getAuthHeaders = () => {
    const token = localStorage.getItem('token')
    if (!token) {
      throw new Error('No authentication token found')
    }
    return {
      headers: {
        'x-auth-token': token,
      },
    }
  }

  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true)
        setError(null)
        const [branchRes, subjectRes, teacherRes, batchRes, divisionRes, yearRes] =
          await Promise.all([
            axios.get('http://localhost:5000/api/branches', getAuthHeaders()),
            axios.get('http://localhost:5000/api/subjects', getAuthHeaders()),
            axios.get('http://localhost:5000/api/registers/teachers', getAuthHeaders()),
            axios.get('http://localhost:5000/api/batches', getAuthHeaders()),
            axios.get('http://localhost:5000/api/divisions', getAuthHeaders()),
            axios.get('http://localhost:5000/api/years', getAuthHeaders()),
          ])

        if (
          !branchRes.data ||
          !subjectRes.data ||
          !teacherRes.data ||
          !batchRes.data ||
          !divisionRes.data ||
          !yearRes.data
        ) {
          throw new Error('Invalid data received from server')
        }

        setOptions({
          branches: branchRes.data.map((item) => ({ value: item._id, label: item.name })),
          subjects: subjectRes.data.map((item) => ({ value: item._id, label: item.name })),
          faculties: teacherRes.data.map((item) => ({ value: item._id, label: item.name })),
          batches: batchRes.data.map((item) => ({ value: item._id, label: item.name })),
          divisions: divisionRes.data.map((item) => ({ value: item._id, label: item.name })),
          years: yearRes.data.map((item) => ({ value: item._id, label: item.name })),
        })

        if (editMode) {
          const allocationRes = await axios.get(
            `http://localhost:5000/api/allocations/${id}`,
            getAuthHeaders(),
          )
          if (!allocationRes.data) {
            throw new Error('Failed to fetch allocation data')
          }
          const data = allocationRes.data

          setFormData({
            branch: data.branch_id?._id || '',
            subject: data.subject_id?._id || '',
            registers: data.register_ids || [], // Changed to array
            batch: data.batch_id?._id || '',
            division: data.division_id?._id || '',
            year: data.year_id?._id || '',
            day: data.day || 'Sunday',
            startTime: data.startTime || { hours: '9', minutes: '00' },
            endTime: data.endTime || { hours: '10', minutes: '00' },
            maxClasses: data.maxClasses || '',
            hall: data.hall || '', // Changed from location to hall
          })
        }
      } catch (error) {
        console.error('Error fetching data:', error)
        if (error.response?.status === 401) {
          toast.error('Please login to continue')
          navigate('/login') // Redirect to login page
        } else {
          setError(error.response?.data?.message || 'Failed to load necessary data')
          toast.error(
            'Error loading form data: ' + (error.response?.data?.message || error.message),
          )
        }
      } finally {
        setLoading(false)
      }
    }

    fetchData()
  }, [editMode, id, navigate])

  const handleSubmit = async (e) => {
    e.preventDefault()
    setIsSubmitting(true)

    try {
      const selectedSubject = options.subjects.find((sub) => sub.value === formData.subject)
      if (!selectedSubject) {
        throw new Error('Please select a subject')
      }

      // Validate registers array
      if (!formData.registers || !formData.registers.length) {
        throw new Error('Please select at least one faculty member')
      }

      const payload = {
        branch_id: formData.branch,
        subject_id: formData.subject,
        register_ids: formData.registers, // This will now be an array of selected values
        subject_name: selectedSubject.label,
        batch_id: formData.batch,
        division_id: formData.division,
        year_id: formData.year,
        day: formData.day,
        startTime: formData.startTime,
        endTime: formData.endTime,
        maxClasses: formData.maxClasses,
        hall: formData.hall, // Changed from location to hall
      }

      const url = editMode
        ? `http://localhost:5000/api/allocations/${id}`
        : 'http://localhost:5000/api/allocations'

      await axios({
        method: editMode ? 'put' : 'post',
        url,
        data: payload,
        ...getAuthHeaders(),
      })

      toast.success(`Allocation ${editMode ? 'updated' : 'created'} successfully!`)
      navigate('/view-allocation')
    } catch (error) {
      console.error('Error saving allocation:', error)
      if (error.response?.status === 401) {
        toast.error('Please login to continue')
        navigate('/login')
      } else {
        toast.error(error.response?.data?.message || 'Failed to save allocation')
      }
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleSelectChange = (field, selectedOption) => {
    setFormData((prev) => ({
      ...prev,
      [field]: field === 'registers' ? selectedOption : selectedOption.value,
    }))
  }

  const handleTimeChange = (timeType, field, value) => {
    setFormData((prev) => ({
      ...prev,
      [timeType]: {
        ...prev[timeType],
        [field]: value,
      },
    }))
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

  if (error) {
    return <CAlert color="danger">{error}</CAlert>
  }

  return (
    <div className="p-4">
      <h4 className="mb-4">{editMode ? 'Edit Allocation' : 'Create Allocation'}</h4>
      {error && <CAlert color="danger">{error}</CAlert>}

      <CCard className="mb-4">
        <CCardBody>
          <CForm onSubmit={handleSubmit} className="row g-3">
            {/* Branch */}
            <CCol md={4}>
              <CFormSelect
                name="branch"
                label="Branch"
                value={formData.branch}
                onChange={(e) => handleSelectChange('branch', { value: e.target.value })}
              >
                <option value="">Select Branch</option>
                {options.branches.map((branch) => (
                  <option key={branch.value} value={branch.value}>
                    {branch.label}
                  </option>
                ))}
              </CFormSelect>
            </CCol>

            {/* Subject */}
            <CCol md={4}>
              <CFormSelect
                name="subject"
                label="Subject"
                value={formData.subject}
                onChange={(e) => handleSelectChange('subject', { value: e.target.value })}
              >
                <option value="">Select Subject</option>
                {options.subjects.map((subject) => (
                  <option key={subject.value} value={subject.value}>
                    {subject.label}
                  </option>
                ))}
              </CFormSelect>
            </CCol>

            {/* Faculty */}
            <CCol md={4}>
              <CFormSelect
                name="registers"
                label="Faculty"
                value={formData.registers || []}
                onChange={(e) => {
                  const selectedValues = Array.from(
                    e.target.selectedOptions,
                    (option) => option.value,
                  )
                  handleSelectChange('registers', selectedValues)
                }}
                multiple
              >
                {options.faculties.map((faculty) => (
                  <option key={faculty.value} value={faculty.value}>
                    {faculty.label}
                  </option>
                ))}
              </CFormSelect>
              <small className="text-muted">Hold Ctrl/Cmd to select multiple faculties</small>
            </CCol>

            {/* Batch */}
            <CCol md={4}>
              <CFormSelect
                name="batch"
                label="Batch"
                value={formData.batch}
                onChange={(e) => handleSelectChange('batch', { value: e.target.value })}
              >
                <option value="">Select Batch</option>
                {options.batches.map((batch) => (
                  <option key={batch.value} value={batch.value}>
                    {batch.label}
                  </option>
                ))}
              </CFormSelect>
            </CCol>

            {/* Division */}
            <CCol md={4}>
              <CFormSelect
                name="division"
                label="Division"
                value={formData.division}
                onChange={(e) => handleSelectChange('division', { value: e.target.value })}
              >
                <option value="">Select Division</option>
                {options.divisions.map((division) => (
                  <option key={division.value} value={division.value}>
                    {division.label}
                  </option>
                ))}
              </CFormSelect>
            </CCol>

            {/* Year */}
            <CCol md={4}>
              <CFormSelect
                name="year"
                label="Year"
                value={formData.year}
                onChange={(e) => handleSelectChange('year', { value: e.target.value })}
              >
                <option value="">Select Year</option>
                {options.years.map((year) => (
                  <option key={year.value} value={year.value}>
                    {year.label}
                  </option>
                ))}
              </CFormSelect>
            </CCol>

            {/* Day */}
            <CCol md={4}>
              <CFormSelect
                name="day"
                label="Day"
                value={formData.day}
                onChange={(e) => setFormData((prev) => ({ ...prev, day: e.target.value }))}
              >
                {days.map((day) => (
                  <option key={day} value={day}>
                    {day}
                  </option>
                ))}
              </CFormSelect>
            </CCol>

            {/* Start Time */}
            <CCol md={4}>
              <CFormLabel>Start Time</CFormLabel>
              <CRow className="g-2">
                <CCol>
                  <CFormSelect
                    value={formData.startTime.hours}
                    onChange={(e) => handleTimeChange('startTime', 'hours', e.target.value)}
                  >
                    {hours.map((hour) => (
                      <option key={hour} value={hour}>
                        {hour}
                      </option>
                    ))}
                  </CFormSelect>
                </CCol>
                <CCol>
                  <CFormSelect
                    value={formData.startTime.minutes}
                    onChange={(e) => handleTimeChange('startTime', 'minutes', e.target.value)}
                  >
                    {minutes.map((minute) => (
                      <option key={minute} value={minute}>
                        {minute}
                      </option>
                    ))}
                  </CFormSelect>
                </CCol>
              </CRow>
            </CCol>

            {/* End Time */}
            <CCol md={4}>
              <CFormLabel>End Time</CFormLabel>
              <CRow className="g-2">
                <CCol>
                  <CFormSelect
                    value={formData.endTime.hours}
                    onChange={(e) => handleTimeChange('endTime', 'hours', e.target.value)}
                  >
                    {hours.map((hour) => (
                      <option key={hour} value={hour}>
                        {hour}
                      </option>
                    ))}
                  </CFormSelect>
                </CCol>
                <CCol>
                  <CFormSelect
                    value={formData.endTime.minutes}
                    onChange={(e) => handleTimeChange('endTime', 'minutes', e.target.value)}
                  >
                    {minutes.map((minute) => (
                      <option key={minute} value={minute}>
                        {minute}
                      </option>
                    ))}
                  </CFormSelect>
                </CCol>
              </CRow>
            </CCol>

            {/* Max Classes */}
            <CCol md={4}>
              <CFormLabel>Max Classes</CFormLabel>
              <input
                type="number"
                className="form-control"
                value={formData.maxClasses}
                onChange={(e) => setFormData((prev) => ({ ...prev, maxClasses: e.target.value }))}
                min="1"
              />
            </CCol>

            {/* Hall */}
            <CCol md={4}>
              <CFormLabel>Hall</CFormLabel>
              <input
                type="text"
                className="form-control"
                value={formData.hall}
                onChange={(e) => setFormData((prev) => ({ ...prev, hall: e.target.value }))}
                placeholder="Enter hall name"
              />
            </CCol>

            {/* Submit Buttons */}
            <CCol xs={12}>
              <CButton color="primary" type="submit" disabled={isSubmitting} className="me-2">
                {isSubmitting ? (
                  <>
                    <CSpinner size="sm" className="me-2" />
                    Saving...
                  </>
                ) : editMode ? (
                  'Update'
                ) : (
                  'Submit'
                )}
              </CButton>
              <CButton color="secondary" onClick={() => navigate('/view-allocation')}>
                Cancel
              </CButton>
            </CCol>
          </CForm>
        </CCardBody>
      </CCard>
    </div>
  )
}

export default AllocationForm
