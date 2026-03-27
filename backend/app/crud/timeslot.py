from app.crud.base import CRUDBase
from app.models.timeslot import TimeSlot
from app.schemas.timeslot import TimeSlotCreate, TimeSlotUpdate

timeslot = CRUDBase[TimeSlot, TimeSlotCreate, TimeSlotUpdate](TimeSlot)
