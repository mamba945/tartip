import { useEffect, useState } from 'react'
import { Users } from 'lucide-react'
import { api, type Teacher } from '../api/client'
import PageHeader from '../components/PageHeader'
import { useAuth } from '../contexts/AuthContext'

interface FormState {
  first_name: string
  last_name: string
  telegram_username: string
}

const emptyForm: FormState = { first_name: '', last_name: '', telegram_username: '' }

export default function TeachersPage() {
  const { user } = useAuth()
  const [teachers, setTeachers] = useState<Teacher[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  // modal state
  const [modalOpen, setModalOpen] = useState(false)
  const [editing, setEditing] = useState<Teacher | null>(null)
  const [form, setForm] = useState<FormState>(emptyForm)
  const [saving, setSaving] = useState(false)
  const [formError, setFormError] = useState('')

  function loadTeachers() {
    return api
      .get<Teacher[]>('/api/v1/teachers/')
      .then(setTeachers)
      .catch((err: Error) => setError(err.message))
  }

  useEffect(() => {
    loadTeachers().finally(() => setLoading(false))
  }, [])

  function openAdd() {
    setEditing(null)
    setForm(emptyForm)
    setFormError('')
    setModalOpen(true)
  }

  function openEdit(t: Teacher) {
    setEditing(t)
    setForm({
      first_name: t.first_name,
      last_name: t.last_name,
      telegram_username: t.telegram_username ?? '',
    })
    setFormError('')
    setModalOpen(true)
  }

  function closeModal() {
    setModalOpen(false)
  }

  async function handleSave() {
    if (!form.first_name.trim() || !form.last_name.trim()) {
      setFormError('Имя и фамилия обязательны')
      return
    }
    setSaving(true)
    setFormError('')
    try {
      if (editing) {
        await api.patch(`/api/v1/teachers/${editing.id}`, {
          first_name: form.first_name.trim(),
          last_name: form.last_name.trim(),
          telegram_username: form.telegram_username.trim() || null,
        })
      } else {
        await api.post('/api/v1/teachers/', {
          first_name: form.first_name.trim(),
          last_name: form.last_name.trim(),
          telegram_username: form.telegram_username.trim() || null,
          school_id: user!.school_id,
        })
      }
      await loadTeachers()
      setModalOpen(false)
    } catch (err: unknown) {
      setFormError(err instanceof Error ? err.message : 'Ошибка сохранения')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="p-8">
      <div className="flex items-center justify-between mb-6">
        <PageHeader
          title="Учителя"
          subtitle="Список учителей, привязанных к школе"
        />
        <button
          onClick={openAdd}
          className="px-4 py-2 rounded text-sm font-medium transition-all"
          style={{
            background: 'var(--accent)',
            color: '#fff',
            border: 'none',
            cursor: 'pointer',
          }}
        >
          + Добавить учителя
        </button>
      </div>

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
        <div
          className="glass-card overflow-hidden table-wrap"
          style={{ borderRadius: '4px' }}
        >
          <table className="table-dark">
            <thead>
              <tr>
                <th>ФИО</th>
                <th>ID школы</th>
                <th>Telegram</th>
                <th>Добавлен</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {teachers.length === 0 ? (
                <tr>
                  <td colSpan={5}>
                    <div className="flex flex-col items-center gap-3 py-14 text-center">
                      <div
                        className="w-10 h-10 flex items-center justify-center"
                        style={{ background: 'rgba(255,255,255,0.05)', border: '1px solid var(--border-subtle)', borderRadius: '4px' }}
                      >
                        <Users size={20} strokeWidth={1.75} style={{ color: 'var(--text-muted)' }} />
                      </div>
                      <p className="text-sm font-medium" style={{ color: 'var(--text-secondary)' }}>
                        Учителей пока нет
                      </p>
                      <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                        Добавьте первого учителя, чтобы начать работу
                      </p>
                      <button
                        onClick={openAdd}
                        className="mt-1 px-4 py-2 rounded text-sm font-semibold transition-all"
                        style={{ background: 'var(--accent)', color: '#fff', border: 'none', borderRadius: '4px', cursor: 'pointer' }}
                        onMouseEnter={(e) => { e.currentTarget.style.background = '#4F5EC0' }}
                        onMouseLeave={(e) => { e.currentTarget.style.background = 'var(--accent)' }}
                      >
                        + Добавить учителя
                      </button>
                    </div>
                  </td>
                </tr>
              ) : (
                teachers.map((t) => (
                  <tr key={t.id}>
                    <td>
                      <span className="font-medium">
                        {t.last_name} {t.first_name}
                      </span>
                    </td>
                    <td style={{ color: 'var(--text-secondary)' }}>{t.school_id}</td>
                    <td>
                      {t.telegram_chat_id != null ? (
                        <span
                          className="inline-flex items-center gap-1.5 px-2 py-0.5 text-xs font-medium"
                          style={{
                            background: 'rgba(34,211,238,0.08)',
                            color: '#22d3ee',
                            border: '1px solid rgba(34,211,238,0.2)',
                            borderRadius: '4px',
                          }}
                        >
                          {t.telegram_chat_id}
                        </span>
                      ) : t.telegram_username ? (
                        <span style={{ color: 'var(--text-secondary)' }}>
                          @{t.telegram_username}
                        </span>
                      ) : (
                        <span style={{ color: 'var(--text-muted)' }}>—</span>
                      )}
                    </td>
                    <td style={{ color: 'var(--text-muted)' }}>
                      {new Date(t.created_at).toLocaleDateString('ru-KZ')}
                    </td>
                    <td>
                      <button
                        onClick={() => openEdit(t)}
                        className="px-3 py-1 rounded text-xs font-medium transition-all"
                        style={{
                          background: 'rgba(255,255,255,0.05)',
                          color: 'var(--text-secondary)',
                          border: '1px solid var(--border-subtle)',
                          borderRadius: '4px',
                          cursor: 'pointer',
                        }}
                      >
                        Редактировать
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}

      {/* Modal */}
      {modalOpen && (
        <div
          className="fixed inset-0 flex items-center justify-center z-50 modal-overlay"
          style={{ background: 'rgba(0,0,0,0.6)', backdropFilter: 'blur(4px)' }}
          onClick={(e) => { if (e.target === e.currentTarget) closeModal() }}
        >
          <div
            className="p-6 w-full max-w-md modal-content"
            style={{
              background: 'var(--bg-card)',
              border: '1px solid var(--border-subtle)',
              borderRadius: '4px',
              boxShadow: '0 16px 40px rgba(0,0,0,0.6)',
            }}
          >
            <h2 className="text-lg font-semibold mb-5" style={{ color: 'var(--text-primary, #e2e8f0)' }}>
              {editing ? 'Редактировать учителя' : 'Добавить учителя'}
            </h2>

            <div className="flex flex-col gap-4">
              <label className="flex flex-col gap-1.5">
                <span className="text-xs font-medium" style={{ color: 'var(--text-secondary, #94a3b8)' }}>
                  Фамилия *
                </span>
                <input
                  type="text"
                  value={form.last_name}
                  onChange={(e) => setForm((f) => ({ ...f, last_name: e.target.value }))}
                  placeholder="Иванов"
                  className="rounded px-4 py-2.5 text-sm outline-none"
                  style={{
                    background: 'rgba(255,255,255,0.05)',
                    border: '1px solid rgba(255,255,255,0.1)',
                    color: 'var(--text-primary, #e2e8f0)',
                  }}
                />
              </label>

              <label className="flex flex-col gap-1.5">
                <span className="text-xs font-medium" style={{ color: 'var(--text-secondary, #94a3b8)' }}>
                  Имя *
                </span>
                <input
                  type="text"
                  value={form.first_name}
                  onChange={(e) => setForm((f) => ({ ...f, first_name: e.target.value }))}
                  placeholder="Иван"
                  className="rounded px-4 py-2.5 text-sm outline-none"
                  style={{
                    background: 'rgba(255,255,255,0.05)',
                    border: '1px solid rgba(255,255,255,0.1)',
                    color: 'var(--text-primary, #e2e8f0)',
                  }}
                />
              </label>

              <label className="flex flex-col gap-1.5">
                <span className="text-xs font-medium" style={{ color: 'var(--text-secondary, #94a3b8)' }}>
                  Telegram username
                </span>
                <input
                  type="text"
                  value={form.telegram_username}
                  onChange={(e) => setForm((f) => ({ ...f, telegram_username: e.target.value }))}
                  placeholder="username (без @)"
                  className="rounded px-4 py-2.5 text-sm outline-none"
                  style={{
                    background: 'rgba(255,255,255,0.05)',
                    border: '1px solid rgba(255,255,255,0.1)',
                    color: 'var(--text-primary, #e2e8f0)',
                  }}
                />
              </label>

              {formError && (
                <p className="text-xs" style={{ color: '#f87171' }}>{formError}</p>
              )}
            </div>

            <div className="flex justify-end gap-3 mt-6">
              <button
                onClick={closeModal}
                className="px-4 py-2 rounded text-sm"
                style={{
                  background: 'rgba(255,255,255,0.05)',
                  border: '1px solid rgba(255,255,255,0.1)',
                  color: 'var(--text-secondary, #94a3b8)',
                  cursor: 'pointer',
                }}
              >
                Отмена
              </button>
              <button
                onClick={handleSave}
                disabled={saving}
                className="px-4 py-2 rounded text-sm font-medium"
                style={{
                  background: saving ? 'rgba(91,106,208,0.4)' : 'var(--accent)',
                  color: '#fff',
                  border: 'none',
                  cursor: saving ? 'not-allowed' : 'pointer',
                }}
              >
                {saving ? 'Сохранение...' : 'Сохранить'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
