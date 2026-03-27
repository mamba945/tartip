import enum
from datetime import datetime

from sqlalchemy import Column, Date, DateTime, Enum, ForeignKey, Integer, String
from sqlalchemy.orm import relationship

from app.models.base import Base


class SubstitutionStatus(str, enum.Enum):
    PENDING = "pending"
    CONFIRMED = "confirmed"
    CANCELLED = "cancelled"


class Substitution(Base):
    __tablename__ = "substitutions"

    id = Column(Integer, primary_key=True, index=True)
    schedule_entry_id = Column(Integer, ForeignKey("schedule_entries.id"), nullable=False)
    original_teacher_id = Column(Integer, ForeignKey("teachers.id"), nullable=False)
    substitute_teacher_id = Column(Integer, ForeignKey("teachers.id"), nullable=True)
    date = Column(Date, nullable=False)
    status = Column(
        Enum(SubstitutionStatus, name="substitutionstatus", values_callable=lambda obj: [e.value for e in obj]),
        nullable=False,
        default=SubstitutionStatus.PENDING,
    )
    reason = Column(String(500), nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)

    schedule_entry = relationship("ScheduleEntry", back_populates="substitutions")
    original_teacher = relationship("Teacher", foreign_keys=[original_teacher_id])
    substitute_teacher = relationship("Teacher", foreign_keys=[substitute_teacher_id])
