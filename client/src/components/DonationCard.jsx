import { useState } from 'react'
import StatusBadge from './StatusBadge'

const FOOD_ICONS = { cooked: '🍛', packaged: '📦', raw: '🥦' }

export default function DonationCard({ donation, onClaim, claiming, message, onMessageChange }) {
  const [expanded, setExpanded] = useState(false)

  const expiresAt   = new Date(donation.expires_at)
  const hoursLeft   = Math.max(0, Math.round((expiresAt - Date.now()) / 3_600_000))
  const expiringSoon = hoursLeft <= 2 && donation.status === 'active'

  return (
    <div className={`card hover:shadow-md transition-shadow ${expiringSoon ? 'border-orange-300' : ''}`}>
      <div className="flex items-start justify-between gap-4">
        <div className="flex-1 min-w-0">
          {/* Title row */}
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-lg">{FOOD_ICONS[donation.food_type] || '🍽️'}</span>
            <h3 className="font-semibold text-base truncate">{donation.title}</h3>
            <StatusBadge status={donation.status} />
            {expiringSoon && (
              <span className="text-xs font-semibold text-orange-600 bg-orange-50 px-2 py-0.5 rounded-full">
                ⚡ Expiring in {hoursLeft}h
              </span>
            )}
          </div>

          {/* Meta */}
          <div className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-gray-500 mt-1.5">
            <span>🧺 {donation.quantity}</span>
            <span>📍 {donation.pickup_address}</span>
            <span>👤 {donation.donor_name}</span>
            {donation.distance_km != null && (
              <span className="text-brand-600 font-medium">
                📏 {parseFloat(donation.distance_km).toFixed(1)} km away
              </span>
            )}
          </div>

          <p className="text-xs text-gray-400 mt-1">
            ⏰ Expires: {expiresAt.toLocaleString()}
          </p>

          {donation.description && (
            <p className="text-sm text-gray-600 mt-2 line-clamp-2">{donation.description}</p>
          )}
        </div>

        {/* Claim / expand */}
        {donation.status === 'active' && onClaim && (
          <div className="shrink-0">
            {!expanded ? (
              <button
                onClick={() => setExpanded(true)}
                className="btn-primary text-sm py-1.5 px-4"
              >
                Claim
              </button>
            ) : (
              <button
                onClick={() => setExpanded(false)}
                className="btn-secondary text-sm py-1.5 px-4"
              >
                Cancel
              </button>
            )}
          </div>
        )}
      </div>

      {/* Claim form — expanded */}
      {expanded && onClaim && donation.status === 'active' && (
        <div className="mt-4 pt-4 border-t border-gray-100 space-y-3">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Message to donor <span className="text-gray-400 font-normal">(optional)</span>
            </label>
            <textarea
              className="input resize-none"
              rows={2}
              placeholder="We will pick up by 6 PM today…"
              value={message}
              onChange={e => onMessageChange(e.target.value)}
            />
          </div>
          <button
            onClick={() => onClaim(donation.id)}
            disabled={claiming}
            className="btn-primary w-full"
          >
            {claiming ? 'Claiming…' : '✅ Confirm Claim'}
          </button>
        </div>
      )}
    </div>
  )
}
