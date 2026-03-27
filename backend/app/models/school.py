from datetime import datetime

from sqlalchemy import Column, DateTime, Integer, String
from sqlalchemy.orm import relationship

from app.models.base import Base


class School(Base):
    __tablename__ = "schools"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(255), nullable=False)
    city = Column(String(100), nullable=True)
    address = Column(String(500), nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)

    users = relationship("User", back_populates="school")
    teachers = relationship("Teacher", back_populates="school")
    subjects = relationship("Subject", back_populates="school")
    classes = relationship("SchoolClass", back_populates="school")
    rooms = relationship("Room", back_populates="school")
