import { useEffect, useState, useRef } from "react";
import toast from "react-hot-toast";
import { Send, MessageSquareText, Bot, User as UserIcon } from "lucide-react";
import { listDatasets, askAssistant } from "../api/services";
import { Spinner, EmptyState, SectionHeading, Badge } from "../components/Common";

const SUGGESTED = [
  "What is the average of {col}?",
  "Which {col} has the highest value?",
  "How many missing values are there?",
  "How many rows and columns does this dataset have?",
];

export default function Assistant() {
  const [datasets, setDatasets] = useState([]);
  const [selectedId, setSelectedId] = useState("");
  const [loading, setLoading] = useState(true);
  const [messages, setMessages] = useState([]);
  const [question, setQuestion] = useState("");
  const [asking, setAsking] = useState(false);
  const bottomRef = useRef(null);

  useEffect(() => {
    listDatasets()
      .then((ds) => {
        setDatasets(ds);
        if (ds.length) setSelectedId(String(ds[0].id));
      })
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const handleAsk = async (q) => {
    const text = q ?? question;
    if (!text.trim() || !selectedId) return;
    setMessages((m) => [...m, { role: "user", text }]);
    setQuestion("");
    setAsking(true);
    try {
      const res = await askAssistant(Number(selectedId), text);
      setMessages((m) => [...m, { role: "assistant", text: res.answer, source: res.source }]);
    } catch (err) {
      toast.error(err.response?.data?.detail || "The assistant could not answer that.");
      setMessages((m) => [...m, { role: "assistant", text: "Sorry, I couldn't compute an answer for that question." }]);
    } finally {
      setAsking(false);
    }
  };

  if (loading) return <Spinner label="Loading your datasets..." />;

  if (datasets.length === 0) {
    return (
      <EmptyState
        icon={MessageSquareText}
        title="No datasets to ask about"
        description="Upload a dataset first, then come back to ask questions about it."
      />
    );
  }

  return (
    <div className="flex h-[calc(100vh-8rem)] flex-col">
      <SectionHeading
        title="Analytics Assistant"
        subtitle="Ask natural-language questions — answers are computed directly from your dataset."
        actions={
          <select className="input-field w-56" value={selectedId} onChange={(e) => { setSelectedId(e.target.value); setMessages([]); }}>
            {datasets.map((d) => (
              <option key={d.id} value={d.id}>
                {d.name}
              </option>
            ))}
          </select>
        }
      />

      <div className="card flex flex-1 flex-col overflow-hidden">
        <div className="flex-1 space-y-4 overflow-y-auto p-5">
          {messages.length === 0 && (
            <div className="flex flex-col items-center gap-3 py-10 text-center text-slate-400">
              <Bot className="h-10 w-10" />
              <p className="text-sm">Try asking a question below.</p>
              <div className="flex flex-wrap justify-center gap-2">
                {SUGGESTED.map((s, i) => (
                  <button
                    key={i}
                    onClick={() => handleAsk(s)}
                    className="rounded-full border border-slate-200 px-3 py-1.5 text-xs text-slate-600 hover:border-brand-300 hover:text-brand-700"
                  >
                    {s}
                  </button>
                ))}
              </div>
            </div>
          )}
          {messages.map((m, i) => (
            <div key={i} className={`flex items-start gap-2.5 ${m.role === "user" ? "flex-row-reverse" : ""}`}>
              <div className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full ${m.role === "user" ? "bg-brand-600 text-white" : "bg-slate-100 text-slate-500"}`}>
                {m.role === "user" ? <UserIcon className="h-4 w-4" /> : <Bot className="h-4 w-4" />}
              </div>
              <div
                className={`max-w-lg rounded-2xl px-4 py-2.5 text-sm ${
                  m.role === "user" ? "bg-brand-600 text-white" : "bg-slate-100 text-slate-800"
                }`}
              >
                {m.text}
                {m.source && (
                  <div className="mt-1">
                    <Badge tone="slate">{m.source === "rule_based" ? "computed from data" : m.source}</Badge>
                  </div>
                )}
              </div>
            </div>
          ))}
          {asking && <Spinner label="Computing answer..." />}
          <div ref={bottomRef} />
        </div>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleAsk();
          }}
          className="flex items-center gap-2 border-t border-slate-100 p-3"
        >
          <input
            className="input-field flex-1"
            placeholder="Ask a question about this dataset..."
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
          />
          <button type="submit" disabled={asking} className="btn-primary">
            <Send className="h-4 w-4" />
          </button>
        </form>
      </div>
    </div>
  );
}
