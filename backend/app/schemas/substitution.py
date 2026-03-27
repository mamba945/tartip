from datetime import date, datetime
from typing import Optional

from pydantic import BaseModel, ConfigDict

from app.models.substitution import SubstitutionStatus


class SubstitutionBase(BaseModel):
    schedule_entry_id: int
    original_teacher_id: int
    substitute_teacher_id: Optional[int] = None
    date: date
    reason: Optional[str] = None


class SubstitutionCreate(SubstitutionBase):
    pass


class SubstitutionUpdate(BaseModel):
    substitute_teacher_id: Optional[int] = None
    status: Optional[SubstitutionStatus] = None
    reason: Optional[str] = None


class SubstitutionOut(SubstitutionBase):
    model_config = ConfigDict(from_attributes=True)

    id: int
    status: SubstitutionStatus
    created_at: datetime
