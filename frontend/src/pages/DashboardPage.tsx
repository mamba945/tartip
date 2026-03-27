import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { ArrowRight, Users, School, RefreshCw, CalendarClock } from 'lucide-react'
import {
  api,
  type Teacher,
  type SchoolClass,
  type Substitution,
  type ScheduleEntry,
  type Subject,
} from '../api/client'
import StatusBadge from '../components/StatusBadge'

interface StatCardProps {
  label: string
  value: number | string
  icon: React.ReactNode
  accent?: string
  bg?: string
  border?: string
}

function StatCard({ label, value, icon }: Omit<StatCardProps, 'accent' | 'bg' | 'border'>) {
  return (
    <div
      className="glass-card p-5 flex items-center gap-4"
      style={{ minWidth: 0, borderLeft: '2px solid var(--accent)' }}
    >
      <div
        className="w-9 h-9 flex items-center justify-center shrink-0"
        style={{ background: 'rgba(91,106,208,0.12)', borderRadius: '4px', color: 'var(--accent)' }}
      >
        {icon}
      </div>
      <div className="min-w-0">
        <p className="text-2xl font-bold tracking-tight" style={{ color: 'var(--accent)', letterSpacing: '-0.02em' }}>
          {value}
        </p>
        <p className="text-xs mt-0.5 truncate" style={{ color: 'var(--text-muted)' }}>
          {label}
        </p>
      </div>
    </div>
  )
}

export default function DashboardPage() {
  const navigate = useNavigate()

  const [teachers, setTeachers] = useState<Teacher[]>([])
  const [classes, setClasses] = useState<SchoolClass[]>([])
  const [substitutions, setSubstitutions] = useState<Substitution[]>([])
  const [entryMap, setEntryMap] = useState<Map<number, ScheduleEntry>>(new Map())
  const [subjectMap, setSubjectMap] = useState<Map<number, Subject>>(new Map())
  const [teacherMap, setTeacherMap] = useState<Map<number, Teacher>>(new Map())
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    Promise.all([
      api.get<Teacher[]>('/api/v1/teachers/'),
      api.get<SchoolClass[]>('/api/v1/classes/'),
      api.get<Substitution[]>('/api/v1/substitutions/'),
      api.get<ScheduleEntry[]>('/api/v1/schedule-entries/'),
      api.get<Subject[]>('/api/v1/subjects/'),
    ])
      .then(([teach, cls, subs, entries, subjs]) => {
        setTeachers(teach)
        setClasses(cls)
        setSubstitutions(subs.sort((a, b) => (b.created_at > a.created_at ? 1 : -1)))
        setEntryMap(new Map(entries.map((e) => [e.id, e])))
        setSubjectMap(new Map(subjs.map((s) => [s.id, s])))
        setTeacherMap(new Map(teach.map((t) => [t.id, t])))
      })
      .catch((err: Error) => setError(err.message))
      .finally(() => setLoading(false))
  }, [])

  const today = new Date().toISOString().slice(0, 10)

  const subsToday = substitutions.filter((s) => s.date === today).length
  const subsActive = substitutions.filter((s) => s.status === 'pending' || s.status === 'confirmed').length
  const recent = substitutions.slice(0, 5)

  function teacherName(id: number) {
    const t = teacherMap.get(id)
    return t ? `${t.last_name} ${t.first_name}` : `#${id}`
  }

  function subjectName(entryId: number) {
    const entry = entryMap.get(entryId)
    if (!entry) return '—'
    return subjectMap.get(entry.subject_id)?.name ?? '—'
  }

  return (
    <div className="p-8">
      {/* Header */}
      <div className="mb-8">
        <h1
          className="text-2xl font-bold tracking-tight"
          style={{ color: 'var(--accent)', letterSpacing: '-0.02em' }}
        >
          Дашборд
        </h1>
        <p className="text-sm mt-1" style={{ color: 'var(--text-muted)' }}>
          Обзор школьного расписания
        </p>
      </div>

      {error && (
        <div
          className="px-4 py-3 text-sm mb-6"
          style={{
            background: 'rgba(239,68,68,0.08)',
            border: '1px solid rgba(239,68,68,0.2)',
            borderRadius: '4px',
            color: '#f87171',
          }}
        >
          {error}
        </div>
      )}

      {/* Stat cards */}
      <div className="grid grid-cols-2 gap-4 mb-8" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))' }}>
        <StatCard
          label="Учителей"
          value={loading ? '—' : teachers.length}
          icon={<Users size={16} strokeWidth={1.75} />}
        />
        <StatCard
          label="Классов"
          value={loading ? '—' : classes.length}
          icon={<School size={16} strokeWidth={1.75} />}
        />
        <StatCard
          label="Замен сегодня"
          value={loading ? '—' : subsToday}
          icon={<RefreshCw size={16} strokeWidth={1.75} />}
        />
        <StatCard
          label="Активных замен"
          value={loading ? '—' : subsActive}
          icon={<CalendarClock size={16} strokeWidth={1.75} />}
        />
      </div>

      <div className="grid gap-6" style={{ gridTemplateColumns: '1fr auto' }}>
        {/* Recent substitutions */}
        <div className="glass-card overflow-hidden" style={{ minWidth: 0 }}>
          <div
            className="px-5 py-4 flex items-center justify-between"
            style={{ borderBottom: '1px solid var(--border-subtle)' }}
          >
            <h2 className="text-sm font-semibold" style={{ color: 'var(--accent)' }}>
              Последние замены
            </h2>
            <button
              onClick={() => navigate('/substitutions')}
              className="flex items-center gap-1 text-xs font-medium transition-colors"
              style={{ color: 'var(--accent)' }}
            >
              Все замены
              <ArrowRight size={12} />
            </button>
          </div>

          {loading ? (
            <p className="px-5 py-8 text-sm" style={{ color: 'var(--text-muted)' }}>
              Загрузка...
            </p>
          ) : recent.length === 0 ? (
            <div className="px-5 py-10 flex flex-col items-center gap-3 text-center">
              <div
                className="w-9 h-9 flex items-center justify-center"
                style={{ background: 'rgba(255,255,255,0.05)', borderRadius: '4px' }}
              >
                <RefreshCw size={16} strokeWidth={1.75} style={{ color: 'var(--text-muted)' }} />
              </div>
              <p className="text-sm font-medium" style={{ color: 'var(--text-secondary)' }}>
                Замен пока нет
              </p>
              <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                Назначьте первую замену, чтобы она появилась здесь
              </p>
              <button
                onClick={() => navigate('/substitutions')}
                className="mt-1 px-4 py-2 text-sm font-medium transition-all"
                style={{
                  background: 'var(--accent)',
                  color: '#fff',
                  border: 'none',
                  borderRadius: '4px',
                  cursor: 'pointer',
                }}
                onMouseEnter={(e) => { e.currentTarget.style.background = '#4F5EC0' }}
                onMouseLeave={(e) => { e.currentTarget.style.background = 'var(--accent)' }}
              >
                Назначить замену
              </button>
            </div>
          ) : (
            <div className="divide-y" style={{ borderColor: 'var(--border-subtle)' }}>
              {recent.map((s) => (
                <div key={s.id} className="px-5 py-3.5 flex items-center gap-4">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-0.5">
                      <span className="text-sm font-medium truncate" style={{ color: 'var(--text-primary)' }}>
                        {subjectName(s.schedule_entry_id)}
                      </span>
                      <StatusBadge status={s.status} />
                    </div>
                    <p className="text-xs truncate" style={{ color: 'var(--text-muted)' }}>
                      {teacherName(s.original_teacher_id)}
                      {s.substitute_teacher_id != null && (
                        <> &rarr; {teacherName(s.substitute_teacher_id)}</>
                      )}
                    </p>
                  </div>
                  <span className="text-xs shrink-0" style={{ color: 'var(--text-muted)' }}>
                    {new Date(s.date).toLocaleDateString('ru-KZ', {
                      day: '2-digit',
                      month: '2-digit',
                    })}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Quick action */}
        <div className="flex flex-col gap-3" style={{ minWidth: '180px' }}>
          <button
            onClick={() => navigate('/substitutions')}
            className="flex flex-col items-start gap-3 px-5 py-4 text-left transition-all duration-150 w-full"
            style={{
              background: 'var(--accent)',
              border: '1px solid rgba(91,106,208,0.4)',
              borderRadius: '4px',
              cursor: 'pointer',
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.background = '#4F5EC0'
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.background = 'var(--accent)'
            }}
          >
            <div
              className="w-9 h-9 flex items-center justify-center"
              style={{ background: 'rgba(255,255,255,0.15)', borderRadius: '4px', color: '#fff' }}
            >
              <RefreshCw size={15} strokeWidth={1.75} />
            </div>
            <div>
              <p className="text-sm font-semibold" style={{ color: '#fff' }}>
                Назначить замену
              </p>
              <p className="text-xs mt-0.5" style={{ color: 'rgba(255,255,255,0.6)' }}>
                Быстрый доступ
              </p>
            </div>
            <ArrowRight size={13} strokeWidth={1.75} style={{ color: 'rgba(255,255,255,0.7)' }} className="mt-auto" />
          </button>
        </div>
      </div>
    </div>
  )
}
