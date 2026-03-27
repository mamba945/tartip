from datetime import datetime, timedelta

from fastapi import APIRouter, Depends, HTTPException
from fastapi.security import OAuth2PasswordRequestForm
from jose import jwt
from sqlalchemy.orm import Session

from app.config import settings
from app.crud.user import user as crud_user
from app.database import get_db
from app.security import verify_password

router = APIRouter()

_ALGORITHM = "HS256"
_TOKEN_EXPIRE_HOURS = 8


@router.post("/login")
def login(
    form_data: OAuth2PasswordRequestForm = Depends(),
    db: Session = Depends(get_db),
):
    db_user = crud_user.get_by_email(db, form_data.username)
    if not db_user or not verify_password(form_data.password, db_user.hashed_password):
        raise HTTPException(status_code=401, detail="Неверный email или пароль")
    if not db_user.is_active:
        raise HTTPException(status_code=403, detail="Аккаунт деактивирован")

    expire = datetime.utcnow() + timedelta(hours=_TOKEN_EXPIRE_HOURS)
    token = jwt.encode(
        {"sub": str(db_user.id), "school_id": db_user.school_id, "exp": expire},
        settings.SECRET_KEY,
        algorithm=_ALGORITHM,
    )
    return {
        "access_token": token,
        "token_type": "bearer",
        "user": {
            "id": db_user.id,
            "full_name": db_user.full_name,
            "email": db_user.email,
            "school_id": db_user.school_id,
        },
    }
