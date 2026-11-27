import logging
from typing import List, Optional

from fastapi import APIRouter, File, HTTPException, UploadFile, Depends
from sqlalchemy.orm import Session

from database.db import get_db
from database import models, schemas
from pipeline.cv_engine import run_pipeline
from pipeline.nlp_engine import run_qa_nlp_audit
from security import get_current_user, get_current_qa_user

logger = logging.getLogger("scans_router")

router = APIRouter(tags=["Scans"])

ALLOWED_CONTENT_TYPES = {"image/png", "image/jpeg", "image/jpg"}
MAX_UPLOAD_BYTES = 15 * 1024 * 1024  # 15 MB


@router.post("/api/v1/scans/scan", response_model=schemas.ScanResultSchema)
@router.post("/api/v1/scan", response_model=schemas.ScanResultSchema)
async def standard_scan(
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user),
):
    """Standard Scan: Runs Computer Vision pipeline for statutory Legal Metrology compliance."""
    if file.content_type not in ALLOWED_CONTENT_TYPES:
        raise HTTPException(
            status_code=415,
            detail=f"Unsupported content type '{file.content_type}'. Allowed types: {', '.join(sorted(ALLOWED_CONTENT_TYPES))}.",
        )

    file_bytes = await file.read()

    if len(file_bytes) == 0:
        raise HTTPException(status_code=400, detail="Uploaded file is empty.")

    if len(file_bytes) > MAX_UPLOAD_BYTES:
        raise HTTPException(
            status_code=413,
            detail=f"File exceeds maximum allowed size of {MAX_UPLOAD_BYTES // (1024 * 1024)}MB.",
        )

    try:
        result = run_pipeline(file_bytes)
        result["scan_type"] = "standard"

        # Save scan to DB with user association
        scan_record = models.ScanDB(
            scan_id=result["scan_id"],
            filename=file.filename,
            dpi=result["dpi"],
            overall_status=result["overall_status"],
            scan_type="standard",
            user_id=current_user.id,
        )
        db.add(scan_record)

        for elem in result.get("elements_detected", []):
            db_elem = models.DetectedElementDB(
                scan_id=result["scan_id"],
                type=elem["type"],
                extracted_text=elem["extracted_text"],
                bbox=elem["bbox"],
                font_height_mm=elem["font_height_mm"],
                required_height_mm=elem.get("required_height_mm"),
                status=elem["status"],
                violation_reason=elem.get("violation_reason"),
            )
            db.add(db_elem)

        db.commit()
    except Exception as exc:
        logger.exception("Standard scan pipeline failure while processing %s", file.filename)
        raise HTTPException(status_code=500, detail=f"Standard scan pipeline failed: {exc}") from exc

    return result


@router.post("/api/v1/scans/qa-deep-scan", response_model=schemas.ScanResultSchema)
@router.post("/api/v1/qa-deep-scan", response_model=schemas.ScanResultSchema)
async def qa_deep_scan(
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_qa_user),
):
    """QA Deep Scan: Runs CV detection + Deep NLP statutory audit (INS Additives, Allergens, FSSAI 14-digit, Shelf-life)."""
    if file.content_type not in ALLOWED_CONTENT_TYPES:
        raise HTTPException(
            status_code=415,
            detail=f"Unsupported content type '{file.content_type}'. Allowed types: {', '.join(sorted(ALLOWED_CONTENT_TYPES))}.",
        )

    file_bytes = await file.read()

    if len(file_bytes) == 0:
        raise HTTPException(status_code=400, detail="Uploaded file is empty.")

    if len(file_bytes) > MAX_UPLOAD_BYTES:
        raise HTTPException(
            status_code=413,
            detail=f"File exceeds maximum allowed size of {MAX_UPLOAD_BYTES // (1024 * 1024)}MB.",
        )

    try:
        # Step 1: CV Pipeline
        result = run_pipeline(file_bytes)

        # Step 2: QA Deep NLP Audit
        qa_details = run_qa_nlp_audit(result, raw_text_corpus=result.get("raw_text", ""))

        result["scan_type"] = "qa_deep"
        result["qa_score"] = qa_details.get("qa_score", 90)
        result["qa_details"] = qa_details

        # Save to DB
        scan_record = models.ScanDB(
            scan_id=result["scan_id"],
            filename=file.filename,
            dpi=result["dpi"],
            overall_status=result["overall_status"],
            scan_type="qa_deep",
            qa_score=result["qa_score"],
            qa_details=qa_details,
            user_id=current_user.id,
        )
        db.add(scan_record)

        for elem in result.get("elements_detected", []):
            db_elem = models.DetectedElementDB(
                scan_id=result["scan_id"],
                type=elem["type"],
                extracted_text=elem["extracted_text"],
                bbox=elem["bbox"],
                font_height_mm=elem["font_height_mm"],
                required_height_mm=elem.get("required_height_mm"),
                status=elem["status"],
                violation_reason=elem.get("violation_reason"),
            )
            db.add(db_elem)

        db.commit()
    except Exception as exc:
        logger.exception("QA deep scan failure while processing %s", file.filename)
        raise HTTPException(status_code=500, detail=f"QA deep scan pipeline failed: {exc}") from exc

    return result


@router.get("/api/v1/scans/history", response_model=List[schemas.AuditHistoryItemSchema])
@router.get("/api/v1/scans", response_model=List[schemas.AuditHistoryItemSchema])
@router.get("/api/v1/history", response_model=List[schemas.AuditHistoryItemSchema])
def get_audit_history(
    limit: int = 50,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user),
):
    """Fetch past scan logs from SQLite database for the authenticated user only."""
    scans = (
        db.query(models.ScanDB)
        .filter(models.ScanDB.user_id == current_user.id)
        .order_by(models.ScanDB.created_at.desc())
        .limit(limit)
        .all()
    )

    history = []
    for s in scans:
        history.append({
            "scan_id": s.scan_id,
            "filename": s.filename,
            "dpi": s.dpi,
            "overall_status": s.overall_status,
            "scan_type": s.scan_type or "standard",
            "qa_score": s.qa_score,
            "qa_details": s.qa_details,
            "created_at": s.created_at,
            "elements_count": len(s.elements),
            "elements": [
                {
                    "type": e.type,
                    "extracted_text": e.extracted_text or "",
                    "bbox": e.bbox or [],
                    "font_height_mm": e.font_height_mm,
                    "required_height_mm": e.required_height_mm,
                    "status": e.status,
                    "violation_reason": e.violation_reason,
                }
                for e in s.elements
            ],
        })

    return history
