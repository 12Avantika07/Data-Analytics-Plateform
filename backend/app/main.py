import logging
from fastapi import FastAPI, Request, status
from fastapi.middleware.cors import CORSMiddleware
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse
from starlette.exceptions import HTTPException as StarletteHTTPException

from app.core.config import settings
from app.database.session import engine, Base
from app.api import auth, datasets, analysis, ml, assistant, reports, dashboard, automation
import app.models  # noqa: ensures models are registered on Base metadata

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger("data_analytics_platform")

Base.metadata.create_all(bind=engine)

app = FastAPI(
    title=settings.APP_NAME,
    description="AI-Powered Data Analysis, Visualization and Machine Learning Platform",
    version="1.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.exception_handler(StarletteHTTPException)
async def http_exception_handler(request: Request, exc: StarletteHTTPException):
    logger.warning(f"HTTPException: {exc.status_code} - {exc.detail} - {request.url}")
    return JSONResponse(status_code=exc.status_code, content={"detail": exc.detail})


@app.exception_handler(RequestValidationError)
async def validation_exception_handler(request: Request, exc: RequestValidationError):
    logger.warning(f"ValidationError: {exc.errors()} - {request.url}")
    return JSONResponse(status_code=status.HTTP_422_UNPROCESSABLE_ENTITY, content={"detail": exc.errors()})


@app.exception_handler(Exception)
async def generic_exception_handler(request: Request, exc: Exception):
    logger.error(f"Unhandled exception: {str(exc)} - {request.url}")
    return JSONResponse(status_code=500, content={"detail": "Internal server error. Please try again."})


app.include_router(auth.router)
app.include_router(datasets.router)
app.include_router(analysis.router)
app.include_router(ml.router)
app.include_router(assistant.router)
app.include_router(reports.router)
app.include_router(dashboard.router)
app.include_router(automation.router)


@app.get("/")
def root():
    return {"message": "Data Analytics Platform API", "status": "running", "docs": "/docs"}


@app.get("/health")
def health_check():
    return {"status": "healthy"}
