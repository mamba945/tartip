from typing import List

from sqlalchemy.orm import Session

from app.crud.base import CRUDBase
from app.models.teacher import Teacher
from app.schemas.teacher import TeacherCreate, TeacherUpdate


class CRUDTeacher(CRUDBase[Teacher, TeacherCreate, TeacherUpdate]):
    def get_by_school(self, db: Session, school_id: int) -> List[Teacher]:
        return db.query(Teacher).filter(Teacher.school_id == school_id).all()


teacher = CRUDTeacher(Teacher)
