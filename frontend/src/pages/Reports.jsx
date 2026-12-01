import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import { FileText, Download, PlusCircle } from "lucide-react";
import { listDatasets, listModels, generateReport, listReports, downloadReport } from "../api/services";
import { Spinner, SectionHeading, EmptyState } from "../components/Common";

export default function Reports() {
  const [datasets, setDatasets] = useState([]);
  const [models, setModels] = useState([]);
  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [datasetId, setDatasetId] = useState("");
  const [modelId, setModelId] = useState("");

  const load = () => {
    setLoading(true);
    Promise.all([listDatasets(), listModels(), listReports()])
      .then(([ds, ml, rp]) => {
        setDatasets(ds);
        setModels(ml);
        setReports(rp);
        if (ds.length) setDatasetId(String(ds[0].id));
      })
      .finally(() => setLoading(false));
  };

  useEffect(load, []);

  const handleGenerate = async () => {
    if (!datasetId) {
      toast.error("Select a dataset first.");
      return;
    }
    setGenerating(true);
    try {
      const res = await generateReport(Number(datasetId), modelId ? Number(modelId) : undefined);
      toast.success("Report generated!");
      setReports((r) => [{ id: res.report_id, dataset_id: Number(datasetId), created_at: new Date().toISOString() }, ...r]);
    } catch (err) {
      toast.error(err.response?.data?.detail || "Could not generate report.");
    } finally {
      setGenerating(false);
    }
  };

  if (loading) return <Spinner label="Loading reports..." />;

  const relevantModels = models.filter((m) => String(m.dataset_id) === datasetId);

  return (
    <div className="space-y-6">
      <SectionHeading title="Reports" subtitle="Generate and download complete PDF analysis reports" />

      <div className="card p-5">
        <h3 className="mb-4 text-sm font-semibold text-slate-800">Generate New Report</h3>
        {datasets.length === 0 ? (
          <p className="text-sm text-slate-400">Upload a dataset first to generate a report.</p>
        ) : (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <select className="input-field" value={datasetId} onChange={(e) => { setDatasetId(e.target.value); setModelId(""); }}>
              {datasets.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name}
                </option>
              ))}
            </select>
            <select className="input-field" value={modelId} onChange={(e) => setModelId(e.target.value)}>
              <option value="">No ML model (data report only)</option>
              {relevantModels.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.best_model_name} (#{m.id})
                </option>
              ))}
            </select>
            <button onClick={handleGenerate} disabled={generating} className="btn-primary">
              <PlusCircle className="h-4 w-4" /> {generating ? "Generating..." : "Generate Report"}
            </button>
          </div>
        )}
      </div>

      {reports.length === 0 ? (
        <EmptyState icon={FileText} title="No reports yet" description="Generate your first report using the form above." />
      ) : (
        <div className="card divide-y divide-slate-100">
          {reports.map((r) => {
            const ds = datasets.find((d) => d.id === r.dataset_id);
            return (
              <div key={r.id} className="flex items-center justify-between p-4">
                <div className="flex items-center gap-3">
                  <FileText className="h-5 w-5 text-brand-600" />
                  <div>
                    <p className="text-sm font-medium text-slate-800">Report #{r.id} — {ds?.name || `Dataset ${r.dataset_id}`}</p>
                    <p className="text-xs text-slate-400">{new Date(r.created_at).toLocaleString()}</p>
                  </div>
                </div>
                <button
                  onClick={() => downloadReport(r.id, `report_${r.id}.pdf`).catch(() => toast.error("Download failed."))}
                  className="btn-secondary"
                >
                  <Download className="h-4 w-4" /> Download PDF
                </button>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
