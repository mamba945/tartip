from typing import Optional

from pydantic import BaseModel, ConfigDict


class SubjectBase(BaseModel):
    name: str
    school_id: int


class SubjectCreate(SubjectBase):
    pass


class SubjectUpdate(BaseModel):
    name: Optional[str] = None


class SubjectOut(SubjectBase):
    model_config = ConfigDict(from_attributes=True)

    id: int
