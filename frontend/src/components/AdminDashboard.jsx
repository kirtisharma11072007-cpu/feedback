import { useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import { CButton, CContainer, CRow, CCol, CCard, CCardBody } from "@coreui/react";

const AdminDashboard = () => {
  const navigate = useNavigate();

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
    <div className="d-flex">
      <div className="sidebar">
        <h3>Admin Dashboard</h3>
        <Link to="/allocation">
          <CButton color="primary">Allocation</CButton>
        </Link>
        <CButton onClick={handleLogout} color="danger">
          Logout
        </CButton>
      </div>
      <div className="content">
      </div>
    </div>
  );
};

export default AdminDashboard;
