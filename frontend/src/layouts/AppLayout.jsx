import { useState } from "react";
import { Outlet, useLocation, Navigate } from "react-router-dom";
import Sidebar from "./Sidebar";
import Navbar from "./Navbar";
import { useAuth } from "../context/AuthContext";
import { Spinner } from "../components/Common";

const titles = {
  "/app/dashboard": "Dashboard",
  "/app/datasets": "Dataset Management",
  "/app/visualize": "Visualization Studio",
  "/app/insights": "AI Insights",
  "/app/ml": "Machine Learning",
  "/app/models": "Model Comparison",
  "/app/assistant": "Analytics Assistant",
  "/app/reports": "Reports",
  "/app/profile": "Profile",
  "/app/settings": "Settings",
};

function resolveTitle(pathname) {
  const exact = titles[pathname];
  if (exact) return exact;
  const base = "/" + pathname.split("/").slice(1, 3).join("/");
  return titles[base] || "Data Analytics Platform";
}

export default function AppLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const { isAuthenticated, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="flex h-screen items-center justify-center bg-slate-50">
        <Spinner label="Loading your workspace..." />
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  return (
    <div className="flex h-screen overflow-hidden bg-slate-50">
      <Sidebar open={sidebarOpen} onClose={() => setSidebarOpen(false)} />
      <div className="flex min-w-0 flex-1 flex-col">
        <Navbar onMenuClick={() => setSidebarOpen(true)} title={resolveTitle(location.pathname)} />
        <main className="flex-1 overflow-y-auto p-4 sm:p-6">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
