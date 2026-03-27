from datetime import datetime
from typing import Optional

from pydantic import BaseModel, ConfigDict


class SchoolBase(BaseModel):
    name: str
    city: Optional[str] = None
    address: Optional[str] = None


class SchoolCreate(SchoolBase):
    pass


class SchoolUpdate(BaseModel):
    name: Optional[str] = None
    city: Optional[str] = None
    address: Optional[str] = None


class SchoolOut(SchoolBase):
    model_config = ConfigDict(from_attributes=True)

    id: int
    created_at: datetime
