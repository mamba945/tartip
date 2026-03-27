from sqlalchemy import Column, Integer, SmallInteger, Time, UniqueConstraint
from sqlalchemy.orm import relationship

from app.models.base import Base


class TimeSlot(Base):
    """
    Слот урока. Общий для всех школ.
    day_of_week: 0 = Понедельник, 6 = Воскресенье
    lesson_number: 1-8
    """

    __tablename__ = "timeslots"
    __table_args__ = (
        UniqueConstraint("day_of_week", "lesson_number", name="uq_timeslot_day_lesson"),
    )

    id = Column(Integer, primary_key=True, index=True)
    day_of_week = Column(SmallInteger, nullable=False)
    lesson_number = Column(SmallInteger, nullable=False)
    start_time = Column(Time, nullable=False)
    end_time = Column(Time, nullable=False)

    schedule_entries = relationship("ScheduleEntry", back_populates="timeslot")
