import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Target, ArrowRight, BrainCircuit } from "lucide-react";
import { listModels } from "../api/services";
import { Spinner, ErrorState, SectionHeading, EmptyState, Badge } from "../components/Common";

function primaryMetric(model) {
  if (model.problem_type === "regression") return { label: "R²", value: model.metrics?.R2 };
  if (model.problem_type === "classification") return { label: "Accuracy", value: model.metrics?.Accuracy };
  return { label: "Silhouette", value: model.metrics?.SilhouetteScore };
}

export default function ModelComparison() {
  const [models, setModels] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    listModels()
      .then(setModels)
      .catch(() => setError("Could not load trained models."))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <Spinner label="Loading models..." />;
  if (error) return <ErrorState message={error} />;

  if (models.length === 0) {
    return (
      <EmptyState
        icon={BrainCircuit}
        title="No models trained yet"
        description="Open a dataset and train your first machine learning model."
        action={
          <Link to="/app/datasets" className="btn-primary mt-2">
            Go to Datasets
          </Link>
        }
      />
    );
  }

  return (
    <div>
      <SectionHeading title="Model Comparison" subtitle="All machine learning models trained across your datasets" />
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
        {models.map((m) => {
          const metric = primaryMetric(m);
          return (
            <div key={m.id} className="card p-5">
              <div className="mb-3 flex items-center justify-between">
                <Badge tone="brand" className="capitalize">
                  {m.problem_type}
                </Badge>
                <Badge tone={m.status === "trained" ? "green" : "slate"}>{m.status}</Badge>
              </div>
              <h3 className="mb-1 font-semibold text-slate-900">{m.best_model_name}</h3>
              <p className="mb-3 text-xs text-slate-500">Target: {m.target_column}</p>
              <div className="mb-4 flex items-center gap-2">
                <Target className="h-4 w-4 text-brand-600" />
                <span className="text-sm text-slate-600">
                  {metric.label}: <span className="font-bold text-slate-900">{metric.value ?? "-"}</span>
                </span>
              </div>
              <Link to={`/app/models/${m.id}`} className="btn-secondary w-full">
                View & Predict <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          );
        })}
      </div>
    </div>
  );
}
