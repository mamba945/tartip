import { useEffect, useState } from 'react'
import { DoorOpen } from 'lucide-react'
import { api, type Room } from '../api/client'
import PageHeader from '../components/PageHeader'

export default function RoomsPage() {
  const [rooms, setRooms] = useState<Room[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    api
      .get<Room[]>('/api/v1/rooms/')
      .then(setRooms)
      .catch((err: Error) => setError(err.message))
      .finally(() => setLoading(false))
  }, [])

  const sorted = [...rooms].sort((a, b) =>
    a.number.localeCompare(b.number, 'ru', { numeric: true }),
  )

  return (
    <div className="p-8">
      <PageHeader title="Кабинеты" subtitle="Учебные кабинеты школы" />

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
                <th>Кабинет</th>
                <th>Вместимость</th>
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
                        <DoorOpen size={20} strokeWidth={1.75} style={{ color: 'var(--text-muted)' }} />
                      </div>
                      <p className="text-sm font-medium" style={{ color: 'var(--text-secondary)' }}>
                        Кабинетов пока нет
                      </p>
                      <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                        Кабинеты добавляются через seed-скрипт или API
                      </p>
                    </div>
                  </td>
                </tr>
              ) : (
                sorted.map((r) => (
                  <tr key={r.id}>
                    <td>
                      <span className="font-medium">Каб. {r.number}</span>
                    </td>
                    <td style={{ color: 'var(--text-secondary)' }}>
                      {r.capacity != null ? (
                        `${r.capacity} мест`
                      ) : (
                        <span style={{ color: 'var(--text-muted)' }}>—</span>
                      )}
                    </td>
                    <td style={{ color: 'var(--text-muted)' }}>{r.school_id}</td>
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
