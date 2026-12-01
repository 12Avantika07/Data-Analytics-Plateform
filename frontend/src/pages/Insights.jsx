import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { AlertTriangle, Info, AlertOctagon, Sparkles } from "lucide-react";
import { getDataset, getInsights } from "../api/services";
import { Spinner, ErrorState, SectionHeading, EmptyState } from "../components/Common";
import DatasetTabs from "../components/DatasetTabs";

const severityStyles = {
  info: { icon: Info, cls: "border-brand-200 bg-brand-50 text-brand-700" },
  warning: { icon: AlertTriangle, cls: "border-amber-200 bg-amber-50 text-amber-700" },
  critical: { icon: AlertOctagon, cls: "border-rose-200 bg-rose-50 text-rose-700" },
};

export default function Insights() {
  const { id } = useParams();
  const [dataset, setDataset] = useState(null);
  const [insights, setInsights] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    setLoading(true);
    Promise.all([getDataset(id), getInsights(id)])
      .then(([ds, ins]) => {
        setDataset(ds);
        setInsights(ins.insights);
      })
      .catch(() => setError("Could not generate insights for this dataset."))
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) return <Spinner label="Analyzing your data for insights..." />;
  if (error) return <ErrorState message={error} />;

  return (
    <div>
      <DatasetTabs datasetName={dataset?.name} />
      <SectionHeading
        title="AI-Generated Insights"
        subtitle="Every insight below is calculated directly from your uploaded dataset — nothing is fabricated."
      />
      {insights.length === 0 ? (
        <EmptyState icon={Sparkles} title="No notable insights found" description="Your dataset appears clean and well-distributed." />
      ) : (
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {insights.map((ins, i) => {
            const style = severityStyles[ins.severity] || severityStyles.info;
            const Icon = style.icon;
            return (
              <div key={i} className={`flex items-start gap-3 rounded-xl border p-4 ${style.cls}`}>
                <Icon className="mt-0.5 h-5 w-5 shrink-0" />
                <p className="text-sm font-medium">{ins.message}</p>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
