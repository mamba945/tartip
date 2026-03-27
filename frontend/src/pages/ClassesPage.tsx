import { useEffect, useState } from 'react'
import { School } from 'lucide-react'
import { api, type SchoolClass } from '../api/client'
import PageHeader from '../components/PageHeader'

export default function ClassesPage() {
  const [classes, setClasses] = useState<SchoolClass[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    api
      .get<SchoolClass[]>('/api/v1/classes/')
      .then(setClasses)
      .catch((err: Error) => setError(err.message))
      .finally(() => setLoading(false))
  }, [])

  const sorted = [...classes].sort(
    (a, b) => a.grade - b.grade || a.name.localeCompare(b.name, 'ru'),
  )

  return (
    <div className="p-8">
      <PageHeader title="Классы" subtitle="Классы школы: 7А, 8Б и т.д." />

      {loading && (
        <p className="text-sm" style={{ color: 'var(--text-muted)' }}>
          Загрузка...
        </p>
      )}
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

      {!loading && !error && (
        <div className="glass-card overflow-hidden table-wrap">
          <table className="table-dark">
            <thead>
              <tr>
                <th>Класс</th>
                <th>Параллель</th>
                <th>ID школы</th>
              </tr>
            </thead>
            <tbody>
              {sorted.length === 0 ? (
                <tr>
                  <td colSpan={3}>
                    <div className="flex flex-col items-center gap-3 py-14 text-center">
                      <div
                        className="w-10 h-10 flex items-center justify-center"
                        style={{ background: 'rgba(255,255,255,0.05)', border: '1px solid var(--border-subtle)', borderRadius: '4px' }}
                      >
                        <School size={20} strokeWidth={1.75} style={{ color: 'var(--text-muted)' }} />
                      </div>
                      <p className="text-sm font-medium" style={{ color: 'var(--text-secondary)' }}>
                        Классов пока нет
                      </p>
                      <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                        Классы добавляются через seed-скрипт или API
                      </p>
                    </div>
                  </td>
                </tr>
              ) : (
                sorted.map((c) => (
                  <tr key={c.id}>
                    <td>
                      <span
                        className="inline-flex items-center gap-1.5 px-3 py-1 rounded text-sm font-semibold"
                        style={{
                          background: 'rgba(99,102,241,0.12)',
                          color: '#a5b4fc',
                          border: '1px solid rgba(99,102,241,0.25)',
                        }}
                      >
                        {c.name}
                      </span>
                    </td>
                    <td style={{ color: 'var(--text-secondary)' }}>{c.grade}</td>
                    <td style={{ color: 'var(--text-muted)' }}>{c.school_id}</td>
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
