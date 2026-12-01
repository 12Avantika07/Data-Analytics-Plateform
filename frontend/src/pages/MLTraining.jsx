import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import { BrainCircuit, ArrowRight } from "lucide-react";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";
import { getDataset, previewDataset, trainModel } from "../api/services";
import { Spinner, ErrorState, SectionHeading, Badge } from "../components/Common";
import DatasetTabs from "../components/DatasetTabs";

export default function MLTraining() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [dataset, setDataset] = useState(null);
  const [columns, setColumns] = useState([]);
  const [loading, setLoading] = useState(true);
  const [training, setTraining] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState(null);

  const [problemType, setProblemType] = useState("auto");
  const [targetColumn, setTargetColumn] = useState("");
  const [nClusters, setNClusters] = useState(3);

  useEffect(() => {
    setLoading(true);
    Promise.all([getDataset(id), previewDataset(id, 5)])
      .then(([ds, prev]) => {
        setDataset(ds);
        setColumns(prev.columns);
        setTargetColumn(prev.columns[prev.columns.length - 1]);
      })
      .catch(() => setError("Could not load dataset."))
      .finally(() => setLoading(false));
  }, [id]);

  const handleTrain = async () => {
    if (problemType !== "clustering" && !targetColumn) {
      toast.error("Please select a target column.");
      return;
    }
    setTraining(true);
    setResult(null);
    try {
      const payload = {
        dataset_id: Number(id),
        problem_type: problemType === "auto" ? null : problemType,
        target_column: problemType === "clustering" ? null : targetColumn,
        n_clusters: problemType === "clustering" ? Number(nClusters) : null,
      };
      const res = await trainModel(payload);
      setResult(res);
      toast.success(`Model trained! Best: ${res.best_model_name}`);
    } catch (err) {
      toast.error(err.response?.data?.detail || "Training failed. Check dataset size and target column.");
    } finally {
      setTraining(false);
    }
  };

  if (loading) return <Spinner label="Loading dataset..." />;
  if (error) return <ErrorState message={error} />;

  const comparisonRows = result
    ? Object.entries(result.all_models_comparison).map(([name, m]) => ({ name, ...m }))
    : [];
  const isRegression = result?.problem_type === "regression";
  const isClassification = result?.problem_type === "classification";
  const isClustering = result?.problem_type === "clustering";

  const featureImportanceData = result
    ? Object.entries(result.feature_importance || {})
        .sort((a, b) => b[1] - a[1])
        .map(([name, value]) => ({ name, value: Number((value * 100).toFixed(2)) }))
    : [];

  return (
    <div className="space-y-6">
      <DatasetTabs datasetName={dataset?.name} />

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        <div className="card space-y-4 p-5">
          <SectionHeading title="Train a Model" subtitle="AutoML: multiple models are trained and compared automatically" />
          <div>
            <label className="label-text">Problem Type</label>
            <select className="input-field" value={problemType} onChange={(e) => setProblemType(e.target.value)}>
              <option value="auto">Auto-detect</option>
              <option value="regression">Regression</option>
              <option value="classification">Classification</option>
              <option value="clustering">Clustering (K-Means)</option>
            </select>
          </div>
          {problemType !== "clustering" ? (
            <div>
              <label className="label-text">Target Column</label>
              <select className="input-field" value={targetColumn} onChange={(e) => setTargetColumn(e.target.value)}>
                {columns.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
          ) : (
            <div>
              <label className="label-text">Number of Clusters</label>
              <input
                type="number"
                min={2}
                max={10}
                className="input-field"
                value={nClusters}
                onChange={(e) => setNClusters(e.target.value)}
              />
            </div>
          )}
          <button onClick={handleTrain} disabled={training} className="btn-primary w-full">
            <BrainCircuit className="h-4 w-4" /> {training ? "Training models..." : "Train & Compare Models"}
          </button>
          <p className="text-xs text-slate-400">
            Regression: Linear Regression, Random Forest, Decision Tree. Classification: Logistic Regression, Decision Tree,
            Random Forest, KNN. The best performing model is automatically selected.
          </p>
        </div>

        <div className="space-y-5 lg:col-span-2">
          {training && <Spinner label="Training and evaluating models..." />}

          {result && !training && (
            <>
              <div className="card p-5">
                <SectionHeading
                  title="Best Model"
                  actions={<Badge tone="green">{result.best_model_name}</Badge>}
                />
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                  {isRegression &&
                    ["MAE", "MSE", "RMSE", "R2"].map((k) => (
                      <MetricBox key={k} label={k} value={result.metrics[k]} />
                    ))}
                  {isClassification &&
                    ["Accuracy", "Precision", "Recall", "F1"].map((k) => (
                      <MetricBox key={k} label={k} value={result.metrics[k]} />
                    ))}
                  {isClustering && (
                    <>
                      <MetricBox label="Silhouette Score" value={result.metrics.SilhouetteScore} />
                      <MetricBox label="Num Clusters" value={result.metrics.NumClusters} />
                    </>
                  )}
                </div>
                {isClustering && result.metrics.ClusterDistribution && (
                  <div className="mt-4">
                    <p className="mb-2 text-sm font-medium text-slate-700">Cluster Distribution</p>
                    <div className="flex flex-wrap gap-2">
                      {Object.entries(result.metrics.ClusterDistribution).map(([c, n]) => (
                        <Badge key={c} tone="brand">
                          Cluster {c}: {n} points
                        </Badge>
                      ))}
                    </div>
                  </div>
                )}
                {isClassification && result.metrics.ConfusionMatrix && (
                  <div className="mt-4">
                    <p className="mb-2 text-sm font-medium text-slate-700">Confusion Matrix</p>
                    <div className="inline-block overflow-x-auto rounded-lg border border-slate-200">
                      <table className="text-xs">
                        <tbody>
                          {result.metrics.ConfusionMatrix.map((row, i) => (
                            <tr key={i}>
                              {row.map((v, j) => (
                                <td key={j} className="border border-slate-100 px-3 py-2 text-center">
                                  {v}
                                </td>
                              ))}
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}
                <button
                  onClick={() => navigate(`/app/models/${result.id}`)}
                  className="btn-primary mt-4 w-full sm:w-auto"
                >
                  Go to Prediction Interface <ArrowRight className="h-4 w-4" />
                </button>
              </div>

              {!isClustering && (
                <div className="card overflow-x-auto p-5">
                  <SectionHeading title="Model Comparison" />
                  <table className="w-full text-left text-sm">
                    <thead className="border-b border-slate-200 text-xs uppercase text-slate-500">
                      <tr>
                        <th className="px-3 py-2">Model</th>
                        {Object.keys(comparisonRows[0] || {})
                          .filter((k) => k !== "name" && k !== "ConfusionMatrix")
                          .map((k) => (
                            <th key={k} className="px-3 py-2">
                              {k}
                            </th>
                          ))}
                      </tr>
                    </thead>
                    <tbody>
                      {comparisonRows.map((row) => (
                        <tr
                          key={row.name}
                          className={`border-b border-slate-100 last:border-0 ${
                            row.name === result.best_model_name ? "bg-emerald-50/60" : ""
                          }`}
                        >
                          <td className="px-3 py-2 font-medium text-slate-800">
                            {row.name}
                            {row.name === result.best_model_name && <Badge tone="green">Best</Badge>}
                          </td>
                          {Object.entries(row)
                            .filter(([k]) => k !== "name" && k !== "ConfusionMatrix")
                            .map(([k, v]) => (
                              <td key={k} className="px-3 py-2">
                                {typeof v === "number" ? v : JSON.stringify(v)}
                              </td>
                            ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              {featureImportanceData.length > 0 && (
                <div className="card p-5">
                  <SectionHeading title="Feature Importance" subtitle="Relative contribution of each feature (%)" />
                  <ResponsiveContainer width="100%" height={Math.max(200, featureImportanceData.length * 36)}>
                    <BarChart data={featureImportanceData} layout="vertical" margin={{ left: 20 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                      <XAxis type="number" tick={{ fontSize: 11 }} />
                      <YAxis type="category" dataKey="name" tick={{ fontSize: 11 }} width={110} />
                      <Tooltip />
                      <Bar dataKey="value" fill="#3563ff" radius={[0, 4, 4, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              )}
            </>
          )}

          {!result && !training && (
            <div className="card flex flex-col items-center justify-center gap-2 py-16 text-center text-slate-400">
              <BrainCircuit className="h-10 w-10" />
              <p className="text-sm">Configure and train a model to see results here.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function MetricBox({ label, value }) {
  return (
    <div className="rounded-lg bg-slate-50 p-3 text-center">
      <p className="text-xs text-slate-500">{label}</p>
      <p className="text-lg font-bold text-slate-800">{typeof value === "number" ? value : "-"}</p>
    </div>
  );
}
