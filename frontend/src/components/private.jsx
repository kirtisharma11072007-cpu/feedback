import { Navigate } from "react-router-dom";
import { useAuth } from "./StudentContext";

const PrivateRoute = ({ children }) => {
  const { authState } = useAuth();

  if (!authState.token) {
    return <Navigate to="/login" />;
  }

  return children;
};

export default PrivateRoute;
