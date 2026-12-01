# Data Analytics Platform

**AI-Powered Data Analysis, Visualization and Machine Learning Platform**

A full-stack web application that lets a user upload a CSV/Excel dataset and, without writing a
single line of code, get automatic data cleaning, exploratory statistics, interactive
visualizations, AI-generated insights, an AutoML training pipeline, a prediction interface, a
rule-based analytics assistant, and downloadable PDF reports.

Built as a Final Year B.Tech/CSE project demonstrating a complete, working, end-to-end
Full-Stack + Data Science + Machine Learning system.

---

## 1. Problem Statement

Non-technical users (students, small business owners, analysts without programming
backgrounds) routinely have spreadsheets full of useful data but no easy way to clean it,
understand it, visualize it, or build predictive models from it — short of learning Python,
pandas and scikit-learn. This platform closes that gap with a guided, self-service web UI.

## 2. Objectives

- Let a user upload a dataset and instantly see structure, quality, and statistics.
- Automate common data-cleaning operations (missing values, duplicates, outliers) with
  before/after comparison.
- Auto-generate relevant charts based on column types, plus a fully manual chart builder.
- Compute genuine, data-derived insights and a 0–100 data quality score.
- Provide an AutoML module that trains and compares multiple models for
  regression/classification/clustering and exposes the best one for prediction.
- Answer natural-language questions about the dataset from real computed values.
- Produce a downloadable PDF report summarizing the whole analysis.

## 3. Features

| Module | Description |
|---|---|
| Authentication | Register/login with JWT, bcrypt password hashing, protected routes |
| Dataset Management | Upload CSV/XLSX, preview, rename, delete, download, history |
| **AI AutoPilot** | **One-click automation: chains cleaning → statistics → correlation → insights → AutoML training into a single guided run, with auto-selected target column and an animated progress UI** |
| Data Cleaning | Missing-value imputation (mean/median/mode), duplicate removal, outlier treatment, empty/constant column handling, before/after report |
| EDA | Mean, median, mode, std, variance, min/max, quartiles, unique counts, frequency distributions |
| Visualization Studio | Bar, line, pie, histogram, scatter, area, box, heatmap, correlation matrix + Auto-Visualize |
| AI Insights | Trend/outlier/correlation/missing-data insights computed directly from the dataframe |
| Machine Learning (AutoML) | Trains multiple candidate models, compares them, and selects the best by held-out metric |
| Prediction | Single-record and batch (CSV) prediction against a trained model, with feature importance |
| Analytics Assistant | Rule-based NLP over the active dataset (average/max/min/group-by questions); pluggable external LLM |
| Data Quality Score | 0–100 score from missing values, duplicates, outliers, empty/constant columns |
| Reports | Generates a PDF (ReportLab) with dataset info, cleaning summary, stats, correlations, insights, ML results |
| Dashboard | Aggregate stats across all of a user's datasets and trained models |

## 4. Technology Stack

**Frontend:** React 19, Vite, Tailwind CSS v4, Recharts, Axios, React Router, react-hot-toast, Vitest + React Testing Library

**Backend:** Python, FastAPI, Pydantic v2, Pandas, NumPy, Scikit-learn, ReportLab, SQLAlchemy 2.0

**Database:** PostgreSQL in production (via Docker Compose) / SQLite by default for zero-config local development — controlled purely by `DATABASE_URL`

**Auth:** JWT (python-jose), bcrypt password hashing (passlib)

**DevOps:** Docker, Docker Compose, Nginx (frontend static + reverse proxy), `.env` configuration

**Testing:** Pytest (backend, 29 tests) + Vitest/React Testing Library (frontend, 14 tests)

## 5. System Architecture

```
                     User (Browser)
                          │
                 React Frontend (Vite)
                          │  REST / JSON, JWT bearer auth
                 FastAPI REST API (Uvicorn)
                          │
        ┌─────────────────┼─────────────────┐
        │                 │                 │
   PostgreSQL      Analytics Engine     ML Engine (AutoML)
  (SQLAlchemy)      (Pandas / NumPy)   (Scikit-learn models)
        │                 │                 │
        └────────────────────────────────────┘
                          │
                 Visualization (Recharts)
                          │
                       Results
```

Uploaded files are stored on disk (`backend/data/uploads`); only dataset **metadata**
(row/column counts, quality score, column types, status, owner) is persisted in the
database — the raw dataframe is streamed from disk on demand for every computation, so
results are always derived from the current file, never cached/stale numbers.

## 6. Folder Structure

```
data-analytics-platform/
├── backend/
│   ├── app/
│   │   ├── main.py                # FastAPI app, CORS, exception handlers, router wiring
│   │   ├── core/                  # config.py (env settings), security.py (JWT/bcrypt)
│   │   ├── database/              # session.py (SQLAlchemy engine/session)
│   │   ├── models/                # SQLAlchemy ORM models
│   │   ├── schemas/                # Pydantic request/response schemas
│   │   ├── api/                   # FastAPI routers (auth, datasets, analysis, ml, assistant, reports, dashboard)
│   │   ├── services/               # business logic (cleaning, stats, charts, insights, assistant, PDF reports)
│   │   └── ml/automl.py            # AutoML training / prediction engine
│   ├── tests/                     # Pytest suite (29 tests)
│   ├── data/sample_datasets/      # Ready-to-use sample CSVs
│   ├── requirements.txt
│   ├── Dockerfile
│   └── .env.example
├── frontend/
│   ├── src/
│   │   ├── api/                   # axios client + typed service functions
│   │   ├── context/AuthContext.jsx
│   │   ├── layouts/               # Sidebar, Navbar, AppLayout (route guard)
│   │   ├── pages/                 # 17 pages (see below)
│   │   ├── components/            # shared UI (cards, empty/error states, tabs)
│   │   └── test/                  # Vitest + RTL tests
│   ├── Dockerfile, nginx.conf
│   └── package.json
├── docker-compose.yml
├── .env.example
└── README.md / PROJECT_REPORT.md
```

## 7. Database Schema

| Table | Key Columns |
|---|---|
| **users** | id, email (unique), hashed_password, full_name, created_at |
| **datasets** | id, owner_id (FK→users), name, original_filename, file_path, file_type, n_rows, n_columns, columns_meta (JSON), missing_values, duplicate_rows, data_quality_score, status, created_at |
| **analysis_results** | id, dataset_id (FK), result_type, result_data (JSON), created_at |
| **ml_models** | id, dataset_id (FK), owner_id (FK), target_column, problem_type, best_model_name, model_file_path, metrics (JSON), all_models_comparison (JSON), feature_importance (JSON), feature_columns (JSON), encoders_meta (JSON), status, created_at |
| **predictions** | id, model_id (FK), input_data (JSON), output_result (JSON), created_at |
| **reports** | id, owner_id (FK), dataset_id (FK), file_path, created_at |

Raw dataset contents are **not** stored in the database — only the file path and computed
metadata — keeping the DB lightweight regardless of dataset size.

## 8. API Documentation

Interactive Swagger docs are auto-generated at **`/docs`** once the backend is running
(`http://localhost:8000/docs`). Summary of routes:

```
POST   /api/auth/register              Register + receive JWT
POST   /api/auth/login                 Login + receive JWT
GET    /api/auth/me                    Current user profile

POST   /api/datasets/upload            Upload CSV/XLSX
GET    /api/datasets                   List user's datasets
GET    /api/datasets/{id}              Dataset metadata
GET    /api/datasets/{id}/preview      First N rows + column metadata
PUT    /api/datasets/{id}/rename       Rename dataset
DELETE /api/datasets/{id}              Delete dataset + file
GET    /api/datasets/{id}/download     Download original/cleaned file
POST   /api/datasets/{id}/clean        Apply cleaning options, returns before/after report
GET    /api/datasets/{id}/profile      Full data-quality profile
POST   /api/datasets/{id}/chart        Build data for one chart type
GET    /api/datasets/{id}/auto-visualize   Suggested charts based on column types

GET    /api/analysis/{id}/statistics   Numeric + categorical statistics
GET    /api/analysis/{id}/correlation  Correlation matrix + strong-correlation pairs
GET    /api/analysis/{id}/insights     Auto-generated, data-derived insights

POST   /api/ml/train                   Train & compare models, persist the best
GET    /api/ml/models                  List trained models
GET    /api/ml/models/{id}             Model detail (metrics, comparison, importance)
POST   /api/ml/predict                 Single-record prediction
POST   /api/ml/batch-predict           CSV batch prediction
GET    /api/ml/{id}/feature-importance Feature importance for a trained model

POST   /api/assistant/query            Ask a question about a dataset

POST   /api/reports/generate           Generate a PDF report
GET    /api/reports/{id}/download      Download the PDF
GET    /api/reports                    List generated reports

GET    /api/dashboard/summary          Aggregate dashboard statistics

POST   /api/automation/run/{dataset_id}  AI AutoPilot — clean, analyze & train in one call
```

All endpoints except `/auth/register` and `/auth/login` require an `Authorization: Bearer
<token>` header. Every operation is scoped to the authenticated user (row-level ownership
checks in every query).

## 9. Installation & Local Setup (without Docker)

### Prerequisites
- Python 3.12+, Node.js 20+, npm

### Backend
```bash
cd backend
python3 -m venv venv && source venv/bin/activate   # optional but recommended
pip install -r requirements.txt
cp .env.example .env        # defaults to SQLite — zero extra setup needed
uvicorn app.main:app --reload --port 8000
```
Backend runs at `http://localhost:8000` (Swagger UI at `/docs`).

### Frontend
```bash
cd frontend
npm install
npm run dev
```
Frontend runs at `http://localhost:5173` and proxies `/api/*` to `http://localhost:8000`.

### Environment Variables (`backend/.env`)
```
SECRET_KEY=<long random string>
ALGORITHM=HS256
ACCESS_TOKEN_EXPIRE_MINUTES=1440
DATABASE_URL=sqlite:///./data/analytics_platform.db   # or a postgresql:// URL
UPLOAD_DIR=./data/uploads
MODEL_DIR=./data/models
MAX_UPLOAD_SIZE_MB=50
CORS_ORIGINS=http://localhost:5173,http://localhost:3000
LLM_API_KEY=            # optional; assistant falls back to rule-based engine if unset
LLM_PROVIDER=none
```

## 10. Running with Docker

```bash
cp .env.example .env        # edit SECRET_KEY / Postgres credentials as desired
docker compose up --build
```
- Frontend: `http://localhost` (Nginx, reverse-proxies `/api` to the backend container)
- Backend: `http://localhost:8000`
- PostgreSQL: `localhost:5432`

Stop with `docker compose down` (add `-v` to also drop the Postgres volume).

## 11. Running Tests

**Backend (29 tests — auth, datasets, cleaning, analysis, ML, assistant, reports):**
```bash
cd backend
pytest tests/ -v
```

**Frontend (14 tests — login, dashboard, dataset upload, visualization, prediction):**
```bash
cd frontend
npx vitest run
```

## 12. Sample Datasets

Located in `backend/data/sample_datasets/`, ready to upload immediately:

- `student_performance.csv` — study hours, attendance, parental education vs. test score (regression)
- `sales_data.csv` — region/product/units/price/discount vs. revenue (regression, with some real missing values to exercise cleaning)
- `employee_salary.csv` — department/experience/education/rating vs. salary (regression)

## 13. Sample Login

No seeded users are shipped (registration is self-serve and takes 10 seconds), but a demo
flow is:
```
Register → email: demo@example.com, password: DemoPass123
```

## 14. Frontend Pages (17)

Landing · Register · Login · Dashboard · Dataset Management (upload/list) · Dataset
Overview · Data Cleaning · EDA · Visualization Studio · AI Insights · Machine Learning
(train) · Model Comparison · Prediction · Analytics Assistant · Reports · Profile ·
Settings.

## 15. How Each Module Works (Quick Reference)

- **Cleaning** (`services/cleaning_service.py`): profiles the dataframe (missing/duplicate/
  outlier/empty/constant columns), applies the requested operations, and returns a
  before/after comparison — nothing is silently overwritten without the report.
- **Statistics** (`services/stats_service.py`): computes real pandas/numpy descriptive
  statistics per numeric and categorical column, plus a Pearson correlation matrix.
- **Insights** (`services/insight_service.py`): rule-based generator that inspects the
  actual computed statistics/correlations and turns the significant ones into
  plain-English sentences — no numbers are invented.
- **AutoML** (`ml/automl.py`): encodes categoricals (LabelEncoder), imputes missing values,
  scales numeric features where needed, splits train/test, trains every applicable model
  for the detected/selected problem type, scores each on held-out data, and persists the
  best one (joblib) along with the full comparison table and feature importances.
- **Assistant** (`services/assistant_service.py`): parses the question for
  patterns (average/max/min/count/group-by a column) and computes the answer directly
  from the live dataframe; if `LLM_API_KEY` is configured, an external LLM call can be
  wired in as an additional layer with this as the guaranteed fallback.
- **Reports** (`services/report_service.py`): assembles the profile, statistics,
  correlations, insights and (optionally) ML results into a multi-page PDF via ReportLab.

## 16. Future Scope

- Role-based multi-tenant workspaces and dataset sharing
- SHAP-based explainability panel for individual predictions
- Scheduled/recurring dataset refresh and drift monitoring
- Deep-learning model options (e.g. gradient boosting, simple neural nets) in the AutoML pool
- WebSocket-based progress streaming for large-dataset training jobs
- Cloud object storage (S3-compatible) backend for uploaded files

## 17. Screenshots

_Run the app locally and capture screenshots of the Dashboard, Visualization Studio, and
Prediction pages here for your final submission._

---

Built as a complete, runnable full-stack AI/ML system — every statistic, chart, insight,
and prediction shown by the UI is computed live from the uploaded dataset, not hardcoded.
#   D a t a - A n a l y t i c s - P l a t e f o r m  
 