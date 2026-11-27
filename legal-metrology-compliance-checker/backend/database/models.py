from datetime import datetime
from sqlalchemy import Column, Integer, String, Float, DateTime, ForeignKey, JSON
from sqlalchemy.orm import relationship
from database.db import Base

class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    username = Column(String, unique=True, index=True, nullable=False)
    email = Column(String, unique=True, index=True, nullable=False)
    hashed_password = Column(String, nullable=False)
    role = Column(String, default="Standard", nullable=False)  # "Standard" or "QA"
    created_at = Column(DateTime, default=datetime.utcnow)

    scans = relationship("ScanDB", back_populates="user", cascade="all, delete-orphan")


class ScanDB(Base):
    __tablename__ = "scans"

    id = Column(Integer, primary_key=True, index=True)
    scan_id = Column(String, unique=True, index=True)
    filename = Column(String, nullable=True)
    dpi = Column(Integer, default=72)
    overall_status = Column(String, default="PASS")
    scan_type = Column(String, default="standard", nullable=False)  # "standard" or "qa_deep"
    qa_score = Column(Integer, nullable=True)  # e.g., 90
    qa_details = Column(JSON, nullable=True)  # Allergen, INS additives, FSSAI license & shelf life details
    user_id = Column(Integer, ForeignKey("users.id"), nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)

    user = relationship("User", back_populates="scans")
    elements = relationship("DetectedElementDB", back_populates="scan", cascade="all, delete-orphan")


class DetectedElementDB(Base):
    __tablename__ = "detected_elements"

    id = Column(Integer, primary_key=True, index=True)
    scan_id = Column(String, ForeignKey("scans.scan_id"))
    type = Column(String, index=True)
    extracted_text = Column(String, nullable=True)
    bbox = Column(JSON)  # [x, y, w, h]
    font_height_mm = Column(Float, default=0.0)
    required_height_mm = Column(Float, nullable=True)
    status = Column(String, default="PASS")
    violation_reason = Column(String, nullable=True)

    scan = relationship("ScanDB", back_populates="elements")
