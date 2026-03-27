from typing import Optional

from pydantic import BaseModel, ConfigDict


class RoomBase(BaseModel):
    number: str
    school_id: int
    capacity: Optional[int] = None


class RoomCreate(RoomBase):
    pass


class RoomUpdate(BaseModel):
    number: Optional[str] = None
    capacity: Optional[int] = None


class RoomOut(RoomBase):
    model_config = ConfigDict(from_attributes=True)

    id: int
