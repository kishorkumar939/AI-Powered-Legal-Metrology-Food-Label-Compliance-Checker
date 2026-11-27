from typing import List, Optional, Any, Dict
from pydantic import BaseModel, EmailStr
from datetime import datetime

class UserCreate(BaseModel):
    username: str
    email: EmailStr
    password: str
    role: Optional[str] = "Standard"  # "Standard" or "QA"

class UserLogin(BaseModel):
    username: str
    password: str

class UserResponse(BaseModel):
    id: int
    username: str
    email: str
    role: str = "Standard"
    created_at: datetime

    class Config:
        from_attributes = True

class Token(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserResponse

class TokenData(BaseModel):
    username: Optional[str] = None
    user_id: Optional[int] = None
    role: Optional[str] = None

class DetectedElementSchema(BaseModel):
    type: str
    extracted_text: str
    bbox: List[int]
    font_height_mm: float
    required_height_mm: Optional[float] = None
    status: str
    violation_reason: Optional[str] = None

    class Config:
        from_attributes = True

class INSAdditiveSchema(BaseModel):
    code: str
    name: str
    category: str
    status: str = "APPROVED"
    details: Optional[str] = None

class AllergenAssessmentSchema(BaseModel):
    detected_allergens: List[str] = []
    allergen_statement: Optional[str] = None
    risk_level: str = "LOW"
    assessment_text: str = "No major statutory allergens detected."

class FSSAILicenseSchema(BaseModel):
    license_number: Optional[str] = None
    is_valid_format: bool = True
    validation_status: str = "Valid 14-Digit Format"
    digits_count: int = 14

class ShelfLifeDetailsSchema(BaseModel):
    declared_on_pack: Optional[str] = None
    mfg_date: Optional[str] = None
    expiry_date: Optional[str] = None
    calculated_shelf_life: Optional[str] = None
    status: str = "PASS"

class QADetailsSchema(BaseModel):
    qa_score: int = 90
    qa_status: str = "QA APPROVED"
    compliance_summary: str = "Artwork complies with statutory Legal Metrology & FSSAI labeling mandates."
    allergens: AllergenAssessmentSchema = AllergenAssessmentSchema()
    ins_additives: List[INSAdditiveSchema] = []
    fssai_license: FSSAILicenseSchema = FSSAILicenseSchema()
    shelf_life: ShelfLifeDetailsSchema = ShelfLifeDetailsSchema()

class ScanResultSchema(BaseModel):
    scan_id: str
    dpi: int
    overall_status: str
    scan_type: str = "standard"
    qa_score: Optional[int] = None
    qa_details: Optional[Dict[str, Any]] = None
    created_at: Optional[datetime] = None
    elements_detected: List[DetectedElementSchema]

    class Config:
        from_attributes = True

class AuditHistoryItemSchema(BaseModel):
    scan_id: str
    filename: Optional[str] = None
    dpi: int
    overall_status: str
    scan_type: str = "standard"
    qa_score: Optional[int] = None
    qa_details: Optional[Dict[str, Any]] = None
    created_at: datetime
    elements_count: int
    elements: List[DetectedElementSchema]

    class Config:
        from_attributes = True
