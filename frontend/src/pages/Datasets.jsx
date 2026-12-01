import { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import { UploadCloud, FileSpreadsheet, Trash2, Eye, Download, Database } from "lucide-react";
import { listDatasets, uploadDataset, deleteDataset, downloadDataset } from "../api/services";
import { Spinner, ErrorState, EmptyState, SectionHeading, Badge, ProgressBar } from "../components/Common";

export default function Datasets() {
  const [datasets, setDatasets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [dragOver, setDragOver] = useState(false);
  const fileInputRef = useRef(null);
  const navigate = useNavigate();

  const load = () => {
    setLoading(true);
    listDatasets()
      .then(setDatasets)
      .catch(() => setError("Could not load your datasets."))
      .finally(() => setLoading(false));
  };

  useEffect(load, []);

  const handleFiles = async (files) => {
    const file = files?.[0];
    if (!file) return;
    const validExt = [".csv", ".xlsx", ".xls"];
    if (!validExt.some((ext) => file.name.toLowerCase().endsWith(ext))) {
      toast.error("Only CSV and Excel (.xlsx, .xls) files are supported.");
      return;
    }
    if (file.size > 50 * 1024 * 1024) {
      toast.error("File is too large (max 50MB).");
      return;
    }
    setUploading(true);
    setProgress(0);
    try {
      const ds = await uploadDataset(file, setProgress);
      toast.success("Dataset uploaded and analyzed!");
      setDatasets((prev) => [ds, ...prev]);
      navigate(`/app/datasets/${ds.id}`);
    } catch (err) {
      toast.error(err.response?.data?.detail || "Upload failed. Please check the file format.");
    } finally {
      setUploading(false);
    }
  };

  const handleDelete = async (id, name) => {
    if (!window.confirm(`Delete dataset "${name}"? This cannot be undone.`)) return;
    try {
      await deleteDataset(id);
      setDatasets((prev) => prev.filter((d) => d.id !== id));
      toast.success("Dataset deleted.");
    } catch {
      toast.error("Failed to delete dataset.");
    }
  };

  return (
    <div className="space-y-6">
      <SectionHeading title="Dataset Management" subtitle="Upload, preview and manage your datasets" />

      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDragOver(true);
        }}
        onDragLeave={() => setDragOver(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragOver(false);
          handleFiles(e.dataTransfer.files);
        }}
        onClick={() => fileInputRef.current?.click()}
        className={`relative flex cursor-pointer flex-col items-center justify-center gap-3 overflow-hidden rounded-xl border-2 border-dashed p-8 text-center transition-all duration-200 sm:p-10 ${
          dragOver
            ? "border-brand-500 bg-brand-50 scale-[1.01]"
            : "border-slate-200 bg-gradient-to-br from-white to-slate-50 hover:border-brand-300 hover:bg-brand-50/30"
        }`}
      >
        <input
          ref={fileInputRef}
          type="file"
          accept=".csv,.xlsx,.xls"
          className="hidden"
          onChange={(e) => handleFiles(e.target.files)}
        />
        <div className={`flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-brand-100 to-violet-100 transition-transform duration-300 ${dragOver ? "scale-110" : ""}`}>
          <UploadCloud className="h-7 w-7 text-brand-600" />
        </div>
        <div>
          <p className="font-semibold text-slate-800">Drag &amp; drop your CSV or Excel file here</p>
          <p className="text-sm text-slate-500">or click to browse — max 50MB</p>
        </div>
        {uploading && (
          <div className="w-full max-w-xs">
            <ProgressBar value={progress} />
            <p className="mt-1 text-xs text-slate-500">Uploading & analyzing… {progress}%</p>
          </div>
        )}
      </div>

      {loading ? (
        <Spinner label="Loading datasets..." />
      ) : error ? (
        <ErrorState message={error} />
      ) : datasets.length === 0 ? (
        <EmptyState icon={Database} title="No datasets uploaded" description="Upload a CSV or Excel file above to get started." />
      ) : (
        <div className="card overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
              <tr>
                <th className="px-4 py-3">Name</th>
                <th className="px-4 py-3">Rows × Cols</th>
                <th className="px-4 py-3">Missing</th>
                <th className="px-4 py-3">Duplicates</th>
                <th className="px-4 py-3">Quality</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {datasets.map((d) => (
                <tr key={d.id} className="border-b border-slate-100 last:border-0 transition-colors duration-150 hover:bg-slate-50/60">
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2">
                      <FileSpreadsheet className="h-4 w-4 text-brand-500" />
                      <span className="font-medium text-slate-800">{d.name}</span>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-slate-600">
                    {d.n_rows} × {d.n_columns}
                  </td>
                  <td className="px-4 py-3 text-slate-600">{d.missing_values}</td>
                  <td className="px-4 py-3 text-slate-600">{d.duplicate_rows}</td>
                  <td className="px-4 py-3">
                    <Badge tone={d.data_quality_score >= 80 ? "green" : d.data_quality_score >= 50 ? "amber" : "rose"}>
                      {d.data_quality_score}/100
                    </Badge>
                  </td>
                  <td className="px-4 py-3">
                    <Badge tone={d.status === "cleaned" ? "green" : "slate"}>{d.status}</Badge>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center justify-end gap-1">
                      <Link to={`/app/datasets/${d.id}`} className="rounded-lg p-2 text-slate-500 hover:bg-slate-100" title="View">
                        <Eye className="h-4 w-4" />
                      </Link>
                      <button
                        onClick={() => downloadDataset(d.id, d.original_filename).catch(() => toast.error("Download failed."))}
                        className="rounded-lg p-2 text-slate-500 hover:bg-slate-100"
                        title="Download"
                      >
                        <Download className="h-4 w-4" />
                      </button>
                      <button
                        onClick={() => handleDelete(d.id, d.name)}
                        className="rounded-lg p-2 text-rose-500 hover:bg-rose-50"
                        title="Delete"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
