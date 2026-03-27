from datetime import datetime
from typing import Optional

from pydantic import BaseModel, ConfigDict


class TeacherBase(BaseModel):
    first_name: str
    last_name: str
    school_id: int
    telegram_chat_id: Optional[int] = None
    telegram_username: Optional[str] = None


class TeacherCreate(TeacherBase):
    pass


class TeacherUpdate(BaseModel):
    first_name: Optional[str] = None
    last_name: Optional[str] = None
    telegram_chat_id: Optional[int] = None
    telegram_username: Optional[str] = None


class TeacherOut(TeacherBase):
    model_config = ConfigDict(from_attributes=True)

    id: int
    created_at: datetime
