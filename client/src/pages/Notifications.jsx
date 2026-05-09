import { useState, useEffect, useCallback } from 'react'
import api from '../api'

const TYPE_ICONS = {
  claim_received:    '🔔',
  claim_confirmed:   '✅',
  claim_expired:     '⏰',
  donation_fulfilled:'🎉',
  donation_expired:  '⚠️',
}

export default function Notifications() {
  const [notifications, setNotifications] = useState([])
  const [loading,       setLoading]       = useState(true)

  const fetchNotifications = useCallback(async () => {
    try {
      const res = await api.get('/notifications')
      setNotifications(res.data)
    } catch { /* silent */ }
    setLoading(false)
  }, [])

  useEffect(() => { fetchNotifications() }, [fetchNotifications])

  const markRead = async (id) => {
    await api.patch(`/notifications/${id}/read`)
    setNotifications(prev => prev.map(n => n.id === id ? { ...n, is_read: true } : n))
  }

  const markAllRead = async () => {
    await api.patch('/notifications/read-all')
    setNotifications(prev => prev.map(n => ({ ...n, is_read: true })))
  }

  const unreadCount = notifications.filter(n => !n.is_read).length

  return (
    <div className="max-w-2xl mx-auto px-4 py-8">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-2xl font-bold">Notifications</h1>
          {unreadCount > 0 && (
            <p className="text-sm text-gray-500 mt-1">{unreadCount} unread</p>
          )}
        </div>
        {unreadCount > 0 && (
          <button onClick={markAllRead} className="btn-secondary text-sm">
            Mark all as read
          </button>
        )}
      </div>

      {loading && <p className="text-center text-gray-500 py-12">Loading…</p>}

      {!loading && notifications.length === 0 && (
        <div className="text-center py-16">
          <span className="text-6xl">🔕</span>
          <p className="mt-4 text-gray-500">No notifications yet.</p>
        </div>
      )}

      <div className="space-y-3">
        {notifications.map(n => (
          <div
            key={n.id}
            className={`card flex items-start gap-4 cursor-pointer transition-colors ${
              !n.is_read ? 'border-brand-200 bg-brand-50' : ''
            }`}
            onClick={() => !n.is_read && markRead(n.id)}
          >
            <span className="text-2xl mt-0.5 shrink-0">
              {TYPE_ICONS[n.type] || '📣'}
            </span>
            <div className="flex-1 min-w-0">
              <p className={`text-sm ${!n.is_read ? 'font-medium' : 'text-gray-600'}`}>
                {n.message}
              </p>
              <p className="text-xs text-gray-400 mt-1">
                {new Date(n.created_at).toLocaleString()}
              </p>
            </div>
            {!n.is_read && (
              <span className="shrink-0 w-2 h-2 rounded-full bg-brand-500 mt-2" />
            )}
          </div>
        ))}
      </div>
    </div>
  )
}
