from typing import Optional

from pydantic import BaseModel, ConfigDict


class SchoolClassBase(BaseModel):
    name: str    # 7А, 8Б, etc.
    grade: int   # 7, 8, etc.
    school_id: int


class SchoolClassCreate(SchoolClassBase):
    pass


class SchoolClassUpdate(BaseModel):
    name: Optional[str] = None
    grade: Optional[int] = None


class SchoolClassOut(SchoolClassBase):
    model_config = ConfigDict(from_attributes=True)

    id: int
