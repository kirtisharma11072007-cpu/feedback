import React, { useState, useEffect } from 'react'
import {
  CCard,
  CCardBody,
  CTable,
  CTableHead,
  CTableBody,
  CTableRow,
  CTableHeaderCell,
  CTableDataCell,
  CSpinner,
  CButton,
} from '@coreui/react'
import axios from 'axios'
import { toast } from 'react-toastify'
import ExportButtons from './ExportButtons'

const SuggestionsReport = () => {
  const [loading, setLoading] = useState(true)
  const [suggestions, setSuggestions] = useState([])
  const [institution, setInstitution] = useState(null)
  const [showTable, setShowTable] = useState(false)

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
    const fetchSuggestions = async () => {
      try {
        setLoading(true)
        const response = await axios.get(
          'http://localhost:5000/api/feedbacks/suggestions',
          getAuthHeaders()
        )
        // Sort suggestions by roll number
        const sortedSuggestions = response.data.sort(
          (a, b) => parseInt(a.rollNo) - parseInt(b.rollNo),
        )
        setSuggestions(sortedSuggestions)
      } catch (error) {
        console.error('Error fetching suggestions:', error)
        if (error.response?.status === 401) {
          toast.error('Please login to continue')
        } else {
          toast.error('Failed to fetch suggestions data')
        }
      } finally {
        setLoading(false)
      }
    }

    const fetchInstitution = async () => {
      try {
        const response = await axios.get(
          'http://localhost:5000/api/institution',
          getAuthHeaders()
        )
        setInstitution(response.data)
      } catch (error) {
        console.error('Error fetching institution:', error)
        if (error.response?.status === 401) {
          toast.error('Please login to continue')
        } else {
          toast.error('Failed to fetch institution data')
        }
      }
    }

    fetchSuggestions()
    fetchInstitution()
  }, [])

  const prepareExcelData = () => {
    // Sort suggestions by roll number for Excel export
    const sortedData = [...suggestions].sort((a, b) => parseInt(a.rollNo) - parseInt(b.rollNo))
    return [
      ['Roll No', 'Name', 'Class', 'Suggestions'],
      ...sortedData.map((item) => [item.rollNo, item.name, item.classDetails, item.suggestion]),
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
      <CCard>
        <CCardBody>
          <div className="d-flex justify-content-between align-items-center mb-3">
            <div className="d-flex gap-2">
              <CButton color="primary" onClick={() => setShowTable(!showTable)}>
                {showTable ? 'Hide Table' : `View Table (${suggestions.length} Feedbacks)`}
              </CButton>
              <ExportButtons
                elementId="suggestions-container"
                filename="suggestions-feedback-report"
                reportTitle="SUGGESTIONS FEEDBACK REPORT"
                excelData={prepareExcelData()}
                institution={institution}
              />
            </div>
          </div>

          {showTable && (
            <div id="suggestions-container">
              <div className="mb-4 bg-light p-3 rounded">
                <div className="text-center">
                  <h5 className="mb-1 fw-bold text-primary">{institution.college_name}</h5>
                  <p className="small text-muted mb-3">{institution.college_address}</p>
                  <h3 className="mb-1 fw-bold small text-bold">SUGGESTIONS FEEDBACK REPORT</h3>
                </div>
              </div>

              <div className="table-responsive">
                <CTable bordered hover style={{ border: '2px solid #ccc' }}>
                  <CTableHead>
                    <CTableRow className="bg-primary text-white">
                      <CTableHeaderCell>Roll No</CTableHeaderCell>
                      <CTableHeaderCell>Name</CTableHeaderCell>
                      <CTableHeaderCell>Class</CTableHeaderCell>
                      <CTableHeaderCell>Suggestions</CTableHeaderCell>
                    </CTableRow>
                  </CTableHead>
                  <CTableBody>
                    {suggestions.map((suggestion, index) => (
                      <CTableRow key={index}>
                        <CTableDataCell>{suggestion.rollNo}</CTableDataCell>
                        <CTableDataCell>{suggestion.name}</CTableDataCell>
                        <CTableDataCell>{suggestion.classDetails}</CTableDataCell>
                        <CTableDataCell>{suggestion.suggestion}</CTableDataCell>
                      </CTableRow>
                    ))}
                  </CTableBody>
                </CTable>
              </div>
            </div>
          )}
        </CCardBody>
      </CCard>
    </div>
  )
}

export default SuggestionsReport
