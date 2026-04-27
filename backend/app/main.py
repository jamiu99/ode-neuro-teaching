from pathlib import Path

from dotenv import load_dotenv
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

# Load .env before any module reads environment variables.
# backend/.env → used in local dev; production should set env vars directly.
load_dotenv(Path(__file__).resolve().parents[1] / ".env")

from .routers import ai  # noqa: E402  (env must be loaded first)

app = FastAPI(title="Neural Dynamics Explorer API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(ai.router, prefix="/api/ai", tags=["AI Tutor"])


@app.get("/api/health")
def health():
    return {"status": "ok"}
