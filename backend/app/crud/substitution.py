from datetime import date
from typing import List

from sqlalchemy.orm import Session

from app.crud.base import CRUDBase
from app.models.substitution import Substitution
from app.schemas.substitution import SubstitutionCreate, SubstitutionUpdate


class CRUDSubstitution(CRUDBase[Substitution, SubstitutionCreate, SubstitutionUpdate]):
    def get_by_date(self, db: Session, date: date) -> List[Substitution]:
        return db.query(Substitution).filter(Substitution.date == date).all()

    def get_by_teacher(self, db: Session, teacher_id: int) -> List[Substitution]:
        return (
            db.query(Substitution)
            .filter(
                (Substitution.original_teacher_id == teacher_id)
                | (Substitution.substitute_teacher_id == teacher_id)
            )
            .all()
        )


substitution = CRUDSubstitution(Substitution)
