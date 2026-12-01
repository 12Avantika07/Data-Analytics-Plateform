import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { getDataset, getStatistics, getCorrelation } from "../api/services";
import { Spinner, ErrorState, SectionHeading, Badge } from "../components/Common";
import DatasetTabs from "../components/DatasetTabs";

export default function EDA() {
  const { id } = useParams();
  const [dataset, setDataset] = useState(null);
  const [stats, setStats] = useState(null);
  const [corr, setCorr] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    setLoading(true);
    Promise.all([getDataset(id), getStatistics(id), getCorrelation(id)])
      .then(([ds, s, c]) => {
        setDataset(ds);
        setStats(s);
        setCorr(c);
      })
      .catch(() => setError("Could not compute statistics for this dataset."))
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) return <Spinner label="Computing statistics..." />;
  if (error) return <ErrorState message={error} />;

  const numericCols = Object.keys(stats.numeric_statistics);
  const catCols = Object.keys(stats.categorical_statistics);

  return (
    <div className="space-y-6">
      <DatasetTabs datasetName={dataset?.name} />

      <div className="card overflow-x-auto p-5">
        <SectionHeading title="Numerical Statistics" subtitle={`${numericCols.length} numeric column(s)`} />
        {numericCols.length === 0 ? (
          <p className="text-sm text-slate-400">No numeric columns found in this dataset.</p>
        ) : (
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200 text-xs uppercase text-slate-500">
              <tr>
                <th className="px-3 py-2">Column</th>
                <th className="px-3 py-2">Mean</th>
                <th className="px-3 py-2">Median</th>
                <th className="px-3 py-2">Mode</th>
                <th className="px-3 py-2">Std Dev</th>
                <th className="px-3 py-2">Variance</th>
                <th className="px-3 py-2">Min</th>
                <th className="px-3 py-2">Max</th>
                <th className="px-3 py-2">Q1</th>
                <th className="px-3 py-2">Q3</th>
                <th className="px-3 py-2">Unique</th>
              </tr>
            </thead>
            <tbody>
              {numericCols.map((c) => {
                const s = stats.numeric_statistics[c];
                return (
                  <tr key={c} className="border-b border-slate-100 last:border-0">
                    <td className="px-3 py-2 font-medium text-slate-800">{c}</td>
                    <td className="px-3 py-2">{s.mean.toFixed(2)}</td>
                    <td className="px-3 py-2">{s.median.toFixed(2)}</td>
                    <td className="px-3 py-2">{s.mode?.toFixed(2) ?? "-"}</td>
                    <td className="px-3 py-2">{s.std.toFixed(2)}</td>
                    <td className="px-3 py-2">{s.variance.toFixed(2)}</td>
                    <td className="px-3 py-2">{s.min.toFixed(2)}</td>
                    <td className="px-3 py-2">{s.max.toFixed(2)}</td>
                    <td className="px-3 py-2">{s.q1.toFixed(2)}</td>
                    <td className="px-3 py-2">{s.q3.toFixed(2)}</td>
                    <td className="px-3 py-2">{s.unique_count}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>

      <div className="card p-5">
        <SectionHeading title="Categorical Statistics" subtitle={`${catCols.length} categorical column(s)`} />
        {catCols.length === 0 ? (
          <p className="text-sm text-slate-400">No categorical columns found in this dataset.</p>
        ) : (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {catCols.map((c) => {
              const s = stats.categorical_statistics[c];
              return (
                <div key={c} className="rounded-lg border border-slate-100 p-4">
                  <div className="mb-2 flex items-center justify-between">
                    <p className="font-semibold text-slate-800">{c}</p>
                    <Badge tone="brand">{s.unique_count} unique</Badge>
                  </div>
                  <p className="mb-2 text-xs text-slate-500">
                    Most frequent: <span className="font-medium text-slate-700">{s.mode}</span>
                  </p>
                  <div className="space-y-1">
                    {Object.entries(s.frequency_distribution).map(([val, count]) => (
                      <div key={val} className="flex items-center gap-2 text-xs">
                        <span className="w-24 truncate text-slate-500">{val}</span>
                        <div className="h-2 flex-1 overflow-hidden rounded-full bg-slate-100">
                          <div
                            className="h-full rounded-full bg-brand-500"
                            style={{ width: `${(count / Math.max(...Object.values(s.frequency_distribution))) * 100}%` }}
                          />
                        </div>
                        <span className="w-8 text-right text-slate-500">{count}</span>
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      <div className="card p-5">
        <SectionHeading title="Correlation Matrix" subtitle="Pearson correlation between numeric columns" />
        {corr.matrix.columns.length < 2 ? (
          <p className="text-sm text-slate-400">Need at least two numeric columns to compute correlation.</p>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="text-sm">
                <thead>
                  <tr>
                    <th className="px-2 py-1"></th>
                    {corr.matrix.columns.map((c) => (
                      <th key={c} className="px-2 py-1 text-xs font-medium text-slate-500">
                        {c}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {corr.matrix.matrix.map((row, i) => (
                    <tr key={i}>
                      <td className="px-2 py-1 text-xs font-medium text-slate-500">{corr.matrix.columns[i]}</td>
                      {row.map((val, j) => (
                        <td key={j} className="px-1 py-1">
                          <div
                            className="flex h-10 w-16 items-center justify-center rounded text-xs font-semibold"
                            style={{
                              backgroundColor: `rgba(53, 99, 255, ${Math.abs(val)})`,
                              color: Math.abs(val) > 0.5 ? "white" : "#334155",
                            }}
                          >
                            {val.toFixed(2)}
                          </div>
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {corr.strong_correlations.length > 0 && (
              <div className="mt-4">
                <p className="mb-2 text-sm font-medium text-slate-700">Notable relationships</p>
                <div className="flex flex-wrap gap-2">
                  {corr.strong_correlations.map((p, i) => (
                    <Badge key={i} tone={p.strength === "strong" ? "green" : "amber"}>
                      {p.column_a} ↔ {p.column_b}: {p.correlation} ({p.strength}, {p.direction})
                    </Badge>
                  ))}
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
