from app.crud.base import CRUDBase
from app.models.subject import Subject
from app.schemas.subject import SubjectCreate, SubjectUpdate

subject = CRUDBase[Subject, SubjectCreate, SubjectUpdate](Subject)
