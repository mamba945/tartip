from pydantic import BaseModel, ConfigDict


class ScheduleEntryBase(BaseModel):
    class_id: int
    subject_id: int
    teacher_id: int
    room_id: int
    timeslot_id: int


class ScheduleEntryCreate(ScheduleEntryBase):
    pass


class ScheduleEntryUpdate(BaseModel):
    subject_id: int | None = None
    teacher_id: int | None = None
    room_id: int | None = None
    timeslot_id: int | None = None


class ScheduleEntryOut(ScheduleEntryBase):
    model_config = ConfigDict(from_attributes=True)

    id: int
