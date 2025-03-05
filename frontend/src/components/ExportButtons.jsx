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
    top: 5,
    right: 5,
    bottom: 0,
    left: 5,
  },
}

const ExportButtons = ({
  elementId,
  filename,
  reportTitle,
  excelData,
  institution,
  exportPdf = true,
  isHallTicket = false,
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

  const exportHallTicketsToPDF = async () => {
    try {
      toast.info('Generating PDF...')

      const container = document.getElementById(elementId)
      if (!container) {
        toast.error('Hall ticket container not found')
        return
      }

      const hallTickets = container.querySelectorAll('.hall-ticket')
      if (hallTickets.length === 0) {
        toast.error('No hall tickets found')
        return
      }

      const pdf = new jspdf('portrait', 'mm', 'a4')

      for (let i = 0; i < hallTickets.length; i++) {
        if (i > 0 && i % 2 === 0) {
          pdf.addPage()
        }

        const tempContainer = document.createElement('div')
        tempContainer.style.position = 'absolute'
        tempContainer.style.left = '-9999px'
        tempContainer.style.top = '0'
        tempContainer.style.width = '210mm' // A4 width
        tempContainer.style.backgroundColor = 'white'
        document.body.appendChild(tempContainer)

        const ticket = hallTickets[i].cloneNode(true)
        tempContainer.appendChild(ticket)

        const borderedElements = ticket.querySelectorAll(
          '.border, .border-top, .border-bottom, table, th, td',
        )
        borderedElements.forEach((el) => {
          if (el.style) {
            el.style.border = '1px solid black'
          }
        })

        const canvas = await html2canvas(ticket, {
          scale: 2,
          useCORS: true,
          backgroundColor: 'white',
          logging: false,
        })

        const pageWidth = pdf.internal.pageSize.getWidth()
        const pageHeight = pdf.internal.pageSize.getHeight()

        const isTop = i % 2 === 0
        const yPosition = isTop ? 5 : pageHeight / 2 + 1

        const imgWidth = pageWidth - 10
        let imgHeight = (canvas.height * imgWidth) / canvas.width

        const maxHeight = pageHeight / 2 - 6
        if (imgHeight > maxHeight) {
          imgHeight = maxHeight
        }

        pdf.addImage(canvas.toDataURL('image/jpeg', 1.0), 'JPEG', 5, yPosition, imgWidth, imgHeight)

        document.body.removeChild(tempContainer)
      }

      pdf.save(`${filename}.pdf`)
      toast.success('Hall tickets exported successfully')
    } catch (error) {
      console.error('Error exporting hall tickets:', error)
      toast.error('Failed to export hall tickets: ' + error.message)
    }
  }

  const exportToPDF = async () => {
    if (isHallTicket) {
      return exportHallTicketsToPDF()
    }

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
      let imgWidth = pageWidth - (PDF_CONFIG.margins.left + PDF_CONFIG.margins.right)
      let imgHeight = (canvas.height * imgWidth) / canvas.width
      if (imgHeight > pageHeight - (PDF_CONFIG.margins.top + PDF_CONFIG.margins.bottom)) {
        imgHeight = pageHeight - (PDF_CONFIG.margins.top + PDF_CONFIG.margins.bottom)
        imgWidth = (canvas.width * imgHeight) / canvas.height
      }
      const xOffset = (pageWidth - imgWidth) / 2
      pdf.addImage(
        canvas.toDataURL('image/jpeg', 0.95),
        'JPEG',
        xOffset,
        PDF_CONFIG.margins.top,
        imgWidth,
        imgHeight,
      )
      const pages = pdf.internal.getNumberOfPages()
      for (let i = 1; i <= pages; i++) {
        pdf.setPage(i)
        pdf.setFontSize(8)
        pdf.setTextColor(128)
        pdf.text(`Page ${i} of ${pages}`, pageWidth - 30, pageHeight - 0)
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
      ws['!merges'] = merges
      ws['!cols'] = [{ wch: 50 }, ...Array(data[0]?.length - 1 || 0).fill({ wch: 15 })]
      const headerStyle = {
        font: { bold: true, sz: 14 },
        alignment: { horizontal: 'center', vertical: 'center' },
      }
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
      {!isHallTicket && (
        <CButton color="primary" onClick={exportToExcel}>
          <i className="fas fa-file-excel me-2"></i>
          Export to Excel
        </CButton>
      )}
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
  excelData: PropTypes.array,
  institution: PropTypes.object,
  exportPdf: PropTypes.bool,
  isHallTicket: PropTypes.bool,
}

export default ExportButtons
