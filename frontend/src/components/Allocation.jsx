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
    register: '',
    batch: '',
    division: '',
    year: '',
  })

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

  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true)
        setError(null)
        const [branchRes, subjectRes, teacherRes, batchRes, divisionRes, yearRes] =
          await Promise.all([
            axios.get('http://localhost:5000/api/branches'),
            axios.get('http://localhost:5000/api/subjects'),
            axios.get('http://localhost:5000/api/registers/teachers'),
            axios.get('http://localhost:5000/api/batches'),
            axios.get('http://localhost:5000/api/divisions'),
            axios.get('http://localhost:5000/api/years'),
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
          const allocationRes = await axios.get(`http://localhost:5000/api/allocations/${id}`)
          if (!allocationRes.data) {
            throw new Error('Failed to fetch allocation data')
          }
          const data = allocationRes.data

          setFormData({
            branch: data.branch_id?._id || '',
            subject: data.subject_id?._id || '',
            register: data.register_id?._id || '',
            batch: data.batch_id?._id || '',
            division: data.division_id?._id || '',
            year: data.year_id?._id || '',
          })
        }
      } catch (error) {
        console.error('Error fetching data:', error)
        setError(error.response?.data?.message || 'Failed to load necessary data')
        toast.error('Error loading form data: ' + (error.response?.data?.message || error.message))
      } finally {
        setLoading(false)
      }
    }

    fetchData()
  }, [editMode, id])

  const handleSubmit = async (e) => {
    e.preventDefault()
    setIsSubmitting(true)

    try {
      const selectedSubject = options.subjects.find((sub) => sub.value === formData.subject)
      if (!selectedSubject) {
        throw new Error('Please select a subject')
      }

      const payload = {
        branch_id: formData.branch,
        subject_id: formData.subject,
        register_id: formData.register,
        subject_name: selectedSubject.label,
        batch_id: formData.batch,
        division_id: formData.division,
        year_id: formData.year,
      }

      const url = editMode
        ? `http://localhost:5000/api/allocations/${id}`
        : 'http://localhost:5000/api/allocations'

      await axios({
        method: editMode ? 'put' : 'post',
        url,
        data: payload,
      })

      toast.success(`Allocation ${editMode ? 'updated' : 'created'} successfully!`)
      navigate('/view-allocation')
    } catch (error) {
      console.error('Error saving allocation:', error)
      toast.error(error.response?.data?.message || 'Failed to save allocation')
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleSelectChange = (field, selectedOption) => {
    setFormData((prev) => ({
      ...prev,
      [field]: selectedOption ? selectedOption.value : '',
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
      <CCard>
        <CCardBody>
          <h4 className="mb-4">{editMode ? 'Edit Allocation' : 'Create Allocation'}</h4>
          <CForm onSubmit={handleSubmit} className="row g-3">
            <CCol md={6}>
              <CFormLabel>Branch *</CFormLabel>
              <CFormSelect
                name="branch"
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

            <CCol md={6}>
              <CFormLabel>Subject *</CFormLabel>
              <CFormSelect
                name="subject"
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

            <CCol md={6}>
              <CFormLabel>Faculty *</CFormLabel>
              <CFormSelect
                name="register"
                value={formData.register}
                onChange={(e) => handleSelectChange('register', { value: e.target.value })}
              >
                <option value="">Select Faculty</option>
                {options.faculties.map((faculty) => (
                  <option key={faculty.value} value={faculty.value}>
                    {faculty.label}
                  </option>
                ))}
              </CFormSelect>
            </CCol>

            <CCol md={6}>
              <CFormLabel>Batch *</CFormLabel>
              <CFormSelect
                name="batch"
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

            <CCol md={6}>
              <CFormLabel>Division *</CFormLabel>
              <CFormSelect
                name="division"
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

            <CCol md={6}>
              <CFormLabel>Year *</CFormLabel>
              <CFormSelect
                name="year"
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

            <CCol xs={12} className="d-flex gap-2 justify-content-end">
              <CButton color="secondary" onClick={() => navigate('/view-allocation')}>
                Cancel
              </CButton>
              <CButton type="submit" color="primary" disabled={isSubmitting}>
                {isSubmitting ? 'Saving...' : editMode ? 'Update' : 'Submit'}
              </CButton>
            </CCol>
          </CForm>
        </CCardBody>
      </CCard>
    </div>
  )
}

export default AllocationForm
