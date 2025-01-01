import { Navigate } from "react-router-dom";
import { useAuth } from "./StudentContext"; // Import the useAuth hook

const PrivateRoute = ({ element, ...rest }) => {
  const { isAuthenticated, user } = useAuth(); // Access the auth state from context

  if (!isAuthenticated || (user?.designation_id !== "6774debb7bac06f6a97757fe")) {
    return <Navigate to="/login" />;
  }

  return element; // Render the protected element if authenticated
};

export default PrivateRoute;
