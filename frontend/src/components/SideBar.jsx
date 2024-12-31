import React, { useState } from "react";
import { Link } from "react-router-dom";
import "../styles/Sidebar.css";

const Sidebar = ({ onToggle }) => {
  const [isOpen, setIsOpen] = useState(true);

  const toggleSidebar = () => {
    setIsOpen(!isOpen);
    onToggle(!isOpen);
  };

  return (
    <aside className={`sidebar ${isOpen ? "open" : "closed"}`}>
      <button className="sidebar-toggle" onClick={toggleSidebar}>
        {isOpen ? "Close Sidebar" : "Open Sidebar"}
      </button>
      <div className="sidebar-header">
        <h2>KIET GROUP OF INSTITUTIONS</h2>
      </div>
      <nav className="sidebar-nav">
        <ul className="sidebar-list">
          <li>
            <Link to="/login" className="sidebar-link">
              Login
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
