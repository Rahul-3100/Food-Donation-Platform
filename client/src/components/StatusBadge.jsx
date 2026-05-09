const STATUS_STYLES = {
  active:    'bg-green-100 text-green-700',
  accepted:  'bg-blue-100 text-blue-700',
  fulfilled: 'bg-purple-100 text-purple-700',
  expired:   'bg-gray-100 text-gray-400',
  pending:   'bg-yellow-100 text-yellow-700',
  confirmed: 'bg-green-100 text-green-700',
  completed: 'bg-purple-100 text-purple-700',
}

const STATUS_LABELS = {
  active:    '● Active',
  accepted:  '● Accepted',
  fulfilled: '✓ Fulfilled',
  expired:   '✕ Expired',
  pending:   '◷ Pending',
  confirmed: '✓ Confirmed',
  completed: '✓ Completed',
}

export default function StatusBadge({ status, className = '' }) {
  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold capitalize
                  ${STATUS_STYLES[status] ?? 'bg-gray-100 text-gray-500'} ${className}`}
    >
      {STATUS_LABELS[status] ?? status}
    </span>
  )
}
