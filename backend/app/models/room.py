from sqlalchemy import Integer, ForeignKey, Column, String
from sqlalchemy.orm import relationship

from app.models.base import Base


class Room(Base):
    __tablename__ = "rooms"

    id = Column(Integer, primary_key=True, index=True)
    school_id = Column(Integer, ForeignKey("schools.id"), nullable=False)
    number = Column(String(20), nullable=False)
    capacity = Column(Integer, nullable=True)

    school = relationship("School", back_populates="rooms")
    schedule_entries = relationship("ScheduleEntry", back_populates="room")
