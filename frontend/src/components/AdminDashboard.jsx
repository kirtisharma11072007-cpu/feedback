import { Link, useNavigate } from "react-router-dom";
import { CButton, CContainer, CRow, CCol, CCard, CCardBody } from "@coreui/react";

const AdminDashboard = () => {
  const navigate = useNavigate();

  const handleLogout = () => {
    navigate("/login");
  };

  return (
    <div className="d-flex">
      <div className="sidebar">
        <h3>Admin Dashboard</h3>
        <ul>
          <li>
            <Link to="/admin-dashboard/manage-users">Manage Users</Link>
          </li>
          <li>
            <Link to="/admin-dashboard/stats">View Stats</Link>
          </li>
          <li>
            <Link to="/admin-dashboard/settings">Settings</Link>
          </li>
        </ul>
        <CButton onClick={handleLogout} color="danger">
          Logout
        </CButton>
      </div>

      <div className="content-area">
        {/* Content Area */}
        <CContainer>
          <CRow>
            <CCol>
              <CCard>
                <CCardBody>
                  <h4>Welcome to Admin Dashboard</h4>
                  <p>Here you can manage users, view statistics, and more.</p>
                </CCardBody>
              </CCard>
            </CCol>
          </CRow>
        </CContainer>
      </div>
    </div>
  );
};

export default AdminDashboard;
