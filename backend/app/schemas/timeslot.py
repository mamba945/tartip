from datetime import time
from typing import Optional

from pydantic import BaseModel, ConfigDict, field_validator


class TimeSlotBase(BaseModel):
    day_of_week: int    # 0 = Пн, 6 = Вс
    lesson_number: int  # 1-8
    start_time: time
    end_time: time

    @field_validator("day_of_week")
    @classmethod
    def validate_day(cls, v: int) -> int:
        if not 0 <= v <= 6:
            raise ValueError("day_of_week must be between 0 (Mon) and 6 (Sun)")
        return v

    @field_validator("lesson_number")
    @classmethod
    def validate_lesson(cls, v: int) -> int:
        if not 1 <= v <= 8:
            raise ValueError("lesson_number must be between 1 and 8")
        return v


class TimeSlotCreate(TimeSlotBase):
    pass


class TimeSlotUpdate(BaseModel):
    start_time: Optional[time] = None
    end_time: Optional[time] = None


class TimeSlotOut(TimeSlotBase):
    model_config = ConfigDict(from_attributes=True)

    id: int
