import React, { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { CCard, CCardBody, CTable, CSpinner, CButton, CAlert } from '@coreui/react'
import axios from 'axios'
import { toast } from 'react-toastify'
import * as XLSX from 'xlsx'
import { jsPDF } from 'jspdf'
import html2canvas from 'html2canvas'

const TotalFeedbackFaculty = () => {
  const navigate = useNavigate()
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [facultyData, setFacultyData] = useState([])
  const [institution, setInstitution] = useState(null)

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
    const fetchData = async () => {
      try {
        setLoading(true)
        setError(null)
        const headers = getAuthHeaders()

        const [facultyRes, institutionRes] = await Promise.all([
          axios.get('/api/feedbacks/faculty-total-feedback', headers),
          axios.get('/api/institution', headers),
        ])

        if (!facultyRes.data || !institutionRes.data) {
          throw new Error('Invalid response received from server')
        }

        setFacultyData(facultyRes.data)
        setInstitution(institutionRes.data)
      } catch (error) {
        console.error('Error fetching data:', error)
        if (error.response?.status === 401 || error.message.includes('token')) {
          toast.error('Please login to continue')
          navigate('/login')
        } else {
          const errorMessage = error.response?.data?.message || error.message
          setError(`Failed to load data: ${errorMessage}`)
          toast.error('Error loading data')
        }
      } finally {
        setLoading(false)
      }
    }

    fetchData()
  }, [navigate])

  const generatePDF = async () => {
    try {
      const pdfdoc = new jsPDF('p', 'mm', 'a4');
      const elements = document.querySelectorAll('.faculty-report-card');

      for (let i = 0; i < elements.length; i++) {
        if (i > 0) {
          pdfdoc.addPage(); // Start a new page for each report
        }

        // Get the exact height of the element
        const rect = elements[i].getBoundingClientRect();

        const canvas = await html2canvas(elements[i], {
          scale: 2,
          useCORS: true,
          backgroundColor: '#fff',
          logging: false,
          width: rect.width,
          height: rect.height, // Only capture visible content
        });

        const imgData = canvas.toDataURL('image/jpeg', 1.0);
        const pageWidth = pdfdoc.internal.pageSize.getWidth();
        const imgWidth = pageWidth - 20; // Maintain padding
        const imgHeight = (canvas.height * imgWidth) / canvas.width;

        pdfdoc.addImage(imgData, 'JPEG', 10, 10, imgWidth, imgHeight);
      }

      pdfdoc.save('faculty-feedback-reports.pdf');
      toast.success('PDF generated successfully');
    } catch (error) {
      console.error('Error generating PDF:', error);
      toast.error('Failed to generate PDF');
    }
  };


  const generateExcel = () => {
    try {
      const workbook = XLSX.utils.book_new()

      facultyData.forEach((faculty) => {
        const sheetData = []

        // Header with institution details
        sheetData.push([institution?.college_name || ''])
        sheetData.push([institution?.college_address || ''])
        sheetData.push(['FACULTY FEEDBACK REPORT'])
        sheetData.push([`Faculty Name: ${faculty.facultyName}`])
        sheetData.push(['All Sections'])
        sheetData.push([
          'Question',
          'Rating 1',
          'Rating 2',
          'Rating 3',
          'Rating 4',
          'Rating 5',
          'Total Responses',
        ])

        faculty.ratings.forEach((rating) => {
          sheetData.push([
            rating.question,
            rating.rating1,
            rating.rating2,
            rating.rating3,
            rating.rating4,
            rating.rating5,
            rating.totalResponses,
          ])
        })

        const totals = faculty.ratings.reduce(
          (acc, rating) => ({
            rating1: acc.rating1 + rating.rating1,
            rating2: acc.rating2 + rating.rating2,
            rating3: acc.rating3 + rating.rating3,
            rating4: acc.rating4 + rating.rating4,
            rating5: acc.rating5 + rating.rating5,
            total: acc.total + rating.totalResponses,
          }),
          { rating1: 0, rating2: 0, rating3: 0, rating4: 0, rating5: 0, total: 0 },
        )

        sheetData.push([
          'TOTAL',
          totals.rating1,
          totals.rating2,
          totals.rating3,
          totals.rating4,
          totals.rating5,
          totals.total,
        ])

        const ws = XLSX.utils.aoa_to_sheet(sheetData)

        // Set column widths
        const colWidths = [
          { wch: 50 },
          { wch: 10 },
          { wch: 10 },
          { wch: 10 },
          { wch: 10 },
          { wch: 10 },
          { wch: 15 },
        ]
        ws['!cols'] = colWidths

        ws['!merges'] = [
          { s: { r: 0, c: 0 }, e: { r: 0, c: 6 } }, // College name
          { s: { r: 1, c: 0 }, e: { r: 1, c: 6 } }, // Address
          { s: { r: 3, c: 0 }, e: { r: 3, c: 6 } }, // Report title
          { s: { r: 5, c: 0 }, e: { r: 5, c: 6 } }, // Faculty name
          { s: { r: 7, c: 0 }, e: { r: 7, c: 6 } }, // All Sections
        ]

        // Add the worksheet to workbook
        XLSX.utils.book_append_sheet(workbook, ws, faculty.facultyName.slice(0, 31))
      })

      XLSX.writeFile(workbook, 'faculty-feedback-reports.xlsx')
      toast.success('Excel file generated successfully')
    } catch (error) {
      console.error('Error generating Excel:', error)
      toast.error('Failed to generate Excel file')
    }
  }

  const renderFacultyTable = (faculty) => (
    <div className="table-responsive mb-4">
      <h5 className="mb-3">All Sections</h5>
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
            <th className="text-center text-dark" style={{ border: '1px solid #dee2e6' }}>
              Total
            </th>
          </tr>
        </thead>
        <tbody>
          {faculty.ratings.map((row, index) => (
            <tr key={index}>
              <td style={{ border: '1px solid #dee2e6' }}>{row.question}</td>
              <td className="text-center" style={{ border: '1px solid #dee2e6' }}>
                {row.rating1}
              </td>
              <td className="text-center" style={{ border: '1px solid #dee2e6' }}>
                {row.rating2}
              </td>
              <td className="text-center" style={{ border: '1px solid #dee2e6' }}>
                {row.rating3}
              </td>
              <td className="text-center" style={{ border: '1px solid #dee2e6' }}>
                {row.rating4}
              </td>
              <td className="text-center" style={{ border: '1px solid #dee2e6' }}>
                {row.rating5}
              </td>
              <td className="text-center fw-bold" style={{ border: '1px solid #dee2e6' }}>
                {row.totalResponses}
              </td>
            </tr>
          ))}
          <tr className="fw-bold table-secondary" style={{ borderTop: '2px solid #000' }}>
            <td style={{ border: '1px solid #dee2e6' }}>TOTAL</td>
            <td className="text-center" style={{ border: '1px solid #dee2e6' }}>
              {faculty.ratings.reduce((sum, row) => sum + row.rating1, 0)}
            </td>
            <td className="text-center" style={{ border: '1px solid #dee2e6' }}>
              {faculty.ratings.reduce((sum, row) => sum + row.rating2, 0)}
            </td>
            <td className="text-center" style={{ border: '1px solid #dee2e6' }}>
              {faculty.ratings.reduce((sum, row) => sum + row.rating3, 0)}
            </td>
            <td className="text-center" style={{ border: '1px solid #dee2e6' }}>
              {faculty.ratings.reduce((sum, row) => sum + row.rating4, 0)}
            </td>
            <td className="text-center" style={{ border: '1px solid #dee2e6' }}>
              {faculty.ratings.reduce((sum, row) => sum + row.rating5, 0)}
            </td>
            <td
              className="text-center bg-primary text-white"
              style={{ border: '1px solid #dee2e6' }}
            >
              {faculty.ratings.reduce((sum, row) => sum + row.totalResponses, 0)}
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

  if (error) {
    return (
      <CAlert color="danger" dismissible onClose={() => setError(null)}>
        {error}
      </CAlert>
    )
  }

  return (
    <div className="p-4">
      <div className="d-flex justify-content-between align-items-center mb-4">
        <h4>All Faculty Feedback Analysis</h4>
        <div>
          <CButton color="primary" onClick={generatePDF} className="me-2">
            Download PDF
          </CButton>
          <CButton color="success" onClick={generateExcel}>
            Download Excel
          </CButton>
        </div>
      </div>

      <div id="faculty-reports">
        {facultyData.map((faculty) => (
          <CCard key={faculty.facultyId} className="mb-4 faculty-report-card">
            <CCardBody>
              <div className="mb-4 p-3 rounded">
                <div className="text-center">
                  <h5 className="mb-1 fw-bold text-primary">{institution?.college_name}</h5>
                  <p className="small text-muted mb-3">{institution?.college_address}</p>
                  <h3 className="mb-1 fw-bold small text-bold">FACULTY FEEDBACK REPORT</h3>
                </div>
                <p className="mb-3 fw-bold">Faculty Name: {faculty.facultyName}</p>
              </div>
              {renderFacultyTable(faculty)}
            </CCardBody>
          </CCard>
        ))}
      </div>
    </div>
  )
}

export default TotalFeedbackFaculty
