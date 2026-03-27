from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.routers import (
    auth,
    classes,
    rooms,
    schedule_entries,
    schools,
    subjects,
    substitutions,
    teachers,
    timeslots,
    users,
)

app = FastAPI(
    title="Tartip API",
    description="API для управления расписанием казахстанских школ",
    version="0.1.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth.router, prefix="/api/v1/auth", tags=["auth"])
app.include_router(schools.router, prefix="/api/v1/schools", tags=["schools"])
app.include_router(users.router, prefix="/api/v1/users", tags=["users"])
app.include_router(teachers.router, prefix="/api/v1/teachers", tags=["teachers"])
app.include_router(subjects.router, prefix="/api/v1/subjects", tags=["subjects"])
app.include_router(classes.router, prefix="/api/v1/classes", tags=["classes"])
app.include_router(rooms.router, prefix="/api/v1/rooms", tags=["rooms"])
app.include_router(timeslots.router, prefix="/api/v1/timeslots", tags=["timeslots"])
app.include_router(
    schedule_entries.router,
    prefix="/api/v1/schedule-entries",
    tags=["schedule-entries"],
)
app.include_router(
    substitutions.router,
    prefix="/api/v1/substitutions",
    tags=["substitutions"],
)


@app.get("/health", tags=["health"])
def health() -> dict:
    return {"status": "ok"}
