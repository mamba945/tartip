from sqlalchemy import Column, ForeignKey, Integer, SmallInteger, String
from sqlalchemy.orm import relationship

from app.models.base import Base


class SchoolClass(Base):
    __tablename__ = "classes"

    id = Column(Integer, primary_key=True, index=True)
    school_id = Column(Integer, ForeignKey("schools.id"), nullable=False)
    name = Column(String(20), nullable=False)       # 7А, 8Б, etc.
    grade = Column(SmallInteger, nullable=False)    # 7, 8, etc.

    school = relationship("School", back_populates="classes")
    schedule_entries = relationship("ScheduleEntry", back_populates="school_class")
