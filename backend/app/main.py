"""FastAPI application entry point for the Fireflies.ai Clone."""

import os
from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.database import Base, SessionLocal, engine
from app.routers import action_items, ai, auth, live, meetings, segments
from app.services.seed import seed_database_if_empty


@asynccontextmanager
async def lifespan(_app: FastAPI):
    """Initialize SQLite schema and seed realistic sample meetings on startup."""
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()
    try:
        seed_database_if_empty(db)
    finally:
        db.close()
    yield


app = FastAPI(
    title="Fireflies.ai Clone API",
    version="1.0.0",
    description="Backend API for Meeting Notes, Interactive Transcripts, AI Summaries, and Action Items.",
    lifespan=lifespan,
)

cors_origins = [
    origin.strip()
    for origin in os.getenv("CORS_ORIGINS", "http://localhost:3000,http://127.0.0.1:3000").split(",")
    if origin.strip()
]

app.add_middleware(
    CORSMiddleware,
    allow_origins=cors_origins,
    allow_origin_regex=r"^(https?://(localhost|127\.0\.0\.1)(:\d+)?|chrome-extension://.*|extension://.*)$",
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth.router)
app.include_router(ai.router)
app.include_router(meetings.router)
app.include_router(action_items.router)
app.include_router(segments.router)
app.include_router(live.router)


@app.get("/api/health", tags=["health"])
def health_check() -> dict[str, str]:
    """Health check endpoint for deployment probes."""
    return {"status": "ok"}
