import os
from typing import Optional

import jwt
from fastapi import Depends, HTTPException, status
from fastapi.security import OAuth2PasswordBearer
from sqlalchemy.orm import Session

from database.db import get_db
from database import models
from security.hashing import SECRET_KEY, ALGORITHM

oauth2_scheme = OAuth2PasswordBearer(tokenUrl="/api/v1/auth/login", auto_error=False)


def get_current_user(
    token: Optional[str] = Depends(oauth2_scheme),
    db: Session = Depends(get_db),
) -> models.User:
    """Dependency to retrieve and validate the authenticated user from a JWT Bearer token."""
    credentials_exception = HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Could not validate credentials or missing token.",
        headers={"WWW-Authenticate": "Bearer"},
    )

    if not token:
        raise credentials_exception

    try:
        payload = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
        user_id: Optional[int] = payload.get("sub")
        if user_id is None:
            raise credentials_exception
    except Exception:
        raise credentials_exception

    user = db.query(models.User).filter(models.User.id == int(user_id)).first()
    if user is None:
        raise credentials_exception

    return user


def get_current_qa_user(
    current_user: models.User = Depends(get_current_user),
) -> models.User:
    """Dependency to ensure the authenticated user holds QA Specialist privileges."""
    user_role = (current_user.role or "Standard").strip().upper()
    if user_role != "QA":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="QA Specialist privileges required to execute Deep Statutory NLP audit.",
        )
    return current_user
