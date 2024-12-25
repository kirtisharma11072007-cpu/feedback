// Sidebar.jsx
import React from "react";
import { Link } from "react-router-dom";
import "../styles/Sidebar.css";

const Sidebar = () => {
  return (
    <aside className="sidebar">
      <div className="sidebar-header">
        <h2 className="title">KIET GROUP OF INSTITUTIONS</h2>
      </div>
      <nav className="sidebar-nav">
        <ul className="sidebar-list">
          <li>
            <Link to="/" className="sidebar-link">
              LOGIN
            </Link>
          </li>
          <li>
            <Link to="/feedback" className="sidebar-link">
              Feedback Form
            </Link>
          </li>
        </ul>
      </nav>
    </aside>
  );
};

export default Sidebar;
