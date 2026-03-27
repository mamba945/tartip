"""
Seed script for School #1 test data.
Run with: docker compose exec backend python seed.py
"""
from datetime import time

from sqlalchemy.orm import Session

from app.database import SessionLocal
from app.models.class_ import SchoolClass
from app.models.room import Room
from app.models.schedule_entry import ScheduleEntry
from app.models.school import School
from app.models.subject import Subject
from app.models.teacher import Teacher
from app.models.timeslot import TimeSlot
from app.models.user import User
from app.security import hash_password


# ---------------------------------------------------------------------------
# Data definitions
# ---------------------------------------------------------------------------

SCHOOL_NAME = "Школа №1"

TEACHERS = [
    {"first_name": "Алексей", "last_name": "Иванов", "telegram_username": "@Igtshoe"},
    {"first_name": "Мария", "last_name": "Петрова"},
    {"first_name": "Дмитрий", "last_name": "Сидоров"},
    {"first_name": "Елена", "last_name": "Козлова"},
    {"first_name": "Сергей", "last_name": "Новиков"},
]

SUBJECT_NAMES = ["Математика", "Русский язык", "Физика", "Химия", "Биология"]

CLASSES = [
    {"name": "7А", "grade": 7},
    {"name": "7Б", "grade": 7},
    {"name": "8А", "grade": 8},
]

ROOMS = [
    {"number": "101", "capacity": 30},
    {"number": "202", "capacity": 30},
    {"number": "Спортзал", "capacity": 60},
]

# Standard Russian school bell schedule (lessons 1-6)
LESSON_TIMES = [
    (1, time(8, 0),  time(8, 45)),
    (2, time(8, 55), time(9, 40)),
    (3, time(9, 50), time(10, 35)),
    (4, time(10, 55), time(11, 40)),
    (5, time(11, 50), time(12, 35)),
    (6, time(12, 45), time(13, 30)),
]

# ---------------------------------------------------------------------------
# Schedule layout
#
# For each lesson period (1-6), assign one subject/teacher to each class.
# Classes always use the same room: 7А→101, 7Б→202, 8А→Спортзал.
# Subject indices: 0=Math, 1=Russ, 2=Physics, 3=Chemistry, 4=Biology
# Teacher index == subject index (teacher i specialises in subject i).
#
# Rotation ensures no two classes share the same teacher in the same period:
#   Period p → 7А gets subject p%5, 7Б gets (p+1)%5, 8А gets (p+2)%5
# ---------------------------------------------------------------------------

def build_schedule_entries(classes, subjects, teachers, rooms, timeslots):
    """Return list of ScheduleEntry objects (not yet added to session)."""
    class_map = {c.name: c for c in classes}
    subject_map = {s.name: s for s in subjects}
    teacher_map = {t.last_name: t for t in teachers}
    room_map = {r.number: r for r in rooms}
    # timeslots keyed by (day_of_week, lesson_number)
    slot_map = {(ts.day_of_week, ts.lesson_number): ts for ts in timeslots}

    # teacher[i] teaches subject[i]
    subject_list = SUBJECT_NAMES          # index 0-4
    teacher_list = [t["last_name"] for t in TEACHERS]  # index 0-4

    class_order = ["7А", "7Б", "8А"]
    room_order  = ["101", "202", "Спортзал"]

    entries = []
    for day in range(5):           # 0=Mon .. 4=Fri
        for lesson_num, _, _ in LESSON_TIMES:
            slot = slot_map[(day, lesson_num)]
            period_idx = lesson_num - 1  # 0-based

            for class_offset, class_name in enumerate(class_order):
                subj_idx = (period_idx + class_offset) % 5
                subj_name = subject_list[subj_idx]
                teacher_last = teacher_list[subj_idx]
                room_number = room_order[class_offset]

                entries.append(ScheduleEntry(
                    class_id=class_map[class_name].id,
                    subject_id=subject_map[subj_name].id,
                    teacher_id=teacher_map[teacher_last].id,
                    room_id=room_map[room_number].id,
                    timeslot_id=slot.id,
                ))

    return entries


# ---------------------------------------------------------------------------
# Timeslot helpers (timeslots are global / shared across schools)
# ---------------------------------------------------------------------------

def get_or_create_timeslot(db: Session, day: int, lesson_num: int,
                            start: time, end: time) -> TimeSlot:
    ts = (
        db.query(TimeSlot)
        .filter_by(day_of_week=day, lesson_number=lesson_num)
        .first()
    )
    if not ts:
        ts = TimeSlot(
            day_of_week=day,
            lesson_number=lesson_num,
            start_time=start,
            end_time=end,
        )
        db.add(ts)
        db.flush()
    return ts


# ---------------------------------------------------------------------------
# Main
# ---------------------------------------------------------------------------

def seed():
    db: Session = SessionLocal()
    try:
        # Guard: abort if school already exists
        existing = db.query(School).filter_by(name=SCHOOL_NAME).first()
        if existing:
            print(f"[seed] School '{SCHOOL_NAME}' already exists (id={existing.id}). "
                  "Skipping. Delete the school and its data first to re-seed.")
            return

        print(f"[seed] Creating school '{SCHOOL_NAME}'...")
        school = School(
            name=SCHOOL_NAME,
            city="Алматы",
            address="ул. Абая, 1",
        )
        db.add(school)
        db.flush()

        # Admin user
        admin = User(
            school_id=school.id,
            full_name="Администратор Школы",
            email="admin@gmail.com",
            hashed_password=hash_password("admin1234"),
        )
        db.add(admin)

        # Zavuch (deputy principal) user
        ZAVUCH_EMAIL = "zavuch@gmail.com"
        ZAVUCH_PASSWORD = "admin123"
        zavuch = User(
            school_id=school.id,
            full_name="Завуч Школы №1",
            email=ZAVUCH_EMAIL,
            hashed_password=hash_password(ZAVUCH_PASSWORD),
        )
        db.add(zavuch)

        # Teachers
        print("[seed] Creating 5 teachers...")
        teachers = []
        for t in TEACHERS:
            teacher = Teacher(school_id=school.id, **t)
            db.add(teacher)
            teachers.append(teacher)
        db.flush()

        # Subjects
        print("[seed] Creating 5 subjects...")
        subjects = []
        for name in SUBJECT_NAMES:
            subj = Subject(school_id=school.id, name=name)
            db.add(subj)
            subjects.append(subj)
        db.flush()

        # Classes
        print("[seed] Creating 3 classes...")
        classes = []
        for c in CLASSES:
            klass = SchoolClass(school_id=school.id, **c)
            db.add(klass)
            classes.append(klass)
        db.flush()

        # Rooms
        print("[seed] Creating 3 rooms...")
        rooms = []
        for r in ROOMS:
            room = Room(school_id=school.id, **r)
            db.add(room)
            rooms.append(room)
        db.flush()

        # Timeslots (global, use get_or_create)
        print("[seed] Creating timeslots (Mon-Fri, lessons 1-6)...")
        timeslots = []
        for day in range(5):
            for lesson_num, start, end in LESSON_TIMES:
                ts = get_or_create_timeslot(db, day, lesson_num, start, end)
                timeslots.append(ts)

        # Schedule entries
        print("[seed] Building weekly schedule (90 entries)...")
        entries = build_schedule_entries(classes, subjects, teachers, rooms, timeslots)
        db.add_all(entries)

        db.commit()

        day_names = ["Пн", "Вт", "Ср", "Чт", "Пт"]
        print("\n[seed] Done! Summary:")
        print(f"  School   : {school.name} (id={school.id})")
        print(f"  Admin    : {admin.email} / admin1234")
        print(f"  Zavuch   : {zavuch.email} / {ZAVUCH_PASSWORD}")
        print(f"  Teachers : {len(teachers)}")
        print(f"  Subjects : {len(subjects)}")
        print(f"  Classes  : {len(classes)}")
        print(f"  Rooms    : {len(rooms)}")
        print(f"  Timeslots: {len(timeslots)} ({', '.join(day_names)} × 6 уроков)")
        print(f"  Schedule : {len(entries)} записей")

    except Exception:
        db.rollback()
        raise
    finally:
        db.close()


if __name__ == "__main__":
    seed()
