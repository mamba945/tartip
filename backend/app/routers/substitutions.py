import logging
from datetime import date
from typing import List, Optional

import httpx
from fastapi import APIRouter, BackgroundTasks, Depends, HTTPException
from sqlalchemy.orm import Session, joinedload

from app.config import settings
from app.crud.substitution import substitution as crud
from app.database import get_db
from app.models.schedule_entry import ScheduleEntry
from app.models.substitution import Substitution
from app.models.teacher import Teacher
from app.schemas.substitution import SubstitutionCreate, SubstitutionOut, SubstitutionUpdate
from app.schemas.teacher import TeacherOut

logger = logging.getLogger(__name__)
router = APIRouter()


def _send_substitution_notification(
    chat_id: int,
    sub_date: str,
    subject: str,
    class_name: str,
    room: str,
) -> None:
    try:
        httpx.post(
            f"{settings.BOT_SERVICE_URL}/notify",
            json={
                "chat_id": chat_id,
                "date": sub_date,
                "subject": subject,
                "class_name": class_name,
                "room": room,
            },
            timeout=5.0,
        )
    except Exception as exc:
        logger.warning("Could not send bot notification: %s", exc)


def _send_original_teacher_notification(
    chat_id: int,
    sub_date: str,
    subject: str,
    class_name: str,
    substitute_teacher_name: str,
) -> None:
    try:
        httpx.post(
            f"{settings.BOT_SERVICE_URL}/notify-original",
            json={
                "chat_id": chat_id,
                "date": sub_date,
                "subject": subject,
                "class_name": class_name,
                "substitute_teacher_name": substitute_teacher_name,
            },
            timeout=5.0,
        )
    except Exception as exc:
        logger.warning("Could not send original teacher notification: %s", exc)


def _send_cancellation_notification(
    chat_id: int,
    sub_date: str,
    subject: str,
    class_name: str,
) -> None:
    try:
        httpx.post(
            f"{settings.BOT_SERVICE_URL}/notify-cancel",
            json={
                "chat_id": chat_id,
                "date": sub_date,
                "subject": subject,
                "class_name": class_name,
            },
            timeout=5.0,
        )
    except Exception as exc:
        logger.warning("Could not send cancellation notification: %s", exc)


@router.get("/available-teachers", response_model=List[TeacherOut])
def available_teachers(
    schedule_entry_id: int,
    date: date,
    db: Session = Depends(get_db),
):
    entry = db.query(ScheduleEntry).get(schedule_entry_id)
    if not entry:
        raise HTTPException(status_code=404, detail="Schedule entry not found")

    timeslot_id = entry.timeslot_id

    busy_via_schedule = db.query(ScheduleEntry.teacher_id).filter(
        ScheduleEntry.timeslot_id == timeslot_id
    )

    busy_via_substitutions = (
        db.query(Substitution.substitute_teacher_id)
        .join(ScheduleEntry, Substitution.schedule_entry_id == ScheduleEntry.id)
        .filter(
            Substitution.date == date,
            ScheduleEntry.timeslot_id == timeslot_id,
            Substitution.substitute_teacher_id.isnot(None),
        )
    )

    return (
        db.query(Teacher)
        .filter(
            ~Teacher.id.in_(busy_via_schedule),
            ~Teacher.id.in_(busy_via_substitutions),
        )
        .all()
    )


@router.get("/", response_model=List[SubstitutionOut])
def list_substitutions(
    date: Optional[date] = None,
    teacher_id: Optional[int] = None,
    skip: int = 0,
    limit: int = 100,
    db: Session = Depends(get_db),
):
    if date is not None:
        return crud.get_by_date(db, date)
    if teacher_id is not None:
        return crud.get_by_teacher(db, teacher_id)
    return crud.get_multi(db, skip=skip, limit=limit)


@router.post("/", response_model=SubstitutionOut, status_code=201)
def create_substitution(
    sub_in: SubstitutionCreate,
    background_tasks: BackgroundTasks,
    db: Session = Depends(get_db),
):
    existing = (
        db.query(Substitution)
        .filter(
            Substitution.schedule_entry_id == sub_in.schedule_entry_id,
            Substitution.date == sub_in.date,
            Substitution.status.in_(["pending", "confirmed"]),
        )
        .first()
    )
    if existing:
        raise HTTPException(status_code=400, detail="Замена на этот урок уже назначена")

    obj = crud.create(db, sub_in)

    if obj.substitute_teacher_id:
        sub = (
            db.query(Substitution)
            .options(
                joinedload(Substitution.substitute_teacher),
                joinedload(Substitution.original_teacher),
                joinedload(Substitution.schedule_entry).joinedload(ScheduleEntry.subject),
                joinedload(Substitution.schedule_entry).joinedload(ScheduleEntry.school_class),
                joinedload(Substitution.schedule_entry).joinedload(ScheduleEntry.room),
            )
            .filter(Substitution.id == obj.id)
            .one()
        )
        entry = sub.schedule_entry
        substitute_teacher = sub.substitute_teacher
        if substitute_teacher and substitute_teacher.telegram_chat_id:
            background_tasks.add_task(
                _send_substitution_notification,
                chat_id=substitute_teacher.telegram_chat_id,
                sub_date=str(sub.date),
                subject=entry.subject.name,
                class_name=entry.school_class.name,
                room=entry.room.number,
            )
        original_teacher = sub.original_teacher
        if original_teacher and original_teacher.telegram_chat_id:
            substitute_name = f"{substitute_teacher.last_name} {substitute_teacher.first_name}" if substitute_teacher else ""
            background_tasks.add_task(
                _send_original_teacher_notification,
                chat_id=original_teacher.telegram_chat_id,
                sub_date=str(sub.date),
                subject=entry.subject.name,
                class_name=entry.school_class.name,
                substitute_teacher_name=substitute_name,
            )

    return obj


@router.get("/{sub_id}", response_model=SubstitutionOut)
def get_substitution(sub_id: int, db: Session = Depends(get_db)):
    obj = crud.get(db, sub_id)
    if not obj:
        raise HTTPException(status_code=404, detail="Substitution not found")
    return obj


@router.patch("/{sub_id}", response_model=SubstitutionOut)
def update_substitution(
    sub_id: int,
    sub_in: SubstitutionUpdate,
    background_tasks: BackgroundTasks,
    db: Session = Depends(get_db),
):
    obj = crud.get(db, sub_id)
    if not obj:
        raise HTTPException(status_code=404, detail="Substitution not found")

    updated = crud.update(db, obj, sub_in)

    if sub_in.status == "cancelled" and updated.substitute_teacher_id:
        sub = (
            db.query(Substitution)
            .options(
                joinedload(Substitution.substitute_teacher),
                joinedload(Substitution.schedule_entry).joinedload(ScheduleEntry.subject),
                joinedload(Substitution.schedule_entry).joinedload(ScheduleEntry.school_class),
            )
            .filter(Substitution.id == updated.id)
            .one()
        )
        teacher = sub.substitute_teacher
        if teacher and teacher.telegram_chat_id:
            entry = sub.schedule_entry
            background_tasks.add_task(
                _send_cancellation_notification,
                chat_id=teacher.telegram_chat_id,
                sub_date=str(sub.date),
                subject=entry.subject.name,
                class_name=entry.school_class.name,
            )

    return updated


@router.delete("/{sub_id}", status_code=204)
def delete_substitution(sub_id: int, db: Session = Depends(get_db)):
    obj = crud.remove(db, sub_id)
    if not obj:
        raise HTTPException(status_code=404, detail="Substitution not found")
