from typing import List

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.crud.subject import subject as crud
from app.database import get_db
from app.schemas.subject import SubjectCreate, SubjectOut, SubjectUpdate

router = APIRouter()


@router.get("/", response_model=List[SubjectOut])
def list_subjects(skip: int = 0, limit: int = 100, db: Session = Depends(get_db)):
    return crud.get_multi(db, skip=skip, limit=limit)


@router.post("/", response_model=SubjectOut, status_code=201)
def create_subject(subject_in: SubjectCreate, db: Session = Depends(get_db)):
    return crud.create(db, subject_in)


@router.get("/{subject_id}", response_model=SubjectOut)
def get_subject(subject_id: int, db: Session = Depends(get_db)):
    obj = crud.get(db, subject_id)
    if not obj:
        raise HTTPException(status_code=404, detail="Subject not found")
    return obj


@router.patch("/{subject_id}", response_model=SubjectOut)
def update_subject(subject_id: int, subject_in: SubjectUpdate, db: Session = Depends(get_db)):
    obj = crud.get(db, subject_id)
    if not obj:
        raise HTTPException(status_code=404, detail="Subject not found")
    return crud.update(db, obj, subject_in)


@router.delete("/{subject_id}", status_code=204)
def delete_subject(subject_id: int, db: Session = Depends(get_db)):
    obj = crud.remove(db, subject_id)
    if not obj:
        raise HTTPException(status_code=404, detail="Subject not found")
