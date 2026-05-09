import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { AuthProvider, useAuth } from './context/AuthContext'
import Navbar          from './components/Navbar'
import Login           from './pages/Login'
import Register        from './pages/Register'
import DonorDashboard  from './pages/DonorDashboard'
import PostDonation    from './pages/PostDonation'
import NgoDashboard    from './pages/NgoDashboard'
import MapView         from './pages/MapView'
import Notifications   from './pages/Notifications'

// Protected route wrapper
function ProtectedRoute({ children, role }) {
  const { user, loading } = useAuth()
  if (loading) return <div className="flex items-center justify-center h-screen">Loading…</div>
  if (!user) return <Navigate to="/login" replace />
  if (role && user.role !== role) {
    return <Navigate to={user.role === 'donor' ? '/donor' : '/ngo'} replace />
  }
  return children
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <div className="min-h-screen flex flex-col">
          <Navbar />
          <main className="flex-1">
            <Routes>
              <Route path="/"        element={<Navigate to="/login" replace />} />
              <Route path="/login"   element={<Login />} />
              <Route path="/register" element={<Register />} />

              {/* Donor routes */}
              <Route path="/donor" element={
                <ProtectedRoute role="donor"><DonorDashboard /></ProtectedRoute>
              } />
              <Route path="/donor/post" element={
                <ProtectedRoute role="donor"><PostDonation /></ProtectedRoute>
              } />

              {/* NGO routes */}
              <Route path="/ngo" element={
                <ProtectedRoute role="ngo"><NgoDashboard /></ProtectedRoute>
              } />
              <Route path="/ngo/map" element={
                <ProtectedRoute role="ngo"><MapView /></ProtectedRoute>
              } />

              {/* Shared */}
              <Route path="/notifications" element={
                <ProtectedRoute><Notifications /></ProtectedRoute>
              } />
            </Routes>
          </main>
        </div>
      </BrowserRouter>
    </AuthProvider>
  )
}
