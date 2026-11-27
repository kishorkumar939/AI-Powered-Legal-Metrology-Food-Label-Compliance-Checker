from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from database.db import get_db
from database import models, schemas
from security import (
    hash_password,
    verify_password,
    create_access_token,
    get_current_user,
)

router = APIRouter(prefix="/api/v1/auth", tags=["Authentication"])


@router.post("/register", response_model=schemas.Token, status_code=status.HTTP_201_CREATED)
def register(user_data: schemas.UserCreate, db: Session = Depends(get_db)):
    """Registers a new user account (Standard or QA Specialist) and returns JWT token."""
    existing_username = db.query(models.User).filter(models.User.username == user_data.username).first()
    if existing_username:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Username is already registered.",
        )

    existing_email = db.query(models.User).filter(models.User.email == user_data.email).first()
    if existing_email:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Email address is already registered.",
        )

    user_role = "QA" if (user_data.role or "").strip().upper() == "QA" else "Standard"
    hashed_pw = hash_password(user_data.password)
    
    new_user = models.User(
        username=user_data.username,
        email=user_data.email,
        hashed_password=hashed_pw,
        role=user_role,
    )
    db.add(new_user)
    db.commit()
    db.refresh(new_user)

    access_token = create_access_token(data={
        "sub": str(new_user.id),
        "username": new_user.username,
        "role": new_user.role,
    })
    user_resp = schemas.UserResponse.model_validate(new_user)
    return {"access_token": access_token, "token_type": "bearer", "user": user_resp}


@router.post("/login", response_model=schemas.Token)
def login(login_data: schemas.UserLogin, db: Session = Depends(get_db)):
    """Authenticates a user by username/email and password, issuing a JWT token with role information."""
    user = db.query(models.User).filter(models.User.username == login_data.username).first()
    if not user:
        # Also attempt lookup by email if user entered email in username field
        user = db.query(models.User).filter(models.User.email == login_data.username).first()

    if not user or not verify_password(login_data.password, user.hashed_password):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid username or password.",
            headers={"WWW-Authenticate": "Bearer"},
        )

    access_token = create_access_token(data={
        "sub": str(user.id),
        "username": user.username,
        "role": user.role or "Standard",
    })
    user_resp = schemas.UserResponse.model_validate(user)
    return {"access_token": access_token, "token_type": "bearer", "user": user_resp}


@router.get("/me", response_model=schemas.UserResponse)
def get_me(current_user: models.User = Depends(get_current_user)):
    """Returns the authenticated user's profile details including role."""
    return current_user
