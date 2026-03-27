from typing import List

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.crud.class_ import class_ as crud
from app.database import get_db
from app.schemas.class_ import SchoolClassCreate, SchoolClassOut, SchoolClassUpdate

router = APIRouter()


@router.get("/", response_model=List[SchoolClassOut])
def list_classes(skip: int = 0, limit: int = 100, db: Session = Depends(get_db)):
    return crud.get_multi(db, skip=skip, limit=limit)


@router.post("/", response_model=SchoolClassOut, status_code=201)
def create_class(class_in: SchoolClassCreate, db: Session = Depends(get_db)):
    return crud.create(db, class_in)


@router.get("/{class_id}", response_model=SchoolClassOut)
def get_class(class_id: int, db: Session = Depends(get_db)):
    obj = crud.get(db, class_id)
    if not obj:
        raise HTTPException(status_code=404, detail="Class not found")
    return obj


@router.patch("/{class_id}", response_model=SchoolClassOut)
def update_class(class_id: int, class_in: SchoolClassUpdate, db: Session = Depends(get_db)):
    obj = crud.get(db, class_id)
    if not obj:
        raise HTTPException(status_code=404, detail="Class not found")
    return crud.update(db, obj, class_in)


@router.delete("/{class_id}", status_code=204)
def delete_class(class_id: int, db: Session = Depends(get_db)):
    obj = crud.remove(db, class_id)
    if not obj:
        raise HTTPException(status_code=404, detail="Class not found")
