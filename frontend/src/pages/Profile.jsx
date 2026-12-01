import { useEffect, useState } from "react";
import { User, Mail, Calendar, Database, BrainCircuit } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { listDatasets, listModels } from "../api/services";
import { SectionHeading, StatCard, Spinner } from "../components/Common";

export default function Profile() {
  const { user } = useAuth();
  const [counts, setCounts] = useState(null);

  useEffect(() => {
    Promise.all([listDatasets(), listModels()]).then(([ds, ml]) =>
      setCounts({ datasets: ds.length, models: ml.length })
    );
  }, []);

  if (!user) return <Spinner label="Loading profile..." />;

  return (
    <div className="space-y-6">
      <SectionHeading title="User Profile" />

      <div className="card flex flex-col items-center gap-4 p-8 text-center sm:flex-row sm:text-left">
        <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-full bg-brand-100 text-3xl font-bold text-brand-700">
          {(user.full_name || user.email)[0].toUpperCase()}
        </div>
        <div>
          <h2 className="text-xl font-bold text-slate-900">{user.full_name}</h2>
          <p className="text-sm text-slate-500">{user.email}</p>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="card space-y-3 p-5">
          <InfoRow icon={User} label="Full Name" value={user.full_name} />
          <InfoRow icon={Mail} label="Email" value={user.email} />
          <InfoRow icon={Calendar} label="Member Since" value={new Date(user.created_at).toLocaleDateString()} />
        </div>
        <div className="grid grid-cols-2 gap-4">
          <StatCard label="Datasets Uploaded" value={counts?.datasets ?? "-"} icon={Database} tone="brand" />
          <StatCard label="Models Trained" value={counts?.models ?? "-"} icon={BrainCircuit} tone="green" />
        </div>
      </div>
    </div>
  );
}

function InfoRow({ icon: Icon, label, value }) {
  return (
    <div className="flex items-center gap-3">
      <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-slate-50 text-slate-500">
        <Icon className="h-4 w-4" />
      </div>
      <div>
        <p className="text-xs text-slate-400">{label}</p>
        <p className="text-sm font-medium text-slate-800">{value}</p>
      </div>
    </div>
  );
}
