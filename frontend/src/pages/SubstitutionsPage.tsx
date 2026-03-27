import { useEffect, useState } from 'react'
import { RefreshCw } from 'lucide-react'
import {
  api,
  type Substitution,
  type Teacher,
  type ScheduleEntry,
  type Subject,
  type TimeSlot,
} from '../api/client'
import PageHeader from '../components/PageHeader'
import StatusBadge from '../components/StatusBadge'

export default function SubstitutionsPage() {
  const [substitutions, setSubstitutions] = useState<Substitution[]>([])
  const [teacherMap, setTeacherMap] = useState<Map<number, Teacher>>(new Map())
  const [teacherList, setTeacherList] = useState<Teacher[]>([])
  const [entryMap, setEntryMap] = useState<Map<number, ScheduleEntry>>(new Map())
  const [subjectMap, setSubjectMap] = useState<Map<number, Subject>>(new Map())
  const [timeslotMap, setTimeslotMap] = useState<Map<number, TimeSlot>>(new Map())

  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const [filterDate, setFilterDate] = useState('')

  const [selDate, setSelDate] = useState('')
  const [absentTeacherId, setAbsentTeacherId] = useState<number | null>(null)
  const [availableMap, setAvailableMap] = useState<Map<number, Teacher[]>>(new Map())
  const [loadingAvailable, setLoadingAvailable] = useState<Set<number>>(new Set())
  const [creating, setCreating] = useState<Set<number>>(new Set())
  const [assigningAll, setAssigningAll] = useState(false)
  const [cancelling, setCancelling] = useState<Set<number>>(new Set())
  const [entryErrors, setEntryErrors] = useState<Map<number, string>>(new Map())

  useEffect(() => {
    Promise.all([
      api.get<Substitution[]>('/api/v1/substitutions/'),
      api.get<Teacher[]>('/api/v1/teachers/'),
      api.get<ScheduleEntry[]>('/api/v1/schedule-entries/'),
      api.get<Subject[]>('/api/v1/subjects/'),
      api.get<TimeSlot[]>('/api/v1/timeslots/'),
    ])
      .then(([subs, teach, ents, subj, slots]) => {
        setSubstitutions(subs.sort((a, b) => (b.date > a.date ? 1 : -1)))
        setTeacherMap(new Map(teach.map((t) => [t.id, t])))
        setTeacherList([...teach].sort((a, b) => a.last_name.localeCompare(b.last_name)))
        setEntryMap(new Map(ents.map((e) => [e.id, e])))
        setSubjectMap(new Map(subj.map((s) => [s.id, s])))
        setTimeslotMap(new Map(slots.map((s) => [s.id, s])))
      })
      .catch((err: Error) => setError(err.message))
      .finally(() => setLoading(false))
  }, [])

  useEffect(() => {
    setAvailableMap(new Map())
  }, [selDate, absentTeacherId])

  const filtered = filterDate
    ? substitutions.filter((s) => s.date === filterDate)
    : substitutions

  const dayOfWeek = selDate ? (new Date(selDate + 'T00:00:00').getDay() + 6) % 7 : null

  const teacherEntries =
    absentTeacherId != null && dayOfWeek !== null
      ? [...entryMap.values()]
          .filter(
            (e) =>
              e.teacher_id === absentTeacherId &&
              timeslotMap.get(e.timeslot_id)?.day_of_week === dayOfWeek,
          )
          .sort(
            (a, b) =>
              (timeslotMap.get(a.timeslot_id)?.lesson_number ?? 0) -
              (timeslotMap.get(b.timeslot_id)?.lesson_number ?? 0),
          )
      : []

  function teacherName(id: number) {
    const t = teacherMap.get(id)
    return t ? `${t.last_name} ${t.first_name}` : `Учитель #${id}`
  }

  function subjectName(entryId: number) {
    const entry = entryMap.get(entryId)
    if (!entry) return '—'
    return subjectMap.get(entry.subject_id)?.name ?? '—'
  }

  async function findAvailable(entryId: number) {
    setLoadingAvailable((prev) => new Set(prev).add(entryId))
    try {
      const teachers = await api.get<Teacher[]>(
        `/api/v1/substitutions/available-teachers?schedule_entry_id=${entryId}&date=${selDate}`,
      )
      setAvailableMap((prev) => new Map(prev).set(entryId, teachers))
    } catch {
      // ignore
    } finally {
      setLoadingAvailable((prev) => {
        const s = new Set(prev)
        s.delete(entryId)
        return s
      })
    }
  }

  async function assignAllSubstitutes() {
    setAssigningAll(true)
    try {
      for (const entry of teacherEntries) {
        try {
          const teachers = await api.get<Teacher[]>(
            `/api/v1/substitutions/available-teachers?schedule_entry_id=${entry.id}&date=${selDate}`,
          )
          if (teachers.length > 0) {
            const sub = await api.post<Substitution>('/api/v1/substitutions/', {
              schedule_entry_id: entry.id,
              original_teacher_id: entry.teacher_id,
              substitute_teacher_id: teachers[0].id,
              date: selDate,
              status: 'pending',
            })
            setSubstitutions((prev) => [sub, ...prev])
          }
        } catch {
          // continue with next entry
        }
      }
    } finally {
      setAssigningAll(false)
      setAvailableMap(new Map())
    }
  }

  async function cancelSubstitution(id: number) {
    if (!window.confirm('Отменить эту замену?')) return
    setCancelling((prev) => new Set(prev).add(id))
    try {
      const updated = await api.patch<Substitution>(`/api/v1/substitutions/${id}`, {
        status: 'cancelled',
      })
      setSubstitutions((prev) => prev.map((s) => (s.id === id ? updated : s)))
    } catch {
      // ignore
    } finally {
      setCancelling((prev) => {
        const s = new Set(prev)
        s.delete(id)
        return s
      })
    }
  }

  async function assignSubstitute(entry: ScheduleEntry, substituteId: number) {
    setCreating((prev) => new Set(prev).add(entry.id))
    setEntryErrors((prev) => { const m = new Map(prev); m.delete(entry.id); return m })
    try {
      const sub = await api.post<Substitution>('/api/v1/substitutions/', {
        schedule_entry_id: entry.id,
        original_teacher_id: entry.teacher_id,
        substitute_teacher_id: substituteId,
        date: selDate,
        status: 'pending',
      })
      setSubstitutions((prev) => [sub, ...prev])
      setAvailableMap((prev) => {
        const m = new Map(prev)
        m.delete(entry.id)
        return m
      })
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Ошибка при назначении замены'
      setEntryErrors((prev) => new Map(prev).set(entry.id, msg))
    } finally {
      setCreating((prev) => {
        const s = new Set(prev)
        s.delete(entry.id)
        return s
      })
    }
  }

  return (
    <div className="p-8">
      <PageHeader title="Замены" subtitle="Журнал замен учителей" />

      {error && (
        <div
          className="rounded px-4 py-3 text-sm mb-5"
          style={{
            background: 'rgba(239,68,68,0.1)',
            border: '1px solid rgba(239,68,68,0.3)',
            color: '#f87171',
          }}
        >
          {error}
        </div>
      )}

      {/* Create substitution panel */}
      <div className="glass-card p-6 mb-6">
        <div className="flex items-center gap-2 mb-5">
          <div
            className="w-7 h-7 rounded flex items-center justify-center"
            style={{ background: 'rgba(255,255,255,0.05)', border: '1px solid var(--border-subtle)', borderRadius: '4px' }}
          >
            <svg
              viewBox="0 0 24 24"
              className="w-3.5 h-3.5"
              fill="none"
              stroke="var(--text-secondary)"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <line x1="12" y1="5" x2="12" y2="19" />
              <line x1="5" y1="12" x2="19" y2="12" />
            </svg>
          </div>
          <h2 className="text-sm font-semibold" style={{ color: 'var(--accent)' }}>
            Назначить замену
          </h2>
        </div>

        <div className="flex flex-wrap items-end gap-4 mb-5">
          <div>
            <label
              className="block text-xs font-semibold mb-1.5 uppercase tracking-wider"
              style={{ color: 'var(--text-muted)' }}
            >
              Дата
            </label>
            <input
              type="date"
              value={selDate}
              onChange={(e) => {
                setSelDate(e.target.value)
                setAbsentTeacherId(null)
              }}
              className="input-dark px-3 py-2.5 text-sm"
            />
          </div>
          <div>
            <label
              className="block text-xs font-semibold mb-1.5 uppercase tracking-wider"
              style={{ color: 'var(--text-muted)' }}
            >
              Отсутствующий учитель
            </label>
            <select
              value={absentTeacherId ?? ''}
              onChange={(e) =>
                setAbsentTeacherId(e.target.value ? Number(e.target.value) : null)
              }
              disabled={!selDate}
              className="select-dark px-3 py-2.5 text-sm"
              style={{ minWidth: '220px' }}
            >
              <option value="">— выберите учителя —</option>
              {teacherList.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.last_name} {t.first_name}
                </option>
              ))}
            </select>
          </div>
        </div>

        {selDate && absentTeacherId != null && (
          teacherEntries.length === 0 ? (
            <p className="text-sm" style={{ color: 'var(--text-muted)' }}>
              Нет уроков на этот день.
            </p>
          ) : (
            <>
              <div className="flex justify-end mb-3">
                <button
                  onClick={assignAllSubstitutes}
                  disabled={assigningAll}
                  className="flex items-center gap-2 text-sm font-semibold px-5 py-2.5 rounded transition-all"
                  style={{
                    background: assigningAll ? 'rgba(91,106,208,0.4)' : 'var(--accent)',
                    color: '#fff',
                    border: 'none',
                    borderRadius: '4px',
                    cursor: assigningAll ? 'not-allowed' : 'pointer',
                  }}
                  onMouseEnter={(e) => { if (!assigningAll) e.currentTarget.style.background = '#4F5EC0' }}
                  onMouseLeave={(e) => { if (!assigningAll) e.currentTarget.style.background = 'var(--accent)' }}
                >
                  <RefreshCw size={14} />
                  {assigningAll ? 'Назначаю...' : 'Назначить замену на все уроки'}
                </button>
              </div>
            <div className="space-y-3">
              {teacherEntries.map((entry) => {
                const slot = timeslotMap.get(entry.timeslot_id)
                const available = availableMap.get(entry.id)
                const isLoadingAvail = loadingAvailable.has(entry.id)
                const entryError = entryErrors.get(entry.id)
                return (
                  <div
                    key={entry.id}
                    className="rounded p-4"
                    style={{
                      background: 'rgba(255,255,255,0.03)',
                      border: '1px solid var(--border-subtle)',
                    }}
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <span
                          className="px-2.5 py-1 rounded text-xs font-bold"
                          style={{
                            background: 'rgba(91,106,208,0.12)',
                            color: 'var(--accent)',
                            border: '1px solid rgba(91,106,208,0.2)',
                            borderRadius: '4px',
                          }}
                        >
                          {slot
                            ? `${slot.lesson_number} урок`
                            : `#${entry.id}`}
                        </span>
                        {slot && (
                          <span
                            className="text-xs"
                            style={{ color: 'var(--text-muted)' }}
                          >
                            {slot.start_time.slice(0, 5)}–{slot.end_time.slice(0, 5)}
                          </span>
                        )}
                        <span
                          className="text-sm font-medium"
                          style={{ color: 'var(--text-secondary)' }}
                        >
                          {subjectMap.get(entry.subject_id)?.name ?? '—'}
                        </span>
                      </div>
                      <button
                        onClick={() => findAvailable(entry.id)}
                        disabled={isLoadingAvail}
                        className="text-xs font-semibold px-3 py-1.5 rounded transition-all"
                        style={{
                          background: 'rgba(91,106,208,0.08)',
                          color: 'var(--accent)',
                          border: '1px solid rgba(91,106,208,0.2)',
                          borderRadius: '4px',
                          opacity: isLoadingAvail ? 0.5 : 1,
                        }}
                      >
                        {isLoadingAvail ? 'Поиск...' : 'Найти замену'}
                      </button>
                    </div>

                    {entryError && (
                      <p
                        className="mt-2 text-xs"
                        style={{ color: '#f87171' }}
                      >
                        {entryError}
                      </p>
                    )}

                    {available && (
                      <div
                        className="mt-3 pt-3"
                        style={{ borderTop: '1px solid var(--border-subtle)' }}
                      >
                        {available.length === 0 ? (
                          <p
                            className="text-sm"
                            style={{ color: 'var(--text-muted)' }}
                          >
                            Нет свободных учителей.
                          </p>
                        ) : (
                          <div className="flex flex-wrap gap-2">
                            {available.map((t) => (
                              <button
                                key={t.id}
                                onClick={() => assignSubstitute(entry, t.id)}
                                disabled={creating.has(entry.id)}
                                className="inline-flex items-center gap-2 text-sm px-3 py-1.5 rounded transition-all"
                                style={{
                                  background: 'rgba(34,197,94,0.08)',
                                  color: '#4ade80',
                                  border: '1px solid rgba(34,197,94,0.25)',
                                  opacity: creating.has(entry.id) ? 0.5 : 1,
                                }}
                                onMouseEnter={(e) => {
                                  if (!creating.has(entry.id)) {
                                    e.currentTarget.style.background = 'rgba(34,197,94,0.15)'
                                  }
                                }}
                                onMouseLeave={(e) => {
                                  e.currentTarget.style.background = 'rgba(34,197,94,0.08)'
                                }}
                              >
                                {t.last_name} {t.first_name}
                                <span
                                  className="text-xs font-semibold px-1.5 py-0.5 rounded"
                                  style={{
                                    background: 'rgba(34,197,94,0.15)',
                                    color: '#4ade80',
                                  }}
                                >
                                  Назначить
                                </span>
                              </button>
                            ))}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                )
              })}
            </div>
            </>
          )
        )}
      </div>

      {/* Filter bar */}
      <div
        className="flex items-center gap-3 mb-5 px-4 py-3 rounded"
        style={{ background: 'var(--bg-card)', border: '1px solid var(--border-subtle)' }}
      >
        <label
          className="text-xs font-semibold uppercase tracking-wider"
          style={{ color: 'var(--text-muted)' }}
        >
          Фильтр по дате:
        </label>
        <input
          type="date"
          value={filterDate}
          onChange={(e) => setFilterDate(e.target.value)}
          className="input-dark px-3 py-1.5 text-sm"
        />
        {filterDate && (
          <button
            onClick={() => setFilterDate('')}
            className="text-xs px-3 py-1.5 rounded transition-all"
            style={{
              background: 'rgba(255,255,255,0.05)',
              color: 'var(--text-muted)',
              border: '1px solid var(--border-subtle)',
            }}
          >
            Сбросить
          </button>
        )}
        <span
          className="ml-auto text-xs font-medium"
          style={{ color: 'var(--text-muted)' }}
        >
          {filtered.length} записей
        </span>
      </div>

      {loading && (
        <p className="text-sm" style={{ color: 'var(--text-muted)' }}>
          Загрузка...
        </p>
      )}

      {!loading && !error && (
        <div className="glass-card overflow-hidden table-wrap">
          <table className="table-dark">
            <thead>
              <tr>
                <th>Дата</th>
                <th>Предмет</th>
                <th>Отсутствующий</th>
                <th>Заменяющий</th>
                <th>Статус</th>
                <th>Причина</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={7}>
                    <div className="flex flex-col items-center gap-3 py-14 text-center">
                      <div
                        className="w-10 h-10 flex items-center justify-center"
                        style={{ background: 'rgba(255,255,255,0.05)', border: '1px solid var(--border-subtle)', borderRadius: '4px' }}
                      >
                        <RefreshCw size={16} strokeWidth={1.75} style={{ color: 'var(--text-muted)' }} />
                      </div>
                      <p className="text-sm font-medium" style={{ color: 'var(--text-secondary)' }}>
                        {filterDate ? 'Замен на выбранную дату нет' : 'Замен пока нет'}
                      </p>
                      <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                        {filterDate
                          ? 'Попробуйте выбрать другую дату или сбросить фильтр'
                          : 'Выберите дату и учителя выше, чтобы назначить замену'}
                      </p>
                    </div>
                  </td>
                </tr>
              ) : (
                filtered.map((s) => (
                  <tr key={s.id}>
                    <td
                      className="whitespace-nowrap"
                      style={{ color: 'var(--text-secondary)' }}
                    >
                      {new Date(s.date).toLocaleDateString('ru-KZ', {
                        day: '2-digit',
                        month: '2-digit',
                        year: 'numeric',
                      })}
                    </td>
                    <td className="font-medium">{subjectName(s.schedule_entry_id)}</td>
                    <td style={{ color: 'var(--text-secondary)' }}>
                      {teacherName(s.original_teacher_id)}
                    </td>
                    <td>
                      {s.substitute_teacher_id != null ? (
                        <span className="font-medium">
                          {teacherName(s.substitute_teacher_id)}
                        </span>
                      ) : (
                        <span style={{ color: 'var(--text-muted)' }}>Не назначен</span>
                      )}
                    </td>
                    <td>
                      <StatusBadge status={s.status} />
                    </td>
                    <td
                      className="max-w-[200px] truncate"
                      style={{ color: 'var(--text-muted)' }}
                    >
                      {s.reason ?? '—'}
                    </td>
                    <td>
                      {(s.status === 'pending' || s.status === 'confirmed') && (
                        <button
                          onClick={() => cancelSubstitution(s.id)}
                          disabled={cancelling.has(s.id)}
                          className="text-xs font-semibold px-3 py-1.5 rounded transition-all"
                          style={{
                            background: 'rgba(239,68,68,0.1)',
                            color: '#f87171',
                            border: '1px solid rgba(239,68,68,0.3)',
                            opacity: cancelling.has(s.id) ? 0.5 : 1,
                          }}
                        >
                          {cancelling.has(s.id) ? 'Отмена...' : 'Отменить'}
                        </button>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
