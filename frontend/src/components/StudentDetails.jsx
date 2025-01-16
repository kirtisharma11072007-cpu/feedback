import React, { useState, useEffect, useContext } from 'react'
import { useNavigate } from 'react-router-dom'
import axios from '../utils'
import { StudentContext } from './StudentContext'
import ProgressBar from './shared/ProgressBar'
import { CCol, CButton, CForm, CFormInput, CFormSelect, CFormFeedback } from '@coreui/react'
import FormButtons from './shared/FormButtons'

const StudentDetails = () => {
  const { studentDetails, setStudentDetails } = useContext(StudentContext)
  const [branches, setBranches] = useState([])
  const [years, setYears] = useState([])
  const [divisions, setDivisions] = useState([])
  const [batches, setBatches] = useState([])
  const [loading, setLoading] = useState(false)
  const [formErrors, setFormErrors] = useState({})
  const [institution, setInstitution] = useState(null)
  const navigate = useNavigate()

  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true)
        const [branchResponse, yearResponse, divisionResponse, batchResponse] = await Promise.all([
          axios.get('http://localhost:5000/api/branches'),
          axios.get('http://localhost:5000/api/years'),
          axios.get('http://localhost:5000/api/divisions'),
          axios.get('http://localhost:5000/api/batches'),
        ])

        const sortedBranches = branchResponse.data.sort((a, b) => a.name.localeCompare(b.name))

        const sortedYears = yearResponse.data.sort((a, b) => parseInt(a.name) - parseInt(b.name))

        const sortedDivisions = divisionResponse.data.sort((a, b) => a.name.localeCompare(b.name))

        console.log('Fetching batches...');
        console.log('Raw batch response:', batchResponse);
        console.log('Batch data:', batchResponse.data);

        if (Array.isArray(batchResponse.data)) {
          const sortedBatches = batchResponse.data
            .filter(batch => batch && batch.name)
            .sort((a, b) => a.name.localeCompare(b.name));
          console.log('Sorted batches:', sortedBatches);
          setBatches(sortedBatches);
        } else {
          console.error('Invalid batch data structure:', batchResponse.data);
          setBatches([]);
        }

        setBranches(sortedBranches)
        setYears(sortedYears)
        setDivisions(sortedDivisions)
      } catch (error) {
        console.error('Error fetching data', error)
      } finally {
        setLoading(false)
      }
    }

    fetchData()
  }, [])

  useEffect(() => {
    const fetchInstitution = async () => {
      try {
        const response = await axios.get('http://localhost:5000/api/institution')
        setInstitution(response.data)
      } catch (error) {
        console.error('Error fetching institution:', error)
      }
    }
    fetchInstitution()
  }, [])

  const handleInputChange = (e) => {
    const { name, value } = e.target
    const selectedOption = e.target.options?.[e.target.selectedIndex]
    const selectedName = selectedOption?.textContent || ''

    setStudentDetails((prevState) => ({
      ...prevState,
      [name]: value,
      [`${name}Name`]: ['branch', 'year', 'division', 'batch'].includes(name)
        ? selectedName
        : prevState[`${name}Name`],
    }))
  }

  const handleSubmit = (e) => {
    e.preventDefault()

    const errors = {}
    if (!studentDetails.name) errors.name = 'Please fill this field'
    if (!studentDetails.rollNo) errors.rollNo = 'Please fill this field'
    if (!studentDetails.division) errors.division = 'Please fill this field'
    if (!studentDetails.year) errors.year = 'Please fill this field'
    if (!studentDetails.branch) errors.branch = 'Please fill this field'
    if (!studentDetails.batch) errors.batch = 'Please select a batch'

    setFormErrors(errors)

    if (Object.keys(errors).length === 0) {
      navigate('/subject-selection')
    }
  }

  const isFormValid = () => {
    return (
      studentDetails.name &&
      studentDetails.rollNo &&
      studentDetails.division &&
      studentDetails.year &&
      studentDetails.branch &&
      studentDetails.batch
    )
  }

  return (
    <div className="bg-light min-vh-100 d-flex flex-column">
      <div className="container py-4">
        {institution && (
          <div className="text-center mb-4">
            <h2 className="mb-1">{institution.college_name}</h2>
            <p className="text-muted small mb-0">{institution.college_address}</p>
          </div>
        )}
        <ProgressBar currentStep={1} />
        <div className="card shadow-sm">
          <div className="card-header bg-white py-3">
            <h4 className="mb-0">Student Details</h4>
          </div>
          <div className="card-body">
            <CForm onSubmit={handleSubmit}>
              <div className="row g-4">
                <CCol md={6}>
                  <CFormInput
                    type="text"
                    id="name"
                    floatingLabel="Full Name"
                    name="name"
                    value={studentDetails.name}
                    onChange={handleInputChange}
                    invalid={!!formErrors.name}
                    feedback={formErrors.name}
                  />
                </CCol>

                <CCol md={6}>
                  <CFormInput
                    type="text"
                    id="rollNo"
                    floatingLabel="Roll Number"
                    name="rollNo"
                    value={studentDetails.rollNo}
                    onChange={handleInputChange}
                    invalid={!!formErrors.rollNo}
                    feedback={formErrors.rollNo}
                  />
                </CCol>

                <CCol md={6}>
                  <CFormInput
                    type="text"
                    id="universityRollNo"
                    floatingLabel="University Roll Number"
                    name="universityRollNo"
                    value={studentDetails.universityRollNo}
                    onChange={handleInputChange}
                  />
                </CCol>

                <CCol md={6}>
                  <CFormSelect
                    id="branch"
                    floatingLabel="Branch"
                    name="branch"
                    value={studentDetails.branch}
                    onChange={handleInputChange}
                    invalid={!!formErrors.branch}
                    feedback={formErrors.branch}
                  >
                    <option value="">Select Branch</option>
                    {branches.map((branch) => (
                      <option key={branch._id} value={branch._id}>
                        {branch.name}
                      </option>
                    ))}
                  </CFormSelect>
                </CCol>

                <CCol md={6}>
                  <CFormSelect
                    id="year"
                    floatingLabel="Year"
                    name="year"
                    value={studentDetails.year}
                    onChange={handleInputChange}
                    invalid={!!formErrors.year}
                    feedback={formErrors.year}
                  >
                    <option value="">Select Year</option>
                    {years.map((year) => (
                      <option key={year._id} value={year._id}>
                        {year.name}
                      </option>
                    ))}
                  </CFormSelect>
                </CCol>

                <CCol md={6}>
                  <CFormSelect
                    id="division"
                    floatingLabel="Division"
                    name="division"
                    value={studentDetails.division}
                    onChange={handleInputChange}
                    invalid={!!formErrors.division}
                    feedback={formErrors.division}
                  >
                    <option value="">Select Division</option>
                    {divisions.map((division) => (
                      <option key={division._id} value={division._id}>
                        {division.name}
                      </option>
                    ))}
                  </CFormSelect>
                </CCol>

                <CCol md={6}>
                  <CFormSelect
                    id="batch"
                    floatingLabel="Batch"
                    name="batch"
                    value={studentDetails.batch || ''}
                    onChange={handleInputChange}
                    invalid={!!formErrors.batch}
                  >
                    <option value="">Select Batch</option>
                    {console.log('Rendering batches:', batches)}
                    {Array.isArray(batches) && batches.length > 0 ? (
                      batches.map((batch) => (
                        <option key={batch._id} value={batch._id}>
                          {batch.name || 'Unnamed Batch'}
                        </option>
                      ))
                    ) : (
                      <option disabled>No batches available</option>
                    )}
                  </CFormSelect>
                  {formErrors.batch && <div className="invalid-feedback">{formErrors.batch}</div>}
                </CCol>
              </div>

              <div className="d-flex justify-content-between mt-4">
                <CButton
                  color="secondary"
                  variant="outline"
                  onClick={() => navigate('/select-login')}
                  disabled={true}
                >
                  Previous
                </CButton>
                <CButton color="primary" type="submit" disabled={loading || !isFormValid()}>
                  Next
                </CButton>
              </div>
            </CForm>
          </div>
        </div>
      </div>
    </div>
  )
}

export default StudentDetails
