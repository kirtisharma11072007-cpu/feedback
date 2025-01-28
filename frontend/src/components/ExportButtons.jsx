import React from 'react'
import { CButton } from '@coreui/react'
import html2canvas from 'html2canvas'
import jspdf from 'jspdf'
import * as XLSX from 'xlsx'
import { toast } from 'react-toastify'
import PropTypes from 'prop-types'

const PDF_CONFIG = {
  orientation: 'portrait',
  unit: 'mm',
  format: 'a4',
  margins: {
    top: 20,
    right: 20,
    bottom: 20,
    left: 20,
  },
}

const ExportButtons = ({
  elementId,
  filename,
  reportTitle,
  excelData,
  institution,
  exportPdf = true,
}) => {
  const standardizeExcelData = (data) => {
    const maxCols = Math.max(...data.map((row) => row.length))

    const mergedHeaders = [
      [
        {
          v: institution?.college_name || '',
          s: {
            alignment: { horizontal: 'center' },
            font: { bold: true, color: { rgb: '4287f5' } },
          },
        },
      ],
      [
        {
          v: institution?.college_address || '',
          s: { alignment: { horizontal: 'center' }, font: { color: { rgb: '767676' } } },
        },
      ],
      [{ v: reportTitle, s: { alignment: { horizontal: 'center' }, font: { bold: true } } }],
    ]

    const merges = [
      { s: { r: 0, c: 0 }, e: { r: 0, c: maxCols - 1 } },
      { s: { r: 1, c: 0 }, e: { r: 1, c: maxCols - 1 } },
      { s: { r: 2, c: 0 }, e: { r: 2, c: maxCols - 1 } },
    ]

    return {
      data: [...mergedHeaders, ...data],
      merges,
    }
  }

  const exportToPDF = async () => {
    try {
      const element = document.getElementById(elementId)
      if (!element) throw new Error('Element not found')

      const canvas = await html2canvas(element, {
        scale: 2,
        useCORS: true,
        logging: false,
        backgroundColor: '#ffffff',
      })

      const pdf = new jspdf({
        orientation: PDF_CONFIG.orientation,
        unit: PDF_CONFIG.unit,
        format: PDF_CONFIG.format,
      })

      const pageWidth = pdf.internal.pageSize.getWidth()
      const pageHeight = pdf.internal.pageSize.getHeight()

      // Calculate dimensions while maintaining aspect ratio
      let imgWidth = pageWidth - (PDF_CONFIG.margins.left + PDF_CONFIG.margins.right)
      let imgHeight = (canvas.height * imgWidth) / canvas.width

      // Scale if height exceeds page
      if (imgHeight > pageHeight - (PDF_CONFIG.margins.top + PDF_CONFIG.margins.bottom)) {
        imgHeight = pageHeight - (PDF_CONFIG.margins.top + PDF_CONFIG.margins.bottom)
        imgWidth = (canvas.width * imgHeight) / canvas.height
      }

      // Center image
      const xOffset = (pageWidth - imgWidth) / 2

      pdf.addImage(
        canvas.toDataURL('image/jpeg', 0.95),
        'JPEG',
        xOffset,
        PDF_CONFIG.margins.top,
        imgWidth,
        imgHeight,
      )

      // Add page numbers
      const pages = pdf.internal.getNumberOfPages()
      for (let i = 1; i <= pages; i++) {
        pdf.setPage(i)
        pdf.setFontSize(8)
        pdf.setTextColor(128)
        pdf.text(`Page ${i} of ${pages}`, pageWidth - 30, pageHeight - 10)
      }

      pdf.save(`${filename}.pdf`)
      toast.success('PDF downloaded successfully')
    } catch (error) {
      console.error('Error generating PDF:', error)
      toast.error('Failed to generate PDF')
    }
  }

  const exportToExcel = () => {
    try {
      const wb = XLSX.utils.book_new()
      const { data, merges } = standardizeExcelData(excelData)
      const ws = XLSX.utils.aoa_to_sheet(data)

      // Apply merged cells
      ws['!merges'] = merges

      // Set column widths
      ws['!cols'] = [{ wch: 50 }, ...Array(data[0]?.length - 1 || 0).fill({ wch: 15 })]

      // Apply header styles
      const headerStyle = {
        font: { bold: true, sz: 14 },
        alignment: { horizontal: 'center', vertical: 'center' },
      }

      // Apply styles to merged cells
      merges.forEach((merge, index) => {
        const cell = XLSX.utils.encode_cell({ r: merge.s.r, c: merge.s.c })
        if (!ws[cell]) ws[cell] = { v: '', s: headerStyle }
        ws[cell].s = headerStyle
      })

      XLSX.utils.book_append_sheet(wb, ws, 'Report')
      XLSX.writeFile(wb, `${filename}.xlsx`)
      toast.success('Excel file downloaded successfully')
    } catch (error) {
      console.error('Error exporting to Excel:', error)
      toast.error('Failed to export Excel file')
    }
  }

  return (
    <div className="d-flex gap-2">
      <CButton color="primary" onClick={exportToExcel}>
        <i className="fas fa-file-excel me-2"></i>
        Export to Excel
      </CButton>
      {exportPdf && (
        <CButton color="primary" onClick={exportToPDF}>
          <i className="fas fa-file-pdf me-2"></i>
          Export to PDF
        </CButton>
      )}
    </div>
  )
}

ExportButtons.propTypes = {
  elementId: PropTypes.string.isRequired,
  filename: PropTypes.string.isRequired,
  reportTitle: PropTypes.string.isRequired,
  excelData: PropTypes.array.isRequired,
  institution: PropTypes.object,
  exportPdf: PropTypes.bool,
}

export default ExportButtons
