# PROJECT REPORT

## Data Analytics Platform
### AI-Powered Data Analysis, Visualization and Machine Learning Platform

---

## 1. Abstract

The Data Analytics Platform is a full-stack web application that automates the end-to-end
workflow of exploratory data analysis and machine learning for users who upload their own
tabular datasets (CSV/Excel). The system performs automated data profiling and cleaning,
statistical analysis, interactive visualization, natural-language-style dataset insights,
AutoML model training with comparison across multiple algorithms, a prediction interface,
a rule-based analytics assistant, and downloadable PDF reporting — all through a
responsive React front end backed by a FastAPI REST service. Every number the interface
shows is computed live from the user's actual data; nothing is hardcoded or simulated.

## 2. Introduction

Exploratory Data Analysis (EDA) and predictive modelling are core tasks in nearly every
data-driven decision process, yet the tooling (Python, pandas, scikit-learn, Jupyter)
presents a real barrier to non-programmers. This project builds a guided web platform that
performs the same operations a data scientist would run manually — profiling, cleaning,
statistics, visualization, correlation analysis, model training/selection, and reporting —
behind a simple upload-and-click interface.

## 3. Problem Statement

Design and implement a production-style, full-stack system that:
1. Accepts arbitrary user-uploaded CSV/Excel datasets.
2. Automatically profiles data quality and offers guided cleaning operations.
3. Computes genuine descriptive statistics, correlations, and insights.
4. Builds interactive, configurable visualizations plus an "auto-visualize" mode.
5. Trains and compares multiple ML models per problem type (regression, classification,
   clustering) and exposes the best model for prediction.
6. Answers natural-language questions about the dataset using computed values.
7. Produces a downloadable PDF report summarizing the whole analysis.
8. Is secured with proper authentication and is deployable via Docker.

## 4. Existing System

Existing options fall into two categories: (a) code-first tools (Jupyter/pandas/
scikit-learn) that require programming expertise, and (b) commercial BI/AutoML SaaS
products (e.g. Tableau, DataRobot) that are powerful but closed-source, expensive, and
overkill for a student's dataset. Neither provides an open, self-contained, end-to-end
pipeline suited to a classroom or small-team setting.

## 5. Proposed System

A self-hosted, open-stack web application (React + FastAPI + PostgreSQL/SQLite +
scikit-learn) that reproduces the essential steps of a manual EDA + ML workflow inside a
guided UI, while remaining fully inspectable and modifiable since every layer is plain
Python/JS source code owned by the deploying institution.

## 6. Objectives

- Provide zero-code dataset cleaning, statistics, and visualization.
- Provide an AutoML pipeline that trains multiple candidate models and automatically
  selects the best by held-out performance.
- Ensure every insight, chart, and prediction is derived from the actual uploaded data.
- Implement secure, JWT-based multi-user authentication with per-user data isolation.
- Package the system for both local development (SQLite, hot-reload) and containerized
  production deployment (PostgreSQL, Docker Compose, Nginx).
- Demonstrate software quality via an automated backend and frontend test suite.

## 7. Methodology

The system was built iteratively, module by module, verifying each layer with automated
tests and live HTTP requests before moving to the next:

1. Project scaffolding (backend/frontend directory structure, dependency management).
2. Database models and SQLAlchemy session management (User, Dataset, AnalysisResult,
   MLModel, Prediction, Report).
3. JWT authentication (registration, login, bcrypt hashing, protected dependency).
4. Dataset upload/validation/storage (file on disk, metadata in DB) and preview.
5. Automated cleaning service (missing-value imputation strategies, duplicate removal,
   outlier detection via IQR, empty/constant column handling) with before/after reporting.
6. EDA/statistics service (numeric + categorical descriptive statistics, correlation
   matrix, strong-correlation extraction).
7. Chart-data service (per-chart-type data shaping) and an auto-visualize heuristic based
   on column dtype composition.
8. Insight-generation service that converts computed statistics into plain-English,
   data-grounded sentences.
9. AutoML engine (`app/ml/automl.py`): problem-type detection, preprocessing (label
   encoding, missing-value imputation, optional scaling), train/test split, multi-model
   training, metric computation, best-model selection, joblib persistence.
10. Prediction endpoints (single-record and CSV batch) that reload the persisted model and
    apply the exact same encoders used at training time.
11. Rule-based Analytics Assistant that parses simple question patterns (average / max /
    min / group comparisons) and computes the answer from the live dataframe.
12. PDF report generation (ReportLab) assembling profile, statistics, correlations,
    insights, and ML results.
13. React frontend: routing, JWT-aware Axios client, 17 pages covering the full workflow,
    Recharts-based visualizations, toast notifications, loading/empty/error states.
14. Automated testing: 29 Pytest backend tests, 14 Vitest/React Testing Library frontend
    tests.
15. Dockerization: separate backend/frontend containers plus a PostgreSQL container,
    orchestrated with Docker Compose; Nginx serves the built frontend and reverse-proxies
    `/api` to the backend.
16. End-to-end verification: the complete user journey (register → login → upload →
    preview → clean → analyze → visualize → insights → train → compare → predict → ask
    assistant → generate report → download) was exercised live against the running
    backend and again through the frontend's dev proxy to confirm real integration, not
    just unit-level correctness.

## 8. System Architecture

```
User → React Frontend (Vite/Tailwind) → FastAPI REST API (JWT-secured)
                                              │
                        ┌─────────────────────┼─────────────────────┐
                        │                     │                     │
                  PostgreSQL/SQLite     Analytics Engine        ML Engine
                   (SQLAlchemy ORM)     (Pandas / NumPy)     (Scikit-learn)
                        │                     │                     │
                        └──────────────────────┴─────────────────────┘
                                              │
                                     Visualization (Recharts)
                                              │
                                          Results / PDF
```

Design decision: raw dataset rows are **never** stored in the relational database. Only
file paths and computed metadata are persisted; every analytical operation re-reads the
current file from disk, guaranteeing that statistics always reflect the dataset's present
(possibly cleaned) state rather than a stale cached copy.

## 9. Modules

1. Authentication Module — register/login/logout, JWT, bcrypt, protected routes.
2. Dataset Management — upload, validate, preview, rename, delete, download, history.
3. Automated Data Cleaning — missing values, duplicates, dtype issues, empty/constant
   columns, outliers; before/after statistics.
4. Exploratory Data Analysis — full descriptive statistics for numeric and categorical
   columns.
5. Visualization Engine — 9 chart types plus Auto-Visualize.
6. AI-Powered Insights — data-grounded, plain-English observations.
7. Machine Learning (AutoML) — regression (Linear Regression, Decision Tree, Random
   Forest), classification (Logistic Regression, Decision Tree, Random Forest, KNN),
   clustering (K-Means).
8. ML Evaluation — MAE/MSE/RMSE/R² for regression; Accuracy/Precision/Recall/F1/Confusion
   Matrix for classification; Silhouette Score + cluster distribution for clustering.
9. Prediction System — single-record and batch (CSV) prediction with feature importance.
10. Analytics Assistant — question answering computed from the live dataset.
11. Dashboard — aggregate cross-dataset statistics and recent activity.
12. Data Quality Score — 0–100 composite score from missing/duplicate/outlier/empty-column
    penalties.
13. Report Generation — downloadable PDF summarizing the full analysis.

## 10. Technologies Used

React 19, Vite, Tailwind CSS v4, Recharts, Axios, React Router, react-hot-toast,
Vitest/React Testing Library · Python 3.12, FastAPI, Pydantic v2, Uvicorn, SQLAlchemy 2.0,
Pandas, NumPy, Scikit-learn, ReportLab, python-jose, passlib/bcrypt, Pytest · PostgreSQL /
SQLite · Docker, Docker Compose, Nginx.

## 11. Database Design

Six tables: `users`, `datasets`, `analysis_results`, `ml_models`, `predictions`, `reports`,
related by foreign keys on `owner_id` / `dataset_id` / `model_id`. All list/detail queries
are scoped by the authenticated user's `id`, enforcing per-user data isolation at the query
level (not just at the UI). JSON columns (`columns_meta`, `metrics`,
`all_models_comparison`, `feature_importance`, `input_data`, `output_result`) store
structured analysis results without requiring a wide, brittle relational schema for every
possible statistic.

## 12. Machine Learning Methodology

**Problem-type detection:** if no `problem_type` is supplied, the target column's dtype and
cardinality decide regression vs. classification (numeric with high cardinality → 
regression; otherwise classification).

**Preprocessing:** categorical features are label-encoded (encoders persisted alongside the
model so identical encoding is reproduced at prediction time); missing numeric values are
imputed with the median, missing categorical values with the mode, during preprocessing.

**Training:** the dataset is split into train/test partitions; every applicable model for
the detected problem type is trained on the same split, so comparisons are apples-to-apples.

**Model selection:** regression models are ranked by R² (lower error metrics reported
alongside); classification models by accuracy/F1; the single best-performing model is
persisted with `joblib` and its metrics, the full comparison table, and feature
importances (where supported) are stored on the `ml_models` row.

**Clustering:** K-Means with a user-selectable `k`; evaluated with Silhouette Score and
per-cluster record counts.

**Prediction:** the persisted model and its exact encoders are reloaded so a live
single-record or CSV-batch prediction is processed identically to how the training data
was.

## 13. Testing

**Backend — 29 automated Pytest tests**, covering: user registration (incl. duplicate
email rejection), login (success/failure), `/auth/me`, dataset upload (valid/invalid
extension, auth-required), dataset listing/preview, cleaning, statistics/correlation/
insights endpoints, auto-visualize and chart-building, regression/classification/
clustering training, missing-target-column and too-few-record error handling, prediction
(incl. missing-feature error handling), assistant Q&A, report generation, and dashboard
summary. **All 29 pass.**

**Frontend — 14 automated Vitest/React Testing Library tests** covering the Login page,
Dashboard, Datasets (upload) page, Visualization page, and Prediction form. **All 14 pass.**

**Manual/live verification:** the complete workflow was additionally exercised via live
HTTP requests against a running Uvicorn instance and again through the Vite dev server's
`/api` proxy, confirming the frontend and backend genuinely interoperate rather than
relying on mocked data.

## 14. Results

- A registered user can upload any reasonably-formed CSV/XLSX and receive, within seconds,
  accurate row/column counts, missing/duplicate counts, and a computed data-quality score.
- On a sample "employee salary" dataset (250 rows), the AutoML pipeline trained Linear
  Regression, Decision Tree, and Random Forest regressors; Random Forest was automatically
  selected as best (R² ≈ 0.91), and its prediction endpoint returned a plausible salary
  estimate for a new hypothetical employee record.
- The correlation engine correctly surfaced a strong positive correlation between
  `years_experience` and `salary` (r ≈ 0.88) directly from the data.
- The Analytics Assistant correctly answered "What is the average salary?" using the
  dataset's true mean, not a placeholder value.
- A 2-page PDF report was generated and downloaded successfully, containing the dataset
  profile, statistics, correlations, insights, and ML summary.

## 15. Limitations

- The rule-based Analytics Assistant handles a defined set of question patterns
  (average/min/max/count/group-by); free-form conversational queries would need an
  external LLM integration (the hook for this exists via `LLM_API_KEY`/`LLM_PROVIDER` but
  is not itself a full LLM implementation in this build).
- SHAP-based explainability was scoped as a "future enhancement" rather than implemented,
  in favor of the built-in scikit-learn feature-importance values, to keep the ML pipeline
  fast and dependency-light for a classroom deployment.
- Very large datasets (multi-GB) are not the target use case — files are processed
  in-memory with pandas for responsiveness within a typical academic-project deployment.

## 16. Future Scope

- Integrate SHAP for per-prediction explainability.
- Add gradient-boosted models (XGBoost/LightGBM) to the AutoML candidate pool.
- Add role-based multi-tenant workspaces and dataset sharing between users.
- Stream training progress over WebSockets for large datasets.
- Move file storage to S3-compatible object storage for horizontal scalability.
- Wire a real external LLM behind the existing `LLM_API_KEY` hook for open-ended
  conversational analytics questions, with the current rule-based engine retained as a
  guaranteed, latency-free fallback.

## 17. Conclusion

The Data Analytics Platform demonstrates a complete, working, full-stack AI/ML system: a
secured REST API, a real relational database, genuine pandas/scikit-learn-driven analytics
and AutoML, a polished React interface, and a containerized deployment path — all verified
end-to-end with 43 passing automated tests plus live manual verification of the entire user
journey. It fulfils the brief of a professional, final-year-caliber, self-service data
analytics and machine learning product rather than a static demo or prototype.

## 18. References

1. FastAPI Documentation — https://fastapi.tiangolo.com/
2. Scikit-learn Documentation — https://scikit-learn.org/stable/
3. Pandas Documentation — https://pandas.pydata.org/docs/
4. React Documentation — https://react.dev/
5. SQLAlchemy 2.0 Documentation — https://docs.sqlalchemy.org/
6. Tailwind CSS Documentation — https://tailwindcss.com/docs
7. PostgreSQL Documentation — https://www.postgresql.org/docs/
8. Docker Compose Documentation — https://docs.docker.com/compose/
