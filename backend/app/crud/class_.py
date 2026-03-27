from app.crud.base import CRUDBase
from app.models.class_ import SchoolClass
from app.schemas.class_ import SchoolClassCreate, SchoolClassUpdate

class_ = CRUDBase[SchoolClass, SchoolClassCreate, SchoolClassUpdate](SchoolClass)
