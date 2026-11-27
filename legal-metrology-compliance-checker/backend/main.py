"""
main.py
-------
FastAPI application entry point for the Legal Metrology Compliance Checker & QA Suite.
Mounts authentication and scan/audit history routers with automatic DB migrations & seeding.
"""

import logging
import os

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from sqlalchemy import text

from database.db import engine, Base, SessionLocal
from database import models
from routers import auth, scans
from security import hash_password

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger("main")

# Initialize database tables
Base.metadata.create_all(bind=engine)


def auto_migrate_db():
    """Ensures newly added columns exist in SQLite database without requiring external tools."""
    with engine.connect() as conn:
        # Check users table for 'role'
        try:
            res = conn.execute(text("PRAGMA table_info(users)")).fetchall()
            cols = [r[1] for r in res]
            if "role" not in cols:
                logger.info("Migrating DB: adding 'role' column to users table")
                conn.execute(text("ALTER TABLE users ADD COLUMN role VARCHAR DEFAULT 'Standard'"))
                conn.commit()
        except Exception as exc:
            logger.warning("Auto-migration users table check warning: %s", exc)

        # Check scans table for 'scan_type', 'qa_score', 'qa_details'
        try:
            res = conn.execute(text("PRAGMA table_info(scans)")).fetchall()
            cols = [r[1] for r in res]
            if "scan_type" not in cols:
                logger.info("Migrating DB: adding 'scan_type' column to scans table")
                conn.execute(text("ALTER TABLE scans ADD COLUMN scan_type VARCHAR DEFAULT 'standard'"))
                conn.commit()
            if "qa_score" not in cols:
                logger.info("Migrating DB: adding 'qa_score' column to scans table")
                conn.execute(text("ALTER TABLE scans ADD COLUMN qa_score INTEGER"))
                conn.commit()
            if "qa_details" not in cols:
                logger.info("Migrating DB: adding 'qa_details' column to scans table")
                conn.execute(text("ALTER TABLE scans ADD COLUMN qa_details JSON"))
                conn.commit()
        except Exception as exc:
            logger.warning("Auto-migration scans table check warning: %s", exc)


def seed_default_users():
    """Seeds default demo accounts if not already present."""
    db = SessionLocal()
    try:
        # 1. Seed QA Specialist
        qa_user = db.query(models.User).filter(models.User.username == "qa auditor").first()
        if not qa_user:
            qa_user = models.User(
                username="qa auditor",
                email="qa@metrology.gov.in",
                hashed_password=hash_password("password123"),
                role="QA",
            )
            db.add(qa_user)
            logger.info("Default QA user 'qa auditor' seeded.")
        else:
            if qa_user.role != "QA":
                qa_user.role = "QA"
                db.add(qa_user)

        # 2. Seed Standard User
        std_user = db.query(models.User).filter(models.User.username == "standard user").first()
        if not std_user:
            std_user = models.User(
                username="standard user",
                email="standard@example.com",
                hashed_password=hash_password("password123"),
                role="Standard",
            )
            db.add(std_user)
            logger.info("Default standard user 'standard user' seeded.")

        db.commit()
    except Exception as exc:
        logger.warning("Error while seeding default users: %s", exc)
        db.rollback()
    finally:
        db.close()


auto_migrate_db()
seed_default_users()

# Ensure static folder exists
os.makedirs("static", exist_ok=True)

app = FastAPI(
    title="Legal Metrology Compliance Checker & QA Deep NLP API",
    description="Native CV/OCR pipeline & Statutory NLP engine for auditing packaged commodity labels and FSSAI mandates.",
    version="2.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173",
        "http://localhost:3000",
        "*",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.mount("/static", StaticFiles(directory="static"), name="static")

# Register Routers
app.include_router(auth.router)
app.include_router(scans.router)


@app.get("/api/v1/health")
async def health_check():
    return {"status": "ok", "version": "2.0.0"}


if __name__ == "__main__":
    import uvicorn
    uvicorn.run("main:app", host="0.0.0.0", port=8000, reload=True)
