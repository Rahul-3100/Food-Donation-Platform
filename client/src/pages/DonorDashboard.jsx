import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import api from '../api'
import DonationCard from '../components/DonationCard'
import StatusBadge  from '../components/StatusBadge'

export default function DonorDashboard() {
  const { user } = useAuth()
  const [donations, setDonations] = useState([])
  const [loading,   setLoading]   = useState(true)
  const [error,     setError]     = useState('')

  const fetchDonations = async () => {
    setLoading(true)
    try {
      const res = await api.get('/donations/my')
      setDonations(res.data)
    } catch {
      setError('Failed to load donations')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { fetchDonations() }, [])

  const handleFulfill = async (id) => {
    if (!window.confirm('Mark this donation as fulfilled?')) return
    try {
      await api.patch(`/donations/${id}/fulfill`)
      fetchDonations()
    } catch (err) {
      alert(err.response?.data?.error || 'Failed to update')
    }
  }

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this donation?')) return
    try {
      await api.delete(`/donations/${id}`)
      fetchDonations()
    } catch (err) {
      alert(err.response?.data?.error || 'Failed to delete')
    }
  }

  const stats = {
    active:    donations.filter(d => d.status === 'active').length,
    accepted:  donations.filter(d => d.status === 'accepted').length,
    fulfilled: donations.filter(d => d.status === 'fulfilled').length,
    expired:   donations.filter(d => d.status === 'expired').length,
  }

  return (
    <div className="max-w-5xl mx-auto px-4 py-8">
      {/* Header */}
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-2xl font-bold">Welcome back, {user?.name} 👋</h1>
          <p className="text-gray-500 text-sm mt-1">Manage your food donations</p>
        </div>
        <Link to="/donor/post" className="btn-primary">
          + New Donation
        </Link>
      </div>

      {/* Stats row */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-8">
        {[
          { label: 'Active',    value: stats.active,    color: 'bg-green-100 text-green-700' },
          { label: 'Accepted',  value: stats.accepted,  color: 'bg-blue-100 text-blue-700' },
          { label: 'Fulfilled', value: stats.fulfilled, color: 'bg-purple-100 text-purple-700' },
          { label: 'Expired',   value: stats.expired,   color: 'bg-gray-100 text-gray-500' },
        ].map(s => (
          <div key={s.label} className={`rounded-xl p-4 ${s.color}`}>
            <div className="text-3xl font-bold">{s.value}</div>
            <div className="text-sm font-medium">{s.label}</div>
          </div>
        ))}
      </div>

      {/* Donations list */}
      {loading && <p className="text-center text-gray-500 py-12">Loading donations…</p>}
      {error   && <p className="text-center text-red-500 py-12">{error}</p>}

      {!loading && !error && donations.length === 0 && (
        <div className="text-center py-16">
          <span className="text-6xl">📦</span>
          <p className="mt-4 text-gray-500">No donations yet. Post your first one!</p>
          <Link to="/donor/post" className="btn-primary inline-block mt-4">Post a Donation</Link>
        </div>
      )}

      <div className="space-y-4">
        {donations.map(donation => (
          <div key={donation.id} className="card">
            <div className="flex items-start justify-between gap-4">
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <h3 className="font-semibold text-lg truncate">{donation.title}</h3>
                  <StatusBadge status={donation.status} />
                </div>
                <p className="text-sm text-gray-500 mt-1">
                  {donation.quantity} • {donation.food_type} •{' '}
                  Expires: {new Date(donation.expires_at).toLocaleString()}
                </p>
                <p className="text-sm text-gray-400 mt-1">📍 {donation.pickup_address}</p>

                {/* Claim info */}
                {donation.claim_id && (
                  <div className="mt-3 p-3 bg-blue-50 rounded-lg text-sm">
                    <span className="font-medium text-blue-700">Claimed by:</span>{' '}
                    {donation.ngo_name} ({donation.ngo_phone})
                    {donation.claim_message && (
                      <p className="text-blue-600 mt-1 italic">"{donation.claim_message}"</p>
                    )}
                    <StatusBadge status={donation.claim_status} className="mt-1" />
                  </div>
                )}
              </div>

              {/* Actions */}
              <div className="flex flex-col gap-2 shrink-0">
                {donation.status === 'accepted' && (
                  <button
                    onClick={() => handleFulfill(donation.id)}
                    className="btn-primary text-sm py-1.5 px-3"
                  >
                    Mark Fulfilled
                  </button>
                )}
                {donation.status === 'active' && (
                  <button
                    onClick={() => handleDelete(donation.id)}
                    className="text-red-500 hover:text-red-700 text-sm font-medium"
                  >
                    Delete
                  </button>
                )}
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
