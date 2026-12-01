import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Database, Rows3, Columns3, AlertCircle, Copy, Gauge, BrainCircuit } from "lucide-react";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from "recharts";
import { getDashboardSummary } from "../api/services";
import { StatCard, Spinner, ErrorState, SectionHeading, EmptyState, Badge } from "../components/Common";

const PIE_COLORS = ["#3563ff", "#5c8bff", "#8fb2ff", "#bcd1ff"];

export default function Dashboard() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    getDashboardSummary()
      .then(setData)
      .catch(() => setError("Could not load dashboard summary."))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <Spinner label="Loading dashboard..." />;
  if (error) return <ErrorState message={error} />;
  if (!data || data.total_datasets === 0) {
    return (
      <EmptyState
        icon={Database}
        title="No datasets yet"
        description="Upload your first dataset to start seeing analytics on your dashboard."
        action={
          <Link to="/app/datasets" className="btn-primary mt-2">
            Upload a Dataset
          </Link>
        }
      />
    );
  }

  const qualityPieData = [
    { name: "Clean data", value: Math.round(data.average_data_quality_score) },
    { name: "Issues", value: 100 - Math.round(data.average_data_quality_score) },
  ];

  const statCards = [
    { label: "Total Datasets", value: data.total_datasets, icon: Database, tone: "brand" },
    { label: "Total Records", value: data.total_records.toLocaleString(), icon: Rows3, tone: "green" },
    { label: "Total Columns", value: data.total_columns, icon: Columns3, tone: "amber" },
    { label: "ML Models Trained", value: data.total_ml_models_trained, icon: BrainCircuit, tone: "brand" },
    { label: "Missing Values", value: data.total_missing_values, icon: AlertCircle, tone: "rose" },
    { label: "Duplicate Records", value: data.total_duplicate_records, icon: Copy, tone: "amber" },
    { label: "Avg. Data Quality", value: data.average_data_quality_score, suffix: "/100", icon: Gauge, tone: "green" },
  ];

  return (
    <div className="space-y-8">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {statCards.map((s, i) => (
          <div key={s.label} className={`card-hover animate-fade-up stagger-${(i % 6) + 1} rounded-xl`}>
            <StatCard {...s} />
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        <div className="card p-5 lg:col-span-2">
          <SectionHeading title="Dataset Size Overview" subtitle="Row counts across your most recent datasets" />
          <ResponsiveContainer width="100%" height={280}>
            <BarChart data={data.recent_datasets}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
              <XAxis dataKey="name" tick={{ fontSize: 11 }} interval={0} angle={-15} textAnchor="end" height={60} />
              <YAxis tick={{ fontSize: 12 }} />
              <Tooltip />
              <Bar dataKey="n_rows" fill="#3563ff" radius={[4, 4, 0, 0]} name="Rows" />
            </BarChart>
          </ResponsiveContainer>
        </div>

        <div className="card p-5">
          <SectionHeading title="Overall Data Quality" />
          <ResponsiveContainer width="100%" height={220}>
            <PieChart>
              <Pie data={qualityPieData} dataKey="value" innerRadius={55} outerRadius={80} paddingAngle={3}>
                {qualityPieData.map((_, i) => (
                  <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />
                ))}
              </Pie>
              <Tooltip />
            </PieChart>
          </ResponsiveContainer>
          <p className="text-center text-sm text-slate-500">
            Average score: <span className="font-bold text-slate-800">{data.average_data_quality_score}/100</span>
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <div className="card p-5">
          <SectionHeading title="Recent Datasets" />
          <div className="space-y-2">
            {data.recent_datasets.map((d) => (
              <Link
                key={d.id}
                to={`/app/datasets/${d.id}`}
                className="flex items-center justify-between rounded-lg border border-slate-100 px-3.5 py-2.5 text-sm hover:border-brand-200 hover:bg-brand-50/40 transition-colors duration-150"
              >
                <div>
                  <p className="font-medium text-slate-800">{d.name}</p>
                  <p className="text-xs text-slate-400">
                    {d.n_rows} rows × {d.n_columns} cols
                  </p>
                </div>
                <Badge tone={d.data_quality_score >= 80 ? "green" : d.data_quality_score >= 50 ? "amber" : "rose"}>
                  {d.data_quality_score}/100
                </Badge>
              </Link>
            ))}
          </div>
        </div>

        <div className="card p-5">
          <SectionHeading title="Recent ML Models" />
          {data.recent_models?.length ? (
            <div className="space-y-2">
              {data.recent_models.map((m) => (
                <Link
                  key={m.id}
                  to={`/app/models/${m.id}`}
                  className="flex items-center justify-between rounded-lg border border-slate-100 px-3.5 py-2.5 text-sm hover:border-brand-200 hover:bg-brand-50/40 transition-colors duration-150"
                >
                  <div>
                    <p className="font-medium text-slate-800">{m.best_model_name}</p>
                    <p className="text-xs text-slate-400 capitalize">{m.problem_type}</p>
                  </div>
                  <Badge tone="brand">#{m.id}</Badge>
                </Link>
              ))}
            </div>
          ) : (
            <p className="py-6 text-center text-sm text-slate-400">No models trained yet.</p>
          )}
        </div>
      </div>
    </div>
  );
}
