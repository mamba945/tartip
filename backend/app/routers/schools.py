from typing import List

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.crud.school import school as crud
from app.database import get_db
from app.schemas.school import SchoolCreate, SchoolOut, SchoolUpdate

router = APIRouter()


@router.get("/", response_model=List[SchoolOut])
def list_schools(skip: int = 0, limit: int = 100, db: Session = Depends(get_db)):
    return crud.get_multi(db, skip=skip, limit=limit)


@router.post("/", response_model=SchoolOut, status_code=201)
def create_school(school_in: SchoolCreate, db: Session = Depends(get_db)):
    return crud.create(db, school_in)


@router.get("/{school_id}", response_model=SchoolOut)
def get_school(school_id: int, db: Session = Depends(get_db)):
    obj = crud.get(db, school_id)
    if not obj:
        raise HTTPException(status_code=404, detail="School not found")
    return obj


@router.patch("/{school_id}", response_model=SchoolOut)
def update_school(school_id: int, school_in: SchoolUpdate, db: Session = Depends(get_db)):
    obj = crud.get(db, school_id)
    if not obj:
        raise HTTPException(status_code=404, detail="School not found")
    return crud.update(db, obj, school_in)


@router.delete("/{school_id}", status_code=204)
def delete_school(school_id: int, db: Session = Depends(get_db)):
    obj = crud.remove(db, school_id)
    if not obj:
        raise HTTPException(status_code=404, detail="School not found")
