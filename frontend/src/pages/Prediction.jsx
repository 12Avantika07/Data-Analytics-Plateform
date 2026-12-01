import { useEffect, useRef, useState } from "react";
import { useParams } from "react-router-dom";
import toast from "react-hot-toast";
import { Target, Sparkles, UploadCloud } from "lucide-react";
import { getModel, predict, batchPredict } from "../api/services";
import { Spinner, ErrorState, SectionHeading, Badge } from "../components/Common";

export default function Prediction() {
  const { id } = useParams();
  const [model, setModel] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [form, setForm] = useState({});
  const [predicting, setPredicting] = useState(false);
  const [result, setResult] = useState(null);
  const [batchResult, setBatchResult] = useState(null);
  const [batchLoading, setBatchLoading] = useState(false);
  const fileInputRef = useRef(null);

  useEffect(() => {
    getModel(id)
      .then((m) => {
        setModel(m);
        const initial = {};
        m.feature_columns.forEach((c) => (initial[c] = ""));
        setForm(initial);
      })
      .catch(() => setError("Could not load this model."))
      .finally(() => setLoading(false));
  }, [id]);

  const handlePredict = async () => {
    setPredicting(true);
    setResult(null);
    try {
      const inputData = {};
      Object.entries(form).forEach(([k, v]) => {
        const num = Number(v);
        inputData[k] = v !== "" && !isNaN(num) ? num : v;
      });
      const res = await predict({ model_id: Number(id), input_data: inputData });
      setResult(res);
    } catch (err) {
      toast.error(err.response?.data?.detail || "Prediction failed. Check your input values.");
    } finally {
      setPredicting(false);
    }
  };

  const handleBatchFile = async (files) => {
    const file = files?.[0];
    if (!file) return;
    setBatchLoading(true);
    setBatchResult(null);
    try {
      const res = await batchPredict(id, file);
      setBatchResult(res);
      toast.success(`Predicted ${res.count} rows.`);
    } catch (err) {
      toast.error(err.response?.data?.detail || "Batch prediction failed.");
    } finally {
      setBatchLoading(false);
    }
  };

  if (loading) return <Spinner label="Loading model..." />;
  if (error) return <ErrorState message={error} />;

  return (
    <div className="space-y-6">
      <SectionHeading
        title={`Prediction — ${model.best_model_name}`}
        subtitle={`Problem type: ${model.problem_type} · Target: ${model.target_column}`}
      />

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <div className="card space-y-4 p-5">
          <SectionHeading title="Single Prediction" subtitle="Enter feature values manually" />
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {model.feature_columns.map((col) => (
              <div key={col}>
                <label className="label-text">{col}</label>
                <input
                  className="input-field"
                  placeholder={`Value for ${col}`}
                  value={form[col] ?? ""}
                  onChange={(e) => setForm({ ...form, [col]: e.target.value })}
                />
              </div>
            ))}
          </div>
          <button onClick={handlePredict} disabled={predicting} className="btn-primary w-full">
            <Target className="h-4 w-4" /> {predicting ? "Predicting..." : "Predict"}
          </button>

          {result && (
            <div className="rounded-lg border border-emerald-200 bg-emerald-50/50 p-4">
              <div className="mb-2 flex items-center gap-2 text-emerald-700">
                <Sparkles className="h-4 w-4" />
                <p className="font-semibold">Prediction Result</p>
              </div>
              {"prediction" in (result.result || {}) && (
                <p className="text-2xl font-bold text-slate-900">{JSON.stringify(result.result.prediction)}</p>
              )}
              {"confidence" in (result.result || {}) && (
                <p className="text-sm text-slate-600">Confidence: {(result.result.confidence * 100).toFixed(1)}%</p>
              )}
              {"cluster" in (result.result || {}) && (
                <p className="text-2xl font-bold text-slate-900">Cluster {result.result.cluster}</p>
              )}
              <p className="mt-2 text-xs text-slate-500">Model used: {result.model_used}</p>
            </div>
          )}
        </div>

        <div className="card space-y-4 p-5">
          <SectionHeading title="Batch Prediction" subtitle="Upload a CSV of rows to predict at once" />
          <div
            onClick={() => fileInputRef.current?.click()}
            className="flex cursor-pointer flex-col items-center gap-2 rounded-lg border-2 border-dashed border-slate-200 p-8 text-center hover:border-brand-300"
          >
            <input ref={fileInputRef} type="file" accept=".csv,.xlsx,.xls" className="hidden" onChange={(e) => handleBatchFile(e.target.files)} />
            <UploadCloud className="h-8 w-8 text-brand-500" />
            <p className="text-sm text-slate-600">Click to upload a CSV/Excel file with the same feature columns</p>
          </div>
          {batchLoading && <Spinner label="Running batch predictions..." />}
          {batchResult && (
            <div className="max-h-80 overflow-auto rounded-lg border border-slate-100">
              <table className="w-full text-left text-xs">
                <thead className="sticky top-0 border-b border-slate-200 bg-slate-50">
                  <tr>
                    {model.feature_columns.map((c) => (
                      <th key={c} className="px-2 py-2">
                        {c}
                      </th>
                    ))}
                    <th className="px-2 py-2">Prediction</th>
                  </tr>
                </thead>
                <tbody>
                  {batchResult.results.map((row, i) => (
                    <tr key={i} className="border-b border-slate-50">
                      {model.feature_columns.map((c) => (
                        <td key={c} className="px-2 py-1.5">
                          {String(row[c])}
                        </td>
                      ))}
                      <td className="px-2 py-1.5 font-semibold text-brand-700">
                        {row.error ? <Badge tone="rose">{row.error}</Badge> : JSON.stringify(row.prediction_result)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
