import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { CButton, CContainer, CRow, CCol, CCard, CCardBody } from "@coreui/react";
import AllocationTable from "./AllocationTable";

const AdminDashboard = () => {
  const navigate = useNavigate();
  const [activeView, setActiveView] = useState('dashboard');

  useEffect(() => {
    const token = localStorage.getItem("token");
    if (!token) {
      navigate("/login");
    }
  }, [navigate]);

  const handleLogout = () => {
    localStorage.removeItem("token");
    navigate("/login");
  };

  return (
    <div className="d-flex" style={{ minHeight: "100vh" }}>
      {/* Sidebar */}
      <div className="sidebar bg-light p-3" style={{ width: "250px", borderRight: "1px solid #dee2e6" }}>
        <h3 className="mb-4">Admin Dashboard</h3>
        <div className="d-flex flex-column gap-2">
          <Link to="/allocation">
            <CButton color="primary" className="w-100">
              Create Allocation
            </CButton>
          </Link>
          <CButton 
            color="info" 
            className="w-100"
            onClick={() => setActiveView('allocations')}
          >
            View Allocations
          </CButton>
          <CButton 
            onClick={handleLogout} 
            color="danger" 
            className="w-100 mt-3"
          >
            Logout
          </CButton>
        </div>
      </div>

      {/* Main Content */}
      <div className="content flex-grow-1 p-4">
        <CContainer>
          {activeView === 'allocations' ? (
            <div>
              <h4 className="mb-4">Allocation List</h4>
              <AllocationTable />
            </div>
          ) : (
            <CRow>
              <CCol>
                <CCard>
                  <CCardBody>
                    <h4>Welcome to Admin Dashboard</h4>
                    <p>Select an option from the sidebar to get started.</p>
                  </CCardBody>
                </CCard>
              </CCol>
            </CRow>
          )}
        </CContainer>
      </div>
    </div>
  );
};

export default AdminDashboard;
