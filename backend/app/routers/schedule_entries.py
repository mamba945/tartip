from typing import List, Optional

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.crud.schedule_entry import schedule_entry as crud
from app.database import get_db
from app.schemas.schedule_entry import ScheduleEntryCreate, ScheduleEntryOut, ScheduleEntryUpdate

router = APIRouter()


@router.get("/", response_model=List[ScheduleEntryOut])
def list_schedule_entries(
    class_id: Optional[int] = None,
    teacher_id: Optional[int] = None,
    skip: int = 0,
    limit: int = 200,
    db: Session = Depends(get_db),
):
    if class_id is not None:
        return crud.get_by_class(db, class_id)
    if teacher_id is not None:
        return crud.get_by_teacher(db, teacher_id)
    return crud.get_multi(db, skip=skip, limit=limit)


@router.post("/", response_model=ScheduleEntryOut, status_code=201)
def create_schedule_entry(entry_in: ScheduleEntryCreate, db: Session = Depends(get_db)):
    return crud.create(db, entry_in)


@router.get("/{entry_id}", response_model=ScheduleEntryOut)
def get_schedule_entry(entry_id: int, db: Session = Depends(get_db)):
    obj = crud.get(db, entry_id)
    if not obj:
        raise HTTPException(status_code=404, detail="Schedule entry not found")
    return obj


@router.patch("/{entry_id}", response_model=ScheduleEntryOut)
def update_schedule_entry(
    entry_id: int, entry_in: ScheduleEntryUpdate, db: Session = Depends(get_db)
):
    obj = crud.get(db, entry_id)
    if not obj:
        raise HTTPException(status_code=404, detail="Schedule entry not found")
    return crud.update(db, obj, entry_in)


@router.delete("/{entry_id}", status_code=204)
def delete_schedule_entry(entry_id: int, db: Session = Depends(get_db)):
    obj = crud.remove(db, entry_id)
    if not obj:
        raise HTTPException(status_code=404, detail="Schedule entry not found")
