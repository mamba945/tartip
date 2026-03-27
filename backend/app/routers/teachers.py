from typing import List, Optional

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from sqlalchemy.orm import Session

from app.crud.teacher import teacher as crud
from app.database import get_db
from app.models.teacher import Teacher
from app.schemas.teacher import TeacherCreate, TeacherOut, TeacherUpdate

router = APIRouter()


class TelegramRegisterIn(BaseModel):
    chat_id: int
    username: str


@router.get("/", response_model=List[TeacherOut])
def list_teachers(
    school_id: Optional[int] = None,
    skip: int = 0,
    limit: int = 100,
    db: Session = Depends(get_db),
):
    if school_id is not None:
        return crud.get_by_school(db, school_id)
    return crud.get_multi(db, skip=skip, limit=limit)


@router.post("/", response_model=TeacherOut, status_code=201)
def create_teacher(teacher_in: TeacherCreate, db: Session = Depends(get_db)):
    return crud.create(db, teacher_in)


@router.patch("/register-telegram", response_model=TeacherOut)
def register_telegram(data: TelegramRegisterIn, db: Session = Depends(get_db)):
    teacher_obj = (
        db.query(Teacher)
        .filter(Teacher.telegram_username == data.username)
        .first()
    )
    if not teacher_obj:
        raise HTTPException(status_code=404, detail="Teacher not found")
    teacher_obj.telegram_chat_id = data.chat_id
    db.commit()
    db.refresh(teacher_obj)
    return teacher_obj


@router.get("/{teacher_id}", response_model=TeacherOut)
def get_teacher(teacher_id: int, db: Session = Depends(get_db)):
    obj = crud.get(db, teacher_id)
    if not obj:
        raise HTTPException(status_code=404, detail="Teacher not found")
    return obj


@router.patch("/{teacher_id}", response_model=TeacherOut)
def update_teacher(teacher_id: int, teacher_in: TeacherUpdate, db: Session = Depends(get_db)):
    obj = crud.get(db, teacher_id)
    if not obj:
        raise HTTPException(status_code=404, detail="Teacher not found")
    return crud.update(db, obj, teacher_in)


@router.delete("/{teacher_id}", status_code=204)
def delete_teacher(teacher_id: int, db: Session = Depends(get_db)):
    obj = crud.remove(db, teacher_id)
    if not obj:
        raise HTTPException(status_code=404, detail="Teacher not found")
