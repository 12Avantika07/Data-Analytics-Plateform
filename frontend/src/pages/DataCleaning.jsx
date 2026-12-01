import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import toast from "react-hot-toast";
import { Wrench, CheckCircle2 } from "lucide-react";
import { getDataset, profileDataset, cleanDataset } from "../api/services";
import { Spinner, ErrorState, SectionHeading, StatCard, Badge } from "../components/Common";
import DatasetTabs from "../components/DatasetTabs";

const initialOptions = {
  remove_missing_rows: false,
  fill_numeric_strategy: "mean",
  fill_categorical_strategy: "mode",
  remove_duplicates: true,
  treat_outliers: false,
  drop_empty_columns: true,
  drop_constant_columns: true,
};

export default function DataCleaning() {
  const { id } = useParams();
  const [dataset, setDataset] = useState(null);
  const [profile, setProfile] = useState(null);
  const [options, setOptions] = useState(initialOptions);
  const [loading, setLoading] = useState(true);
  const [cleaning, setCleaning] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState("");

  const load = () => {
    setLoading(true);
    Promise.all([getDataset(id), profileDataset(id)])
      .then(([ds, prof]) => {
        setDataset(ds);
        setProfile(prof);
      })
      .catch(() => setError("Could not load dataset profile."))
      .finally(() => setLoading(false));
  };

  useEffect(load, [id]);

  const handleClean = async () => {
    setCleaning(true);
    try {
      const res = await cleanDataset(id, options);
      setResult(res);
      setDataset(res.dataset);
      toast.success("Dataset cleaned successfully!");
      const prof = await profileDataset(id);
      setProfile(prof);
    } catch (err) {
      toast.error(err.response?.data?.detail || "Cleaning failed.");
    } finally {
      setCleaning(false);
    }
  };

  if (loading) return <Spinner label="Analyzing dataset quality..." />;
  if (error) return <ErrorState message={error} />;

  const missingCols = Object.entries(profile.missing_by_column || {});
  const outlierCols = Object.entries(profile.outliers_by_column || {});

  return (
    <div>
      <DatasetTabs datasetName={dataset?.name} />

      <div className="mb-6 grid grid-cols-2 gap-4 sm:grid-cols-4">
        <StatCard label="Data Quality Score" value={profile.data_quality_score} suffix="/100" tone="green" />
        <StatCard label="Missing Values" value={profile.missing_values_total} tone="rose" />
        <StatCard label="Duplicate Rows" value={profile.duplicate_rows} tone="amber" />
        <StatCard label="Constant Columns" value={profile.constant_columns.length} tone="brand" />
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        <div className="card p-5 lg:col-span-1">
          <SectionHeading title="Cleaning Options" />
          <div className="space-y-4">
            <label className="flex items-center justify-between text-sm">
              <span>Remove rows with missing values</span>
              <input
                type="checkbox"
                checked={options.remove_missing_rows}
                onChange={(e) => setOptions({ ...options, remove_missing_rows: e.target.checked })}
              />
            </label>
            <div>
              <label className="label-text">Fill numeric missing values</label>
              <select
                className="input-field"
                value={options.fill_numeric_strategy || ""}
                onChange={(e) => setOptions({ ...options, fill_numeric_strategy: e.target.value || null })}
              >
                <option value="">Don't fill</option>
                <option value="mean">Mean</option>
                <option value="median">Median</option>
              </select>
            </div>
            <div>
              <label className="label-text">Fill categorical missing values</label>
              <select
                className="input-field"
                value={options.fill_categorical_strategy || ""}
                onChange={(e) => setOptions({ ...options, fill_categorical_strategy: e.target.value || null })}
              >
                <option value="">Don't fill</option>
                <option value="mode">Mode (most frequent)</option>
              </select>
            </div>
            <label className="flex items-center justify-between text-sm">
              <span>Remove duplicate rows</span>
              <input
                type="checkbox"
                checked={options.remove_duplicates}
                onChange={(e) => setOptions({ ...options, remove_duplicates: e.target.checked })}
              />
            </label>
            <label className="flex items-center justify-between text-sm">
              <span>Treat outliers (cap via IQR)</span>
              <input
                type="checkbox"
                checked={options.treat_outliers}
                onChange={(e) => setOptions({ ...options, treat_outliers: e.target.checked })}
              />
            </label>
            <label className="flex items-center justify-between text-sm">
              <span>Drop empty columns</span>
              <input
                type="checkbox"
                checked={options.drop_empty_columns}
                onChange={(e) => setOptions({ ...options, drop_empty_columns: e.target.checked })}
              />
            </label>
            <label className="flex items-center justify-between text-sm">
              <span>Drop constant columns</span>
              <input
                type="checkbox"
                checked={options.drop_constant_columns}
                onChange={(e) => setOptions({ ...options, drop_constant_columns: e.target.checked })}
              />
            </label>
            <button onClick={handleClean} disabled={cleaning} className="btn-primary w-full">
              <Wrench className="h-4 w-4" /> {cleaning ? "Cleaning..." : "Apply Cleaning"}
            </button>
          </div>
        </div>

        <div className="space-y-5 lg:col-span-2">
          <div className="card p-5">
            <SectionHeading title="Detected Issues" />
            <div className="space-y-3 text-sm">
              <div>
                <p className="mb-1 font-medium text-slate-700">Missing values by column</p>
                {missingCols.length === 0 ? (
                  <p className="text-slate-400">No missing values detected.</p>
                ) : (
                  <div className="flex flex-wrap gap-2">
                    {missingCols.map(([c, v]) => (
                      <Badge key={c} tone="rose">
                        {c}: {v}
                      </Badge>
                    ))}
                  </div>
                )}
              </div>
              <div>
                <p className="mb-1 font-medium text-slate-700">Outliers by column (IQR method)</p>
                {outlierCols.length === 0 ? (
                  <p className="text-slate-400">No significant outliers detected.</p>
                ) : (
                  <div className="flex flex-wrap gap-2">
                    {outlierCols.map(([c, v]) => (
                      <Badge key={c} tone="amber">
                        {c}: {v}
                      </Badge>
                    ))}
                  </div>
                )}
              </div>
              <div>
                <p className="mb-1 font-medium text-slate-700">Constant / empty columns</p>
                {profile.constant_columns.length === 0 && profile.empty_columns.length === 0 ? (
                  <p className="text-slate-400">None detected.</p>
                ) : (
                  <div className="flex flex-wrap gap-2">
                    {[...profile.constant_columns, ...profile.empty_columns].map((c) => (
                      <Badge key={c} tone="brand">
                        {c}
                      </Badge>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>

          {result && (
            <div className="card border-emerald-200 bg-emerald-50/40 p-5">
              <div className="mb-3 flex items-center gap-2 text-emerald-700">
                <CheckCircle2 className="h-5 w-5" />
                <h3 className="font-semibold">Before vs After Cleaning</h3>
              </div>
              <div className="grid grid-cols-2 gap-4 text-sm sm:grid-cols-4">
                <MetricCompare label="Rows" before={result.cleaning_report.before.n_rows} after={result.cleaning_report.after.n_rows} />
                <MetricCompare
                  label="Missing Values"
                  before={result.cleaning_report.before.missing_values_total}
                  after={result.cleaning_report.after.missing_values_total}
                  lowerBetter
                />
                <MetricCompare
                  label="Duplicates"
                  before={result.cleaning_report.before.duplicate_rows}
                  after={result.cleaning_report.after.duplicate_rows}
                  lowerBetter
                />
                <MetricCompare
                  label="Quality Score"
                  before={result.cleaning_report.before.data_quality_score}
                  after={result.cleaning_report.after.data_quality_score}
                />
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function MetricCompare({ label, before, after, lowerBetter }) {
  const improved = lowerBetter ? after <= before : after >= before;
  return (
    <div className="rounded-lg bg-white p-3 text-center shadow-sm">
      <p className="text-xs text-slate-500">{label}</p>
      <p className="text-sm text-slate-400 line-through">{before}</p>
      <p className={`text-lg font-bold ${improved ? "text-emerald-600" : "text-slate-800"}`}>{after}</p>
    </div>
  );
}
