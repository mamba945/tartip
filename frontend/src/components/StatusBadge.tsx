import type { SubstitutionStatus } from '../api/client'

const LABELS: Record<SubstitutionStatus, string> = {
  pending: 'Ожидает',
  confirmed: 'Подтверждена',
  cancelled: 'Отменена',
}

const STYLES: Record<SubstitutionStatus, { bg: string; color: string; border: string; dot: string }> = {
  pending: {
    bg: 'rgba(234, 179, 8, 0.1)',
    color: '#fbbf24',
    border: 'rgba(234, 179, 8, 0.3)',
    dot: '#fbbf24',
  },
  confirmed: {
    bg: 'rgba(34, 197, 94, 0.1)',
    color: '#4ade80',
    border: 'rgba(34, 197, 94, 0.3)',
    dot: '#4ade80',
  },
  cancelled: {
    bg: 'rgba(239, 68, 68, 0.1)',
    color: '#f87171',
    border: 'rgba(239, 68, 68, 0.3)',
    dot: '#f87171',
  },
}

export default function StatusBadge({ status }: { status: SubstitutionStatus }) {
  const s = STYLES[status]
  return (
    <span
      className="inline-flex items-center gap-1.5 px-2 py-0.5 text-xs font-medium"
      style={{
        background: s.bg,
        color: s.color,
        border: `1px solid ${s.border}`,
        borderRadius: '4px',
      }}
    >
      <span
        className="w-1.5 h-1.5 rounded-full shrink-0"
        style={{ background: s.dot }}
      />
      {LABELS[status]}
    </span>
  )
}
