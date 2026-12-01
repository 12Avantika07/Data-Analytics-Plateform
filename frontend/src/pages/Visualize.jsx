import { useEffect, useState, useCallback } from "react";
import { useParams } from "react-router-dom";
import toast from "react-hot-toast";
import {
  BarChart, Bar, LineChart, Line, AreaChart, Area, ScatterChart, Scatter,
  PieChart, Pie, Cell, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer,
} from "recharts";
import { Wand2, Download } from "lucide-react";
import { getDataset, previewDataset, buildChart, autoVisualize } from "../api/services";
import { Spinner, ErrorState, SectionHeading, Badge } from "../components/Common";
import DatasetTabs from "../components/DatasetTabs";

const CHART_TYPES = ["bar", "line", "area", "scatter", "pie", "histogram", "box", "heatmap"];
const COLORS = ["#3563ff", "#5c8bff", "#8fb2ff", "#22c55e", "#f59e0b", "#ef4444", "#a855f7", "#14b8a6"];

export default function Visualize() {
  const { id } = useParams();
  const [dataset, setDataset] = useState(null);
  const [columns, setColumns] = useState([]);
  const [columnsMeta, setColumnsMeta] = useState({});
  const [suggestions, setSuggestions] = useState(null);
  const [chartType, setChartType] = useState("bar");
  const [xColumn, setXColumn] = useState("");
  const [yColumn, setYColumn] = useState("");
  const [chartData, setChartData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [building, setBuilding] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    setLoading(true);
    Promise.all([getDataset(id), previewDataset(id, 5), autoVisualize(id)])
      .then(([ds, prev, auto]) => {
        setDataset(ds);
        setColumns(prev.columns);
        setColumnsMeta(prev.columns_meta);
        setSuggestions(auto);
        const firstSuggestion = auto.suggested_charts[0];
        if (firstSuggestion) {
          setChartType(firstSuggestion.chart_type);
          setXColumn(firstSuggestion.x_column || "");
          setYColumn(firstSuggestion.y_column || "");
        }
      })
      .catch(() => setError("Could not load dataset for visualization."))
      .finally(() => setLoading(false));
  }, [id]);

  const runChart = useCallback(
    async (type, x, y) => {
      setBuilding(true);
      try {
        const data = await buildChart(id, { chart_type: type, x_column: x || null, y_column: y || null });
        setChartData(data);
      } catch (err) {
        toast.error(err.response?.data?.detail || "Could not build this chart.");
        setChartData(null);
      } finally {
        setBuilding(false);
      }
    },
    [id]
  );

  useEffect(() => {
    if (!loading && chartType) runChart(chartType, xColumn, yColumn);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loading]);

  const handleGenerate = () => runChart(chartType, xColumn, yColumn);

  const handleSuggestion = (s) => {
    setChartType(s.chart_type);
    setXColumn(s.x_column || "");
    setYColumn(s.y_column || "");
    runChart(s.chart_type, s.x_column || "", s.y_column || "");
  };

  const downloadSvg = () => {
    const svg = document.querySelector("#chart-container svg");
    if (!svg) return toast.error("Nothing to download yet.");
    const serializer = new XMLSerializer();
    const source = serializer.serializeToString(svg);
    const blob = new Blob([source], { type: "image/svg+xml" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${dataset?.name || "chart"}_${chartType}.svg`;
    a.click();
    URL.revokeObjectURL(url);
  };

  if (loading) return <Spinner label="Loading columns..." />;
  if (error) return <ErrorState message={error} />;

  const numericCols = columns.filter((c) => columnsMeta[c]?.inferred_type === "numeric");
  const needsX = ["bar", "line", "area", "scatter", "pie", "histogram", "box"].includes(chartType);
  const needsY = ["bar", "line", "area", "scatter"].includes(chartType);

  return (
    <div className="space-y-6">
      <DatasetTabs datasetName={dataset?.name} />

      <div className="card p-5">
        <SectionHeading title="Auto Visualize" subtitle="Suggested charts based on your column types" />
        <div className="flex flex-wrap gap-2">
          {suggestions?.suggested_charts.map((s, i) => (
            <button
              key={i}
              onClick={() => handleSuggestion(s)}
              className="flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-600 hover:border-brand-400 hover:text-brand-700"
            >
              <Wand2 className="h-3.5 w-3.5" /> {s.reason}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-4">
        <div className="card space-y-4 p-5 lg:col-span-1">
          <SectionHeading title="Chart Builder" />
          <div>
            <label className="label-text">Chart Type</label>
            <select className="input-field" value={chartType} onChange={(e) => setChartType(e.target.value)}>
              {CHART_TYPES.map((t) => (
                <option key={t} value={t}>
                  {t[0].toUpperCase() + t.slice(1)}
                </option>
              ))}
            </select>
          </div>
          {needsX && (
            <div>
              <label className="label-text">{chartType === "histogram" || chartType === "box" ? "Column" : "X Axis"}</label>
              <select className="input-field" value={xColumn} onChange={(e) => setXColumn(e.target.value)}>
                <option value="">Select column</option>
                {(chartType === "histogram" || chartType === "box" ? numericCols : columns).map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
          )}
          {needsY && (
            <div>
              <label className="label-text">Y Axis</label>
              <select className="input-field" value={yColumn} onChange={(e) => setYColumn(e.target.value)}>
                <option value="">Select column</option>
                {numericCols.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
          )}
          <button onClick={handleGenerate} disabled={building} className="btn-primary w-full">
            {building ? "Building..." : "Generate Chart"}
          </button>
          <button onClick={downloadSvg} className="btn-secondary w-full">
            <Download className="h-4 w-4" /> Download Chart
          </button>
        </div>

        <div className="card p-5 lg:col-span-3">
          <SectionHeading title="Chart Preview" actions={<Badge tone="brand">{chartType}</Badge>} />
          <div id="chart-container">
            <ChartRenderer chartType={chartType} chartData={chartData} building={building} />
          </div>
        </div>
      </div>
    </div>
  );
}

function ChartRenderer({ chartType, chartData, building }) {
  if (building) return <Spinner label="Rendering chart..." />;
  if (!chartData) return <p className="py-16 text-center text-sm text-slate-400">Select axes and generate a chart.</p>;

  if (chartType === "bar") {
    return (
      <ResponsiveContainer width="100%" height={380}>
        <BarChart data={chartData.data}>
          <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
          <XAxis dataKey="x" tick={{ fontSize: 11 }} />
          <YAxis tick={{ fontSize: 12 }} />
          <Tooltip />
          <Legend />
          <Bar dataKey="y" name={chartData.y_label} fill="#3563ff" radius={[4, 4, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    );
  }
  if (chartType === "line") {
    return (
      <ResponsiveContainer width="100%" height={380}>
        <LineChart data={chartData.data}>
          <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
          <XAxis dataKey="x" tick={{ fontSize: 11 }} />
          <YAxis tick={{ fontSize: 12 }} />
          <Tooltip />
          <Legend />
          <Line type="monotone" dataKey="y" name={chartData.y_label} stroke="#3563ff" strokeWidth={2} dot={false} />
        </LineChart>
      </ResponsiveContainer>
    );
  }
  if (chartType === "area") {
    return (
      <ResponsiveContainer width="100%" height={380}>
        <AreaChart data={chartData.data}>
          <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
          <XAxis dataKey="x" tick={{ fontSize: 11 }} />
          <YAxis tick={{ fontSize: 12 }} />
          <Tooltip />
          <Area type="monotone" dataKey="y" name={chartData.y_label} stroke="#3563ff" fill="#bcd1ff" />
        </AreaChart>
      </ResponsiveContainer>
    );
  }
  if (chartType === "scatter") {
    return (
      <ResponsiveContainer width="100%" height={380}>
        <ScatterChart>
          <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
          <XAxis dataKey="x" name={chartData.x_label} tick={{ fontSize: 11 }} />
          <YAxis dataKey="y" name={chartData.y_label} tick={{ fontSize: 12 }} />
          <Tooltip cursor={{ strokeDasharray: "3 3" }} />
          <Scatter data={chartData.data} fill="#3563ff" />
        </ScatterChart>
      </ResponsiveContainer>
    );
  }
  if (chartType === "pie") {
    return (
      <ResponsiveContainer width="100%" height={380}>
        <PieChart>
          <Pie data={chartData.data} dataKey="value" nameKey="name" outerRadius={130} label>
            {chartData.data.map((_, i) => (
              <Cell key={i} fill={COLORS[i % COLORS.length]} />
            ))}
          </Pie>
          <Tooltip />
          <Legend />
        </PieChart>
      </ResponsiveContainer>
    );
  }
  if (chartType === "histogram") {
    return (
      <ResponsiveContainer width="100%" height={380}>
        <BarChart data={chartData.data}>
          <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
          <XAxis dataKey="bin" tick={{ fontSize: 9 }} angle={-30} textAnchor="end" height={70} />
          <YAxis tick={{ fontSize: 12 }} />
          <Tooltip />
          <Bar dataKey="count" fill="#5c8bff" radius={[3, 3, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    );
  }
  if (chartType === "box") {
    const d = chartData.data;
    return (
      <div className="flex flex-col items-center gap-4 py-10">
        <svg width="220" height="260" viewBox="0 0 220 260">
          {(() => {
            const range = d.max - d.min || 1;
            const y = (v) => 240 - ((v - d.min) / range) * 220;
            return (
              <>
                <line x1="110" y1={y(d.lower_whisker)} x2="110" y2={y(d.q1)} stroke="#334155" strokeWidth="2" />
                <line x1="110" y1={y(d.q3)} x2="110" y2={y(d.upper_whisker)} stroke="#334155" strokeWidth="2" />
                <rect x="60" y={y(d.q3)} width="100" height={y(d.q1) - y(d.q3)} fill="#bcd1ff" stroke="#3563ff" strokeWidth="2" />
                <line x1="60" y1={y(d.median)} x2="160" y2={y(d.median)} stroke="#1c38c4" strokeWidth="3" />
                <line x1="90" y1={y(d.lower_whisker)} x2="130" y2={y(d.lower_whisker)} stroke="#334155" strokeWidth="2" />
                <line x1="90" y1={y(d.upper_whisker)} x2="130" y2={y(d.upper_whisker)} stroke="#334155" strokeWidth="2" />
                {d.outliers.map((o, i) => (
                  <circle key={i} cx="110" cy={y(o)} r="3" fill="#ef4444" />
                ))}
              </>
            );
          })()}
        </svg>
        <div className="grid grid-cols-5 gap-4 text-center text-xs text-slate-500">
          <div><p className="font-semibold text-slate-800">{d.min.toFixed(1)}</p>Min</div>
          <div><p className="font-semibold text-slate-800">{d.q1.toFixed(1)}</p>Q1</div>
          <div><p className="font-semibold text-slate-800">{d.median.toFixed(1)}</p>Median</div>
          <div><p className="font-semibold text-slate-800">{d.q3.toFixed(1)}</p>Q3</div>
          <div><p className="font-semibold text-slate-800">{d.max.toFixed(1)}</p>Max</div>
        </div>
        {d.outliers.length > 0 && <p className="text-xs text-rose-500">{d.outliers.length} outlier(s) detected</p>}
      </div>
    );
  }
  if (chartType === "heatmap") {
    return (
      <div className="overflow-x-auto py-4">
        <table className="text-sm">
          <thead>
            <tr>
              <th></th>
              {chartData.columns.map((c) => (
                <th key={c} className="px-2 py-1 text-xs font-medium text-slate-500">
                  {c}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {chartData.matrix.map((row, i) => (
              <tr key={i}>
                <td className="px-2 py-1 text-xs font-medium text-slate-500">{chartData.columns[i]}</td>
                {row.map((val, j) => (
                  <td key={j} className="px-1 py-1">
                    <div
                      className="flex h-10 w-16 items-center justify-center rounded text-xs font-semibold"
                      style={{ backgroundColor: `rgba(53, 99, 255, ${Math.abs(val)})`, color: Math.abs(val) > 0.5 ? "white" : "#334155" }}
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
    );
  }
  return null;
}
