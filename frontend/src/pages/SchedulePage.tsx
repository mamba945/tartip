import { useEffect, useState } from 'react'
import {
  api,
  type ScheduleEntry,
  type SchoolClass,
  type Subject,
  type Teacher,
  type Room,
  type TimeSlot,
  type Substitution,
} from '../api/client'
import PageHeader from '../components/PageHeader'

const DAYS = ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб']
const DAY_NAMES = ['Понедельник', 'Вторник', 'Среда', 'Четверг', 'Пятница', 'Суббота']
const LESSONS = [1, 2, 3, 4, 5, 6, 7, 8]

function fmt(time: string) {
  return time.slice(0, 5)
}

interface Cell {
  entry: ScheduleEntry
  subject: Subject
  teacher: Teacher
  room: Room
  slot: TimeSlot
}

function todayStr() {
  return new Date().toISOString().slice(0, 10)
}

export default function SchedulePage() {
  const [classes, setClasses] = useState<SchoolClass[]>([])
  const [selectedClassId, setSelectedClassId] = useState<number | null>(null)
  const [selectedDate, setSelectedDate] = useState<string>(todayStr())

  const [entries, setEntries] = useState<ScheduleEntry[]>([])
  const [subjects, setSubjects] = useState<Map<number, Subject>>(new Map())
  const [teachers, setTeachers] = useState<Map<number, Teacher>>(new Map())
  const [rooms, setRooms] = useState<Map<number, Room>>(new Map())
  const [slots, setSlots] = useState<Map<number, TimeSlot>>(new Map())
  const [substitutions, setSubstitutions] = useState<Map<number, Substitution>>(new Map())

  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [mobileDay, setMobileDay] = useState(0)

  useEffect(() => {
    Promise.all([
      api.get<SchoolClass[]>('/api/v1/classes/'),
      api.get<Subject[]>('/api/v1/subjects/'),
      api.get<Teacher[]>('/api/v1/teachers/'),
      api.get<Room[]>('/api/v1/rooms/'),
      api.get<TimeSlot[]>('/api/v1/timeslots/'),
    ])
      .then(([cls, subj, teach, rm, sl]) => {
        setClasses(cls.sort((a, b) => a.grade - b.grade || a.name.localeCompare(b.name, 'ru')))
        setSubjects(new Map(subj.map((s) => [s.id, s])))
        setTeachers(new Map(teach.map((t) => [t.id, t])))
        setRooms(new Map(rm.map((r) => [r.id, r])))
        setSlots(new Map(sl.map((s) => [s.id, s])))
      })
      .catch((err: Error) => setError(err.message))
  }, [])

  useEffect(() => {
    if (selectedClassId === null) {
      setEntries([])
      setSubstitutions(new Map())
      return
    }
    setLoading(true)
    setError('')
    Promise.all([
      api.get<ScheduleEntry[]>(`/api/v1/schedule-entries/?class_id=${selectedClassId}`),
      selectedDate
        ? api.get<Substitution[]>(`/api/v1/substitutions/?date=${selectedDate}`)
        : Promise.resolve([] as Substitution[]),
    ])
      .then(([ents, subs]) => {
        setEntries(ents)
        setSubstitutions(new Map(
          subs
            .filter((s) => s.status !== 'cancelled')
            .map((s) => [s.schedule_entry_id, s]),
        ))
      })
      .catch((err: Error) => setError(err.message))
      .finally(() => setLoading(false))
  }, [selectedClassId, selectedDate])


  const grid = new Map<string, Cell>()
  for (const entry of entries) {
    const slot = slots.get(entry.timeslot_id)
    const subject = subjects.get(entry.subject_id)
    const teacher = teachers.get(entry.teacher_id)
    const room = rooms.get(entry.room_id)
    if (slot && subject && teacher && room) {
      grid.set(`${slot.day_of_week}-${slot.lesson_number}`, {
        entry,
        subject,
        teacher,
        room,
        slot,
      })
    }
  }

  return (
    <div className="p-8">
      <PageHeader
        title="Расписание"
        subtitle="Недельное расписание по классу"
      />

      {error && (
        <div
          className="rounded px-4 py-3 text-sm mb-4"
          style={{
            background: 'rgba(239,68,68,0.1)',
            border: '1px solid rgba(239,68,68,0.3)',
            color: '#f87171',
          }}
        >
          {error}
        </div>
      )}

      {/* Filters */}
      <div className="mb-6 flex flex-wrap items-center gap-4">
        <label
          className="text-sm font-medium"
          style={{ color: 'var(--text-secondary)' }}
        >
          Класс:
        </label>
        <select
          value={selectedClassId ?? ''}
          onChange={(e) =>
            setSelectedClassId(e.target.value ? Number(e.target.value) : null)
          }
          className="select-dark px-4 py-2.5 text-sm"
        >
          <option value="">— выберите класс —</option>
          {classes.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>

        <label
          className="text-sm font-medium"
          style={{ color: 'var(--text-secondary)' }}
        >
          Дата:
        </label>
        <input
          type="date"
          value={selectedDate}
          onChange={(e) => setSelectedDate(e.target.value)}
          className="select-dark px-4 py-2.5 text-sm"
        />
      </div>

      {loading && (
        <p className="text-sm" style={{ color: 'var(--text-muted)' }}>
          Загрузка...
        </p>
      )}

      {!loading && selectedClassId === null && (
        <div
          className="glass-card px-8 py-16 text-center text-sm"
          style={{ color: 'var(--text-muted)' }}
        >
          Выберите класс для отображения расписания
        </div>
      )}

      {!loading && selectedClassId !== null && (
        <>
          {/* Desktop: full week table */}
          <div className="schedule-desktop overflow-auto glass-card" style={{ borderRadius: '1rem' }}>
            <table
              className="w-full text-sm"
              style={{ borderCollapse: 'collapse' }}
            >
              <thead>
                <tr>
                  <th
                    className="text-left px-4 py-3 text-xs font-semibold uppercase tracking-wider w-20"
                    style={{
                      background: 'rgba(255,255,255,0.025)',
                      borderBottom: '1px solid var(--border-subtle)',
                      color: 'var(--text-muted)',
                    }}
                  >
                    Урок
                  </th>
                  {DAYS.map((d) => (
                    <th
                      key={d}
                      className="px-3 py-3 text-xs font-semibold uppercase tracking-wider text-center"
                      style={{
                        background: 'rgba(255,255,255,0.025)',
                        borderBottom: '1px solid var(--border-subtle)',
                        color: 'var(--text-secondary)',
                      }}
                    >
                      {d}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {LESSONS.map((lesson) => {
                  const timeSlot = [...slots.values()].find(
                    (s) => s.lesson_number === lesson,
                  )
                  return (
                    <tr key={lesson}>
                      <td
                        className="px-4 py-3 text-center"
                        style={{ borderBottom: '1px solid var(--border-subtle)' }}
                      >
                        <span
                          className="font-bold text-base"
                          style={{ color: 'var(--text-primary)' }}
                        >
                          {lesson}
                        </span>
                        {timeSlot && (
                          <div
                            className="text-xs mt-0.5"
                            style={{ color: 'var(--text-muted)' }}
                          >
                            {fmt(timeSlot.start_time)}
                          </div>
                        )}
                      </td>
                      {DAYS.map((_, dayIdx) => {
                        const cell = grid.get(`${dayIdx}-${lesson}`)
                        return (
                          <td
                            key={dayIdx}
                            className="px-3 py-3 align-top"
                            style={{
                              borderBottom: '1px solid var(--border-subtle)',
                              borderLeft: '1px solid var(--border-subtle)',
                              minWidth: '130px',
                            }}
                          >
                            {cell ? (() => {
                              const sub = substitutions.get(cell.entry.id)
                              const subTeacher = sub?.substitute_teacher_id
                                ? teachers.get(sub.substitute_teacher_id)
                                : null
                              const displayTeacher = subTeacher ?? cell.teacher
                              return (
                                <div>
                                  <div
                                    className="font-semibold text-sm"
                                    style={{ color: 'var(--accent)' }}
                                  >
                                    {cell.subject.name}
                                  </div>
                                  <div className="text-xs mt-0.5 flex items-center gap-1 flex-wrap">
                                    <span style={{ color: 'var(--text-secondary)' }}>
                                      {displayTeacher.last_name}{' '}
                                      {displayTeacher.first_name[0]}.
                                    </span>
                                    {sub && (
                                      <span
                                        className="font-medium"
                                        style={{ color: '#f97316' }}
                                      >
                                        замена
                                      </span>
                                    )}
                                  </div>
                                  <div
                                    className="text-xs mt-0.5 inline-flex items-center gap-1"
                                    style={{ color: 'var(--text-muted)' }}
                                  >
                                    <svg
                                      viewBox="0 0 24 24"
                                      className="w-3 h-3"
                                      fill="none"
                                      stroke="currentColor"
                                      strokeWidth="2"
                                    >
                                      <path d="M3 21h18M5 21V7l8-4v18M19 21V11l-6-4" />
                                    </svg>
                                    {cell.room.number}
                                  </div>
                                </div>
                              )
                            })() : null}
                          </td>
                        )
                      })}
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>

          {/* Mobile: single day view */}
          <div className="schedule-mobile">
            {/* Day navigation */}
            <div
              className="flex items-center justify-between mb-4 rounded px-4 py-3"
              style={{ background: 'var(--bg-card)', border: '1px solid var(--border-subtle)' }}
            >
              <button
                onClick={() => setMobileDay((d) => Math.max(0, d - 1))}
                disabled={mobileDay === 0}
                className="p-2 rounded transition-all"
                style={{
                  color: mobileDay === 0 ? 'var(--text-muted)' : 'var(--text-secondary)',
                  opacity: mobileDay === 0 ? 0.4 : 1,
                }}
              >
                <svg viewBox="0 0 24 24" className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                  <polyline points="15 18 9 12 15 6" />
                </svg>
              </button>
              <span className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>
                {DAY_NAMES[mobileDay]}
              </span>
              <button
                onClick={() => setMobileDay((d) => Math.min(DAYS.length - 1, d + 1))}
                disabled={mobileDay === DAYS.length - 1}
                className="p-2 rounded transition-all"
                style={{
                  color: mobileDay === DAYS.length - 1 ? 'var(--text-muted)' : 'var(--text-secondary)',
                  opacity: mobileDay === DAYS.length - 1 ? 0.4 : 1,
                }}
              >
                <svg viewBox="0 0 24 24" className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                  <polyline points="9 18 15 12 9 6" />
                </svg>
              </button>
            </div>

            {/* Lessons for selected day */}
            <div className="space-y-2">
              {LESSONS.map((lesson) => {
                const timeSlot = [...slots.values()].find((s) => s.lesson_number === lesson)
                const cell = grid.get(`${mobileDay}-${lesson}`)
                if (!cell) return null
                const sub = substitutions.get(cell.entry.id)
                const subTeacher = sub?.substitute_teacher_id
                  ? teachers.get(sub.substitute_teacher_id)
                  : null
                const displayTeacher = subTeacher ?? cell.teacher
                return (
                  <div
                    key={lesson}
                    className="glass-card px-4 py-3 flex items-start gap-3"
                  >
                    <div className="text-center shrink-0" style={{ minWidth: '2rem' }}>
                      <span className="font-bold text-base" style={{ color: 'var(--text-primary)' }}>
                        {lesson}
                      </span>
                      {timeSlot && (
                        <div className="text-xs" style={{ color: 'var(--text-muted)' }}>
                          {fmt(timeSlot.start_time)}
                        </div>
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="font-semibold text-sm" style={{ color: 'var(--accent)' }}>
                        {cell.subject.name}
                      </div>
                      <div className="text-xs mt-0.5 flex items-center gap-1 flex-wrap">
                        <span style={{ color: 'var(--text-secondary)' }}>
                          {displayTeacher.last_name} {displayTeacher.first_name[0]}.
                        </span>
                        {sub && (
                          <span className="font-medium" style={{ color: '#f97316' }}>
                            замена
                          </span>
                        )}
                      </div>
                      <div className="text-xs mt-0.5 inline-flex items-center gap-1" style={{ color: 'var(--text-muted)' }}>
                        <svg viewBox="0 0 24 24" className="w-3 h-3" fill="none" stroke="currentColor" strokeWidth="2">
                          <path d="M3 21h18M5 21V7l8-4v18M19 21V11l-6-4" />
                        </svg>
                        {cell.room.number}
                      </div>
                    </div>
                  </div>
                )
              })}
              {LESSONS.every((lesson) => !grid.get(`${mobileDay}-${lesson}`)) && (
                <div
                  className="glass-card px-8 py-12 text-center text-sm"
                  style={{ color: 'var(--text-muted)' }}
                >
                  Нет уроков в этот день
                </div>
              )}
            </div>
          </div>
        </>
      )}
    </div>
  )
}
