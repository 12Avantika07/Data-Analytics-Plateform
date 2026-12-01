import { Link } from "react-router-dom";
import {
  BarChart3, BrainCircuit, Sparkles, ShieldCheck, UploadCloud, MessageSquareText,
  ArrowRight, Zap, Wand2, CheckCircle2,
} from "lucide-react";

const features = [
  { icon: UploadCloud, title: "Upload Any Dataset", desc: "Drag-and-drop CSV or Excel files and get an instant automated analysis." },
  { icon: BarChart3, title: "Interactive Visualizations", desc: "Bar, line, pie, scatter, box plots and correlation heatmaps, auto-suggested from your data." },
  { icon: Sparkles, title: "AI-Generated Insights", desc: "Human-readable, data-driven insights calculated directly from your uploaded dataset." },
  { icon: BrainCircuit, title: "AutoML Engine", desc: "Train and compare regression, classification and clustering models in one click." },
  { icon: MessageSquareText, title: "Analytics Assistant", desc: "Ask natural-language questions about your data and get real, computed answers." },
  { icon: ShieldCheck, title: "Secure by Design", desc: "JWT authentication, hashed passwords, and per-user isolated datasets." },
];

const steps = [
  { n: "01", title: "Upload", desc: "Drop in a CSV or Excel file — no setup, no code." },
  { n: "02", title: "AI AutoPilot", desc: "One click cleans, analyzes and trains a model automatically." },
  { n: "03", title: "Act on Results", desc: "Explore charts, insights, predictions, and export a PDF report." },
];

const stats = [
  { value: "9", label: "Chart Types" },
  { value: "7+", label: "ML Algorithms" },
  { value: "100%", label: "Real, Computed Data" },
  { value: "0", label: "Lines of Code Needed" },
];

export default function Landing() {
  return (
    <div className="min-h-screen overflow-x-hidden bg-white">
      {/* ---- Header ---- */}
      <header className="relative z-10 mx-auto flex max-w-7xl items-center justify-between px-5 py-5 sm:px-6">
        <div className="flex items-center gap-2">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-gradient-to-br from-brand-600 to-violet-600 font-bold text-white shadow-sm">D</div>
          <span className="text-lg font-bold text-slate-900">DataAnalytics Platform</span>
        </div>
        <nav className="flex items-center gap-2 sm:gap-3">
          <Link to="/login" className="btn-secondary !px-3 !py-2 text-sm sm:!px-4 sm:!py-2.5">Log In</Link>
          <Link to="/register" className="btn-primary !px-3 !py-2 text-sm sm:!px-4 sm:!py-2.5">Get Started</Link>
        </nav>
      </header>

      {/* ---- Hero ---- */}
      <section className="relative isolate overflow-hidden">
        <div className="pointer-events-none absolute inset-0 -z-10">
          <div className="absolute left-1/2 top-[-10%] h-[36rem] w-[36rem] -translate-x-1/2 rounded-full bg-gradient-to-br from-brand-100 via-violet-100 to-teal-100 opacity-70 blur-3xl" />
          <div className="animate-float absolute -left-16 top-24 h-56 w-56 rounded-full bg-teal-200/40 blur-3xl" />
          <div className="animate-float absolute -right-10 top-52 h-64 w-64 rounded-full bg-violet-200/40 blur-3xl" style={{ animationDelay: "1.5s" }} />
        </div>

        <div className="mx-auto max-w-4xl px-5 pt-14 pb-16 text-center sm:px-6 sm:pt-20 sm:pb-20">
          <span className="animate-fade-up badge mb-5 inline-flex items-center gap-1.5 border border-brand-100 bg-brand-50 px-3 py-1 text-brand-700">
            <Sparkles className="h-3.5 w-3.5" /> Final Year AI/ML Project
          </span>
          <h1 className="animate-fade-up stagger-1 text-4xl font-extrabold tracking-tight text-slate-900 sm:text-5xl lg:text-6xl">
            AI-Powered Data Analysis, <span className="gradient-text">Visualization</span> &amp; Machine Learning
          </h1>
          <p className="animate-fade-up stagger-2 mx-auto mt-5 max-w-2xl text-base text-slate-600 sm:text-lg">
            Upload a dataset and let the platform automatically clean it, analyze it, visualize it,
            generate insights, train machine learning models, and answer questions about it — no code required.
          </p>
          <div className="animate-fade-up stagger-3 mt-8 flex flex-col justify-center gap-3 sm:flex-row">
            <Link to="/register" className="btn-primary px-6 py-3 text-base">
              Start Analyzing Free <ArrowRight className="h-4 w-4" />
            </Link>
            <Link to="/login" className="btn-secondary px-6 py-3 text-base">I already have an account</Link>
          </div>

          {/* Stat strip */}
          <div className="animate-fade-up stagger-4 mx-auto mt-14 grid max-w-3xl grid-cols-2 gap-4 sm:grid-cols-4">
            {stats.map((s) => (
              <div key={s.label} className="rounded-xl border border-slate-100 bg-white/70 px-3 py-4 shadow-sm backdrop-blur">
                <p className="gradient-text text-2xl font-extrabold sm:text-3xl">{s.value}</p>
                <p className="mt-0.5 text-xs font-medium text-slate-500">{s.label}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ---- AI AutoPilot callout ---- */}
      <section className="mx-auto max-w-7xl px-5 pb-6 sm:px-6">
        <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-slate-900 via-brand-900 to-slate-900 px-6 py-8 sm:px-10 sm:py-10">
          <div className="pointer-events-none absolute -right-10 -top-10 h-48 w-48 rounded-full bg-teal-500/20 blur-3xl" />
          <div className="relative flex flex-col items-start gap-5 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-4">
              <div className="animate-pulse-ring flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-violet-500 to-teal-400">
                <Wand2 className="h-6 w-6 text-white" />
              </div>
              <div>
                <p className="text-lg font-bold text-white">New: AI AutoPilot</p>
                <p className="mt-1 max-w-xl text-sm text-slate-300">
                  One click chains cleaning, statistics, correlation, insights and AutoML model
                  training into a single automated run — from raw upload to a trained model in seconds.
                </p>
              </div>
            </div>
            <Link to="/register" className="btn-ai w-full shrink-0 sm:w-auto">
              <Zap className="h-4 w-4" /> Try AutoPilot
            </Link>
          </div>
        </div>
      </section>

      {/* ---- How it works ---- */}
      <section className="mx-auto max-w-7xl px-5 py-16 sm:px-6 sm:py-20">
        <div className="mx-auto mb-10 max-w-xl text-center">
          <h2 className="text-2xl font-bold text-slate-900 sm:text-3xl">From raw file to real answers, in minutes</h2>
          <p className="mt-2 text-sm text-slate-500 sm:text-base">No pipelines to configure. No notebooks to write.</p>
        </div>
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-3">
          {steps.map((s, i) => (
            <div key={s.n} className="relative rounded-2xl border border-slate-200 bg-white p-6">
              <span className="text-4xl font-extrabold text-slate-100">{s.n}</span>
              <h3 className="-mt-2 text-lg font-bold text-slate-900">{s.title}</h3>
              <p className="mt-1.5 text-sm text-slate-500">{s.desc}</p>
              {i < steps.length - 1 && (
                <ArrowRight className="absolute right-[-28px] top-1/2 hidden h-5 w-5 -translate-y-1/2 text-slate-300 sm:block" />
              )}
            </div>
          ))}
        </div>
      </section>

      {/* ---- Feature grid ---- */}
      <section className="mx-auto max-w-7xl px-5 pb-20 sm:px-6 sm:pb-28">
        <div className="mb-10 text-center">
          <h2 className="text-2xl font-bold text-slate-900 sm:text-3xl">Everything a data scientist does — automated</h2>
        </div>
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {features.map(({ icon: Icon, title, desc }, i) => (
            <div key={title} className={`card card-hover animate-fade-up stagger-${(i % 6) + 1} p-6`}>
              <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-lg bg-gradient-to-br from-brand-50 to-violet-50 text-brand-600">
                <Icon className="h-5 w-5" />
              </div>
              <h3 className="mb-1.5 font-semibold text-slate-900">{title}</h3>
              <p className="text-sm text-slate-500">{desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* ---- Trust strip ---- */}
      <section className="border-y border-slate-100 bg-slate-50/70">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-center gap-x-8 gap-y-3 px-6 py-6 text-xs font-medium text-slate-500 sm:text-sm">
          {["Every statistic computed from your data", "No hardcoded results", "JWT-secured & per-user isolated", "Open, inspectable full-stack code"].map((t) => (
            <span key={t} className="flex items-center gap-1.5">
              <CheckCircle2 className="h-4 w-4 text-teal-500" /> {t}
            </span>
          ))}
        </div>
      </section>

      <footer className="py-8 text-center text-sm text-slate-400">
        Built with React, FastAPI, PostgreSQL &amp; Scikit-learn — a full-stack academic project.
      </footer>
    </div>
  );
}
