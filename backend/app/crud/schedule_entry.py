from typing import List

from sqlalchemy.orm import Session

from app.crud.base import CRUDBase
from app.models.schedule_entry import ScheduleEntry
from app.schemas.schedule_entry import ScheduleEntryCreate, ScheduleEntryUpdate


class CRUDScheduleEntry(CRUDBase[ScheduleEntry, ScheduleEntryCreate, ScheduleEntryUpdate]):
    def get_by_class(self, db: Session, class_id: int) -> List[ScheduleEntry]:
        return db.query(ScheduleEntry).filter(ScheduleEntry.class_id == class_id).all()

    def get_by_teacher(self, db: Session, teacher_id: int) -> List[ScheduleEntry]:
        return db.query(ScheduleEntry).filter(ScheduleEntry.teacher_id == teacher_id).all()


schedule_entry = CRUDScheduleEntry(ScheduleEntry)
