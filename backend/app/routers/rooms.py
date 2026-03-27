from typing import List

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.crud.room import room as crud
from app.database import get_db
from app.schemas.room import RoomCreate, RoomOut, RoomUpdate

router = APIRouter()


@router.get("/", response_model=List[RoomOut])
def list_rooms(skip: int = 0, limit: int = 100, db: Session = Depends(get_db)):
    return crud.get_multi(db, skip=skip, limit=limit)


@router.post("/", response_model=RoomOut, status_code=201)
def create_room(room_in: RoomCreate, db: Session = Depends(get_db)):
    return crud.create(db, room_in)


@router.get("/{room_id}", response_model=RoomOut)
def get_room(room_id: int, db: Session = Depends(get_db)):
    obj = crud.get(db, room_id)
    if not obj:
        raise HTTPException(status_code=404, detail="Room not found")
    return obj


@router.patch("/{room_id}", response_model=RoomOut)
def update_room(room_id: int, room_in: RoomUpdate, db: Session = Depends(get_db)):
    obj = crud.get(db, room_id)
    if not obj:
        raise HTTPException(status_code=404, detail="Room not found")
    return crud.update(db, obj, room_in)


@router.delete("/{room_id}", status_code=204)
def delete_room(room_id: int, db: Session = Depends(get_db)):
    obj = crud.remove(db, room_id)
    if not obj:
        raise HTTPException(status_code=404, detail="Room not found")
