import { Navigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

function PermissionRoute({ permission, children }) {
  const { isAuthenticated, roleMap } = useAuth();

  if (!isAuthenticated) return <Navigate to="/login" replace />;

  // MAIN RBAC CHECK
  if (roleMap[permission]) {
    return children;
  }

  return <Navigate to="/unauthorized" replace />;
}

export default PermissionRoute;