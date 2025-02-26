import React from 'react'
import PropTypes from 'prop-types'
import { CModal, CModalHeader, CModalBody, CModalFooter, CButton } from '@coreui/react'

const FaculAdminDeailsModal = ({ staff, onClose }) => {
  if (!staff) return null

  const formatDate = (dateString) => {
    if (!dateString) return 'N/A'
    return new Date(dateString).toLocaleDateString()
  }

  return (
    <CModal visible={true} onClose={onClose} size="lg">
      <CModalHeader closeButton>
        <h5>{staff.designation_id?.name || 'Staff'} Profile</h5>
      </CModalHeader>
      <CModalBody>
        <div className="row">
          {/* Basic Information */}
          <div className="col-12">
            <h6 className="border-bottom pb-2">Basic Information</h6>
          </div>
          <div className="col-md-4 mb-3">
            <strong>First Name:</strong> {staff.firstName || 'N/A'}
          </div>
          <div className="col-md-4 mb-3">
            <strong>Surname:</strong> {staff.surName || 'N/A'}
          </div>
          <div className="col-md-4 mb-3">
            <strong>Full Name:</strong> {staff.fullName || 'N/A'}
          </div>
          <div className="col-md-4 mb-3">
            <strong>Gender:</strong> {staff.gender || 'N/A'}
          </div>
          <div className="col-md-4 mb-3">
            <strong>Date of Birth:</strong> {formatDate(staff.dob)}
          </div>
          <div className="col-md-4 mb-3">
            <strong>Age:</strong> {staff.age || 'N/A'}
          </div>

          {/* Personal Details */}
          <div className="col-12">
            <h6 className="border-bottom pb-2 mt-3">Personal Details</h6>
          </div>
          <div className="col-md-4 mb-3">
            <strong>Mother Tongue:</strong> {staff.motherTongue || 'N/A'}
          </div>
          <div className="col-md-4 mb-3">
            <strong>Blood Group:</strong> {staff.bloodGroup || 'N/A'}
          </div>
          <div className="col-md-4 mb-3">
            <strong>Nationality:</strong> {staff.nationality || 'N/A'}
          </div>
          <div className="col-md-4 mb-3">
            <strong>Religion:</strong> {staff.religion || 'N/A'}
          </div>
          <div className="col-md-4 mb-3">
            <strong>Caste:</strong> {staff.caste || 'N/A'}
          </div>
          <div className="col-md-4 mb-3">
            <strong>Category:</strong> {staff.category || 'N/A'}
          </div>

          {/* Identity Information */}
          <div className="col-12">
            <h6 className="border-bottom pb-2 mt-3">Identity Information</h6>
          </div>
          <div className="col-md-6 mb-3">
            <strong>Aadhar Number:</strong> {staff.aadharNumber || 'N/A'}
          </div>
          <div className="col-md-6 mb-3">
            <strong>PAN Number:</strong> {staff.panNumber || 'N/A'}
          </div>

          {/* Contact Information */}
          <div className="col-12">
            <h6 className="border-bottom pb-2 mt-3">Contact Information</h6>
          </div>
          <div className="col-md-6 mb-3">
            <strong>Email:</strong> {staff.email || 'N/A'}
          </div>
          <div className="col-md-6 mb-3">
            <strong>Mobile Number:</strong> {staff.mobileNumber || 'N/A'}
          </div>
          <div className="col-md-12 mb-3">
            <strong>Alternate Numbers:</strong>{' '}
            {staff.alternateNumbers?.length > 0 ? staff.alternateNumbers.join(', ') : 'N/A'}
          </div>
          <div className="col-md-12 mb-3">
            <strong>Alternate Emails:</strong>{' '}
            {staff.alternateEmails?.length > 0 ? staff.alternateEmails.join(', ') : 'N/A'}
          </div>
          <div className="col-md-12 mb-3">
            <strong>SMS Numbers:</strong>{' '}
            {staff.smsNumbers?.length > 0 ? staff.smsNumbers.join(', ') : 'N/A'}
          </div>

          {/* Professional Information */}
          <div className="col-12">
            <h6 className="border-bottom pb-2 mt-3">Professional Information</h6>
          </div>
          <div className="col-md-6 mb-3">
            <strong>Department:</strong> {staff.department || 'N/A'}
          </div>
          <div className="col-md-6 mb-3">
            <strong>Designation:</strong> {staff.designation_id?.name || 'N/A'}
          </div>

          {/* Address Information */}
          <div className="col-12">
            <h6 className="border-bottom pb-2 mt-3">Address Information</h6>
          </div>
          <div className="col-md-6 mb-3">
            <strong>Permanent Address:</strong>
            <div>{staff.permanentAddress || 'N/A'}</div>
          </div>
          <div className="col-md-6 mb-3">
            <strong>Temporary Address:</strong>
            <div>{staff.temporaryAddress || 'N/A'}</div>
          </div>
        </div>
      </CModalBody>
      <CModalFooter>
        <CButton color="secondary" onClick={onClose}>
          Close
        </CButton>
      </CModalFooter>
    </CModal>
  )
}

FaculAdminDeailsModal.propTypes = {
  staff: PropTypes.object.isRequired,
  onClose: PropTypes.func.isRequired,
}

export default FaculAdminDeailsModal
