interface PageHeaderProps {
  title: string
  subtitle?: string
}

export default function PageHeader({ title, subtitle }: PageHeaderProps) {
  return (
    <div className="mb-7">
      <h1
        className="text-2xl font-bold tracking-tight"
        style={{ color: 'var(--accent)', letterSpacing: '-0.02em' }}
      >
        {title}
      </h1>
      {subtitle && (
        <p
          className="text-sm mt-1"
          style={{ color: 'var(--text-secondary)' }}
        >
          {subtitle}
        </p>
      )}
    </div>
  )
}
