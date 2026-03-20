import { Navigate, Outlet, useLocation } from "react-router-dom";
import type { UserRole } from "@/types/auth";
import { useAuth } from "@/context/AuthProvider";

export const ProtectedRoute = ({ roles }: { roles: UserRole[] }) => {
  const { user } = useAuth();
  const location = useLocation();

  if (!user) {
    return <Navigate to="/auth/login" replace state={{ from: location.pathname }} />;
  }

  if (!roles.includes(user.role)) {
    const fallback: Record<UserRole, string> = {
      PASSENGER: "/passenger",
      AGENCY: "/agency",
      STAFF: "/staff",
      ADMIN: "/admin"
    };

    return <Navigate to={fallback[user.role]} replace />;
  }

  return <Outlet />;
};
