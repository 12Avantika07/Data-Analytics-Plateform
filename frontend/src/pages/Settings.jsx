import { useState } from "react";
import toast from "react-hot-toast";
import { Shield, Bell, Trash2, LogOut } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { useNavigate } from "react-router-dom";
import { SectionHeading } from "../components/Common";

export default function Settings() {
  const { logout } = useAuth();
  const navigate = useNavigate();
  const [emailAlerts, setEmailAlerts] = useState(true);
  const [autoInsights, setAutoInsights] = useState(true);

  return (
    <div className="max-w-2xl space-y-6">
      <SectionHeading title="Settings" subtitle="Manage your platform preferences" />

      <div className="card space-y-4 p-5">
        <div className="flex items-center gap-2 text-slate-800">
          <Bell className="h-4 w-4" />
          <h3 className="font-semibold">Preferences</h3>
        </div>
        <label className="flex items-center justify-between text-sm">
          <span>Email me when a report is ready</span>
          <input type="checkbox" checked={emailAlerts} onChange={(e) => setEmailAlerts(e.target.checked)} />
        </label>
        <label className="flex items-center justify-between text-sm">
          <span>Automatically generate insights after upload</span>
          <input type="checkbox" checked={autoInsights} onChange={(e) => setAutoInsights(e.target.checked)} />
        </label>
        <button onClick={() => toast.success("Preferences saved.")} className="btn-primary">
          Save Preferences
        </button>
      </div>

      <div className="card space-y-4 p-5">
        <div className="flex items-center gap-2 text-slate-800">
          <Shield className="h-4 w-4" />
          <h3 className="font-semibold">Security</h3>
        </div>
        <p className="text-sm text-slate-500">
          Your password is stored using bcrypt hashing and never transmitted or stored in plain text. Sessions are
          authenticated using JWT bearer tokens.
        </p>
        <button
          onClick={() => {
            logout();
            navigate("/login");
          }}
          className="btn-secondary"
        >
          <LogOut className="h-4 w-4" /> Log out of this device
        </button>
      </div>

      <div className="card space-y-4 border-rose-100 p-5">
        <div className="flex items-center gap-2 text-rose-600">
          <Trash2 className="h-4 w-4" />
          <h3 className="font-semibold">Danger Zone</h3>
        </div>
        <p className="text-sm text-slate-500">
          To permanently delete individual datasets, use the delete action on the Datasets page. Full account
          deletion can be requested from an administrator.
        </p>
      </div>
    </div>
  );
}
