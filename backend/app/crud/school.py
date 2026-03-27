from app.crud.base import CRUDBase
from app.models.school import School
from app.schemas.school import SchoolCreate, SchoolUpdate

school = CRUDBase[School, SchoolCreate, SchoolUpdate](School)
