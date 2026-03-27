from sqlalchemy import Column, ForeignKey, Integer, UniqueConstraint
from sqlalchemy.orm import relationship

from app.models.base import Base


class ScheduleEntry(Base):
    __tablename__ = "schedule_entries"
    __table_args__ = (
        # Один класс не может быть в двух местах одновременно
        UniqueConstraint("class_id", "timeslot_id", name="uq_class_timeslot"),
        # Один учитель не может вести два урока одновременно
        UniqueConstraint("teacher_id", "timeslot_id", name="uq_teacher_timeslot"),
        # Один кабинет не может использоваться дважды
        UniqueConstraint("room_id", "timeslot_id", name="uq_room_timeslot"),
    )

    id = Column(Integer, primary_key=True, index=True)
    class_id = Column(Integer, ForeignKey("classes.id"), nullable=False)
    subject_id = Column(Integer, ForeignKey("subjects.id"), nullable=False)
    teacher_id = Column(Integer, ForeignKey("teachers.id"), nullable=False)
    room_id = Column(Integer, ForeignKey("rooms.id"), nullable=False)
    timeslot_id = Column(Integer, ForeignKey("timeslots.id"), nullable=False)

    school_class = relationship("SchoolClass", back_populates="schedule_entries")
    subject = relationship("Subject", back_populates="schedule_entries")
    teacher = relationship("Teacher", back_populates="schedule_entries")
    room = relationship("Room", back_populates="schedule_entries")
    timeslot = relationship("TimeSlot", back_populates="schedule_entries")
    substitutions = relationship("Substitution", back_populates="schedule_entry")
