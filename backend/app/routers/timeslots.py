from typing import List, Optional

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.crud.timeslot import timeslot as crud
from app.database import get_db
from app.models.timeslot import TimeSlot
from app.schemas.timeslot import TimeSlotCreate, TimeSlotOut, TimeSlotUpdate

router = APIRouter()


@router.get("/", response_model=List[TimeSlotOut])
def list_timeslots(
    day_of_week: Optional[int] = None,
    db: Session = Depends(get_db),
):
    if day_of_week is not None:
        return (
            db.query(TimeSlot)
            .filter(TimeSlot.day_of_week == day_of_week)
            .order_by(TimeSlot.lesson_number)
            .all()
        )
    return (
        db.query(TimeSlot)
        .order_by(TimeSlot.day_of_week, TimeSlot.lesson_number)
        .all()
    )


@router.post("/", response_model=TimeSlotOut, status_code=201)
def create_timeslot(timeslot_in: TimeSlotCreate, db: Session = Depends(get_db)):
    return crud.create(db, timeslot_in)


@router.get("/{timeslot_id}", response_model=TimeSlotOut)
def get_timeslot(timeslot_id: int, db: Session = Depends(get_db)):
    obj = crud.get(db, timeslot_id)
    if not obj:
        raise HTTPException(status_code=404, detail="TimeSlot not found")
    return obj


@router.patch("/{timeslot_id}", response_model=TimeSlotOut)
def update_timeslot(
    timeslot_id: int, timeslot_in: TimeSlotUpdate, db: Session = Depends(get_db)
):
    obj = crud.get(db, timeslot_id)
    if not obj:
        raise HTTPException(status_code=404, detail="TimeSlot not found")
    return crud.update(db, obj, timeslot_in)


@router.delete("/{timeslot_id}", status_code=204)
def delete_timeslot(timeslot_id: int, db: Session = Depends(get_db)):
    obj = crud.remove(db, timeslot_id)
    if not obj:
        raise HTTPException(status_code=404, detail="TimeSlot not found")
