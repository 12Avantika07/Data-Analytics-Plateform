import { NavLink } from "react-router-dom";
import {
  LayoutDashboard,
  Database,
  FileBarChart,
  Sparkles,
  BrainCircuit,
  Target,
  MessageSquareText,
  FileText,
  User,
  Settings,
  BarChart3,
} from "lucide-react";

const navItems = [
  { to: "/app/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { to: "/app/datasets", label: "Datasets", icon: Database },
  { to: "/app/visualize", label: "Visualization Studio", icon: BarChart3 },
  { to: "/app/insights", label: "AI Insights", icon: Sparkles },
  { to: "/app/ml", label: "Machine Learning", icon: BrainCircuit },
  { to: "/app/models", label: "Model Comparison", icon: Target },
  { to: "/app/assistant", label: "Analytics Assistant", icon: MessageSquareText },
  { to: "/app/reports", label: "Reports", icon: FileText },
];

const bottomItems = [
  { to: "/app/profile", label: "Profile", icon: User },
  { to: "/app/settings", label: "Settings", icon: Settings },
];

export default function Sidebar({ open, onClose }) {
  return (
    <>
      {open && <div className="fixed inset-0 z-30 bg-slate-900/40 lg:hidden" onClick={onClose} />}
      <aside
        className={`fixed inset-y-0 left-0 z-40 flex w-64 shrink-0 flex-col border-r border-slate-200 bg-white transition-transform lg:static lg:translate-x-0 ${
          open ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="flex h-16 items-center gap-2 border-b border-slate-200 px-5">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand-600 text-white font-bold">D</div>
          <div className="leading-tight">
            <p className="text-sm font-bold text-slate-900">DataAnalytics</p>
            <p className="text-[11px] text-slate-400">AI Platform</p>
          </div>
        </div>
        <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4">
          {navItems.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              onClick={onClose}
              className={({ isActive }) =>
                `flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition ${
                  isActive ? "bg-brand-50 text-brand-700" : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
                }`
              }
            >
              <Icon className="h-4.5 w-4.5" />
              {label}
            </NavLink>
          ))}
        </nav>
        <div className="space-y-1 border-t border-slate-200 px-3 py-4">
          {bottomItems.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              onClick={onClose}
              className={({ isActive }) =>
                `flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition ${
                  isActive ? "bg-brand-50 text-brand-700" : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
                }`
              }
            >
              <Icon className="h-4.5 w-4.5" />
              {label}
            </NavLink>
          ))}
        </div>
      </aside>
    </>
  );
}
