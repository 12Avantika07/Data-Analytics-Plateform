import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { X, Wand2, Loader2, CheckCircle2, Sparkles, TrendingUp, BrainCircuit, ArrowRight } from "lucide-react";
import toast from "react-hot-toast";
import { runAutoPilot } from "../api/services";

const STEP_DEFS = [
  { key: "cleaning", label: "Cleaning dataset", icon: Sparkles },
  { key: "statistics", label: "Computing statistics & correlations", icon: TrendingUp },
  { key: "insights", label: "Generating AI insights", icon: Sparkles },
  { key: "ml_training", label: "Training & comparing ML models", icon: BrainCircuit },
];

export default function AutoPilotPanel({ datasetId, open, onClose, onComplete }) {
  const [activeStep, setActiveStep] = useState(-1);
  const [result, setResult] = useState(null);
  const [error, setError] = useState("");
  const [running, setRunning] = useState(false);

  useEffect(() => {
    if (!open) return;
    setResult(null);
    setError("");
    setRunning(true);
    setActiveStep(0);

    // Progressive visual reveal of steps while the single automation request is in flight.
    const timers = STEP_DEFS.map((_, i) => setTimeout(() => setActiveStep(i), i * 650));

    runAutoPilot(datasetId, {})
      .then((data) => {
        setActiveStep(STEP_DEFS.length);
        setResult(data);
        onComplete?.(data);
      })
      .catch((err) => {
        setError(err?.response?.data?.detail || "AutoPilot run failed. Please try again.");
        toast.error("AutoPilot run failed");
      })
      .finally(() => {
        timers.forEach(clearTimeout);
        setRunning(false);
      });

    return () => timers.forEach(clearTimeout);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, datasetId]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-sm">
      <div className="animate-pop max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-100 bg-gradient-to-r from-slate-900 via-brand-900 to-slate-900 px-6 py-5">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-gradient-to-br from-violet-500 to-teal-400">
              <Wand2 className="h-5 w-5 text-white" />
            </div>
            <div>
              <p className="font-bold text-white">AI AutoPilot</p>
              <p className="text-xs text-slate-300">Clean → Analyze → Train, fully automated</p>
            </div>
          </div>
          <button onClick={onClose} className="rounded-lg p-1.5 text-slate-300 hover:bg-white/10">
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="p-6">
          {/* Step progress */}
          <div className="mb-6 space-y-3">
            {STEP_DEFS.map((step, i) => {
              const done = result ? true : i < activeStep;
              const current = !result && i === activeStep && running;
              const Icon = step.icon;
              return (
                <div
                  key={step.key}
                  className={`flex items-center gap-3 rounded-lg border px-3.5 py-2.5 transition-all duration-300 ${
                    done ? "border-emerald-200 bg-emerald-50" : current ? "border-brand-200 bg-brand-50" : "border-slate-100 bg-slate-50"
                  }`}
                >
                  {done ? (
                    <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600" />
                  ) : current ? (
                    <Loader2 className="h-5 w-5 shrink-0 animate-spin text-brand-600" />
                  ) : (
                    <Icon className="h-5 w-5 shrink-0 text-slate-300" />
                  )}
                  <span className={`text-sm font-medium ${done ? "text-emerald-800" : current ? "text-brand-800" : "text-slate-400"}`}>
                    {step.label}
                  </span>
                </div>
              );
            })}
          </div>

          {error && (
            <div className="rounded-lg border border-rose-200 bg-rose-50 p-4 text-sm font-medium text-rose-700">{error}</div>
          )}

          {result && (
            <div className="animate-fade-in space-y-5">
              {/* Quality score + best model */}
              <div className="grid grid-cols-2 gap-3">
                <div className="rounded-xl bg-gradient-to-br from-slate-900 to-brand-900 p-4 text-white">
                  <p className="text-2xl font-extrabold text-teal-300">{Math.round(result.data_quality_score ?? 0)}<span className="text-sm text-slate-300">/100</span></p>
                  <p className="mt-0.5 text-xs text-slate-300">Data Quality Score</p>
                </div>
                {result.model ? (
                  <div className="rounded-xl bg-gradient-to-br from-slate-900 to-violet-900 p-4 text-white">
                    <p className="truncate text-sm font-bold text-white">{result.model.best_model_name}</p>
                    <p className="mt-0.5 text-xs text-slate-300 capitalize">{result.model.problem_type} · target: {result.model.target_column}</p>
                  </div>
                ) : (
                  <div className="flex items-center rounded-xl border border-dashed border-slate-200 p-4 text-xs text-slate-400">
                    Not enough suitable data to auto-train a model
                  </div>
                )}
              </div>

              {/* Top insights */}
              {result.insights?.length > 0 && (
                <div>
                  <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-500">Top Insights</p>
                  <ul className="space-y-2">
                    {result.insights.slice(0, 3).map((ins, i) => (
                      <li key={i} className="rounded-lg bg-slate-50 px-3.5 py-2.5 text-sm text-slate-700">
                        {typeof ins === "string" ? ins : ins.message || JSON.stringify(ins)}
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              <div className="flex flex-col gap-2 pt-1 sm:flex-row">
                <Link to={`/app/datasets/${datasetId}/insights`} onClick={onClose} className="btn-secondary flex-1">
                  View Full Insights
                </Link>
                {result.model && (
                  <Link to="/app/models" onClick={onClose} className="btn-primary flex-1">
                    View Model <ArrowRight className="h-4 w-4" />
                  </Link>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
