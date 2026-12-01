import { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import { Sparkles, Wrench, BarChart3, BrainCircuit, Wand2, Zap } from "lucide-react";
import { getDataset, previewDataset } from "../api/services";
import { Spinner, ErrorState, Badge, SectionHeading, StatCard } from "../components/Common";
import DatasetTabs from "../components/DatasetTabs";
import AutoPilotPanel from "../components/AutoPilotPanel";

export default function DatasetOverview() {
  const { id } = useParams();
  const [dataset, setDataset] = useState(null);
  const [preview, setPreview] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [autoPilotOpen, setAutoPilotOpen] = useState(false);

  const load = () => {
    setLoading(true);
    Promise.all([getDataset(id), previewDataset(id, 15)])
      .then(([ds, prev]) => {
        setDataset(ds);
        setPreview(prev);
      })
      .catch(() => setError("Could not load this dataset."))
      .finally(() => setLoading(false));
  };

  useEffect(load, [id]);

  if (loading) return <Spinner label="Loading dataset..." />;
  if (error) return <ErrorState message={error} />;

  return (
    <div>
      <DatasetTabs datasetName={dataset?.name} />

      {/* AI AutoPilot CTA */}
      <div className="animate-fade-up relative mb-6 overflow-hidden rounded-2xl bg-gradient-to-br from-slate-900 via-brand-900 to-slate-900 px-5 py-5 sm:px-6">
        <div className="pointer-events-none absolute -right-8 -top-8 h-40 w-40 rounded-full bg-teal-500/20 blur-3xl" />
        <div className="relative flex flex-col items-start gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3.5">
            <div className="animate-pulse-ring flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-violet-500 to-teal-400">
              <Wand2 className="h-5 w-5 text-white" />
            </div>
            <div>
              <p className="font-bold text-white">Run AI AutoPilot</p>
              <p className="mt-0.5 max-w-md text-sm text-slate-300">
                One click: cleans this dataset, computes statistics &amp; insights, and trains &amp; compares ML models automatically.
              </p>
            </div>
          </div>
          <button onClick={() => setAutoPilotOpen(true)} className="btn-ai w-full shrink-0 sm:w-auto">
            <Zap className="h-4 w-4" /> Run AutoPilot
          </button>
        </div>
      </div>

      <div className="mb-6 grid grid-cols-2 gap-4 sm:grid-cols-4">
        <StatCard label="Rows" value={dataset.n_rows} />
        <StatCard label="Columns" value={dataset.n_columns} />
        <StatCard label="Missing Values" value={dataset.missing_values} tone="rose" />
        <StatCard label="Duplicates" value={dataset.duplicate_rows} tone="amber" />
      </div>

      <div className="mb-6 grid grid-cols-2 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Link to={`/app/datasets/${id}/clean`} className="card card-hover flex items-center gap-3 p-4">
          <Wrench className="h-5 w-5 shrink-0 text-brand-600" />
          <span className="text-sm font-semibold text-slate-800">Clean Dataset</span>
        </Link>
        <Link to={`/app/datasets/${id}/visualize`} className="card card-hover flex items-center gap-3 p-4">
          <BarChart3 className="h-5 w-5 shrink-0 text-brand-600" />
          <span className="text-sm font-semibold text-slate-800">Visualize</span>
        </Link>
        <Link to={`/app/datasets/${id}/insights`} className="card card-hover flex items-center gap-3 p-4">
          <Sparkles className="h-5 w-5 shrink-0 text-brand-600" />
          <span className="text-sm font-semibold text-slate-800">AI Insights</span>
        </Link>
        <Link to={`/app/datasets/${id}/ml`} className="card card-hover flex items-center gap-3 p-4">
          <BrainCircuit className="h-5 w-5 shrink-0 text-brand-600" />
          <span className="text-sm font-semibold text-slate-800">Train ML Model</span>
        </Link>
      </div>

      <div className="card overflow-hidden">
        <div className="px-4 pt-4 sm:px-5">
          <SectionHeading title="Data Preview" subtitle={`Showing first ${preview.rows.length} of ${preview.n_rows} rows`} />
        </div>
        <div className="overflow-x-auto px-1 pb-4">
          <table className="w-full text-left text-sm">
            <thead className="border-y border-slate-200 bg-slate-50 text-xs uppercase text-slate-500">
              <tr>
                {preview.columns.map((c) => (
                  <th key={c} className="whitespace-nowrap px-3 py-2.5">
                    <div>{c}</div>
                    <Badge tone={preview.columns_meta[c]?.inferred_type === "numeric" ? "brand" : "slate"}>
                      {preview.columns_meta[c]?.inferred_type}
                    </Badge>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {preview.rows.map((row, i) => (
                <tr key={i} className="border-b border-slate-100 last:border-0 hover:bg-slate-50/70">
                  {preview.columns.map((c) => (
                    <td key={c} className="whitespace-nowrap px-3 py-2 text-slate-600">
                      {String(row[c])}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <AutoPilotPanel
        datasetId={id}
        open={autoPilotOpen}
        onClose={() => setAutoPilotOpen(false)}
        onComplete={load}
      />
    </div>
  );
}
