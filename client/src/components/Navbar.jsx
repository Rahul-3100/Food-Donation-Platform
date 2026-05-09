import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { useEffect, useState } from 'react'
import api from '../api'

export default function Navbar() {
  const { user, logout } = useAuth()
  const navigate         = useNavigate()
  const [unread, setUnread] = useState(0)

  useEffect(() => {
    if (!user) return
    // Poll for unread count every 30 seconds
    const fetch = () =>
      api.get('/notifications/unread-count')
        .then(res => setUnread(res.data.count))
        .catch(() => {})

    fetch()
    const interval = setInterval(fetch, 30_000)
    return () => clearInterval(interval)
  }, [user])

  const handleLogout = () => {
    logout()
    navigate('/login')
  }

  return (
    <nav className="bg-white border-b border-gray-200 sticky top-0 z-50">
      <div className="max-w-5xl mx-auto px-4 h-16 flex items-center justify-between">
        {/* Logo */}
        <Link to={user ? (user.role === 'donor' ? '/donor' : '/ngo') : '/login'}
              className="flex items-center gap-2 font-bold text-lg text-brand-700">
          <span className="text-2xl">🍱</span>
          FoodShare
        </Link>

        {user && (
          <div className="flex items-center gap-4">
            {user.role === 'donor' && (
              <Link to="/donor/post" className="hidden sm:block text-sm text-gray-600 hover:text-brand-600 font-medium">
                + Donate
              </Link>
            )}
            {user.role === 'ngo' && (
              <Link to="/ngo/map" className="hidden sm:block text-sm text-gray-600 hover:text-brand-600 font-medium">
                🗺 Map
              </Link>
            )}

            {/* Notifications bell */}
            <Link to="/notifications" className="relative p-1 rounded-full hover:bg-gray-100 transition-colors">
              <span className="text-xl">🔔</span>
              {unread > 0 && (
                <span className="absolute -top-0.5 -right-0.5 bg-red-500 text-white text-[10px] font-bold
                                 rounded-full min-w-[18px] h-[18px] flex items-center justify-center px-1">
                  {unread > 99 ? '99+' : unread}
                </span>
              )}
            </Link>

            {/* User menu */}
            <div className="flex items-center gap-2">
              <span className="hidden sm:block text-sm font-medium text-gray-700">{user.name}</span>
              <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${
                user.role === 'donor' ? 'bg-orange-100 text-orange-700' : 'bg-blue-100 text-blue-700'
              }`}>
                {user.role}
              </span>
              <button onClick={handleLogout} className="text-sm text-gray-500 hover:text-red-500 transition-colors ml-2">
                Logout
              </button>
            </div>
          </div>
        )}
      </div>
    </nav>
  )
}
