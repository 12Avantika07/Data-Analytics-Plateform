import { NavLink, useParams } from "react-router-dom";

const tabs = [
  { key: "", label: "Overview" },
  { key: "clean", label: "Data Cleaning" },
  { key: "eda", label: "EDA" },
  { key: "visualize", label: "Visualization" },
  { key: "insights", label: "AI Insights" },
  { key: "ml", label: "Train ML Model" },
  { key: "assistant", label: "Ask Assistant" },
];

export default function DatasetTabs({ datasetName }) {
  const { id } = useParams();
  return (
    <div className="mb-5">
      {datasetName && <p className="mb-2 text-sm text-slate-500">Dataset: <span className="font-semibold text-slate-700">{datasetName}</span></p>}
      <div className="scrollbar-none flex gap-1 overflow-x-auto border-b border-slate-200">
        {tabs.map((t) => (
          <NavLink
            key={t.key}
            to={`/app/datasets/${id}${t.key ? `/${t.key}` : ""}`}
            end={t.key === ""}
            className={({ isActive }) =>
              `shrink-0 whitespace-nowrap rounded-t-lg px-3.5 py-2 text-sm font-medium transition-colors duration-150 ${
                isActive
                  ? "border-b-2 border-brand-600 text-brand-700"
                  : "text-slate-500 hover:text-slate-800"
              }`
            }
          >
            {t.label}
          </NavLink>
        ))}
      </div>
    </div>
  );
}
