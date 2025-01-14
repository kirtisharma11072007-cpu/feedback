import React from 'react';
import { useNavigate } from 'react-router-dom';
import { CButton, CCard, CCardBody, CContainer } from '@coreui/react';

const ThankYouPage = () => {
  const navigate = useNavigate();

  return (
    <CContainer className="d-flex align-items-center justify-content-center" style={{ minHeight: '100vh' }}>
      <CCard className="text-center" style={{ width: '400px' }}>
        <CCardBody>
          <h2 className="mb-4">Thank You!</h2>
          <p className="mb-4">Your feedback has been submitted successfully.</p>
          <CButton
            color="primary"
            onClick={() => navigate('/select-login')}
          >
            Back to Home
          </CButton>
        </CCardBody>
      </CCard>
    </CContainer>
  );
};

export default ThankYouPage;
