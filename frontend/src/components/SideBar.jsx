import React, { useState } from "react";
import { Link } from "react-router-dom";
import PropTypes from "prop-types"; // Prop types for type-checking
import "../styles/Sidebar.css";

const Sidebar = ({ onToggle }) => {
  const [isOpen, setIsOpen] = useState(true);

  const toggleSidebar = () => {
    setIsOpen(!isOpen);
    if (onToggle) {
      onToggle(!isOpen); // Notify parent if onToggle is provided
    }
  };

  return (
    <aside className={`sidebar ${isOpen ? "open" : "closed"}`}>
      <button
        className="sidebar-toggle"
        onClick={toggleSidebar}
        aria-label={isOpen ? "Close Sidebar" : "Open Sidebar"} // Accessibility
      >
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

// Prop validation
Sidebar.propTypes = {
  onToggle: PropTypes.func,
};

export default Sidebar;
