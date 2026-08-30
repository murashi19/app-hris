import { Navigate, useLocation } from "react-router-dom";
import { LoadingState } from "../components/ui/Feedback";
import { useAuth } from "../features/auth/AuthProvider";

export function ProtectedRoute({ children, permission, anyPermission }) {
  const { user, initializing, hasPermission } = useAuth();
  const location = useLocation();
  if (initializing)
    return (
      <div className="min-h-screen bg-neutral-50">
        <LoadingState label="Restoring session..." />
      </div>
    );
  if (!user)
    return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  const allowed = permission
    ? hasPermission(permission)
    : anyPermission
      ? anyPermission.some(hasPermission)
      : true;
  if (!allowed) return <Navigate to="/forbidden" replace />;
  return children;
}
