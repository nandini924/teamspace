import { Navigate, useLocation } from "react-router-dom";
import { useAuth } from "../lib/auth";
import Layout from "./layout";

export default function ProtectedRoute() {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) return <p className="center">Loading…</p>;
  if (!user) return <Navigate to="/login" state={{ from: location.pathname }} replace />;
  return <Layout />;
}