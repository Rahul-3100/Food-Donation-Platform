import { useState, useEffect, useCallback } from 'react'
import { Link } from 'react-router-dom'
import api from '../api'
import DonationCard from '../components/DonationCard'

const FOOD_TYPE_OPTIONS = ['all', 'cooked', 'packaged', 'raw']

export default function NgoDashboard() {
  const [donations, setDonations] = useState([])
  const [loading,   setLoading]   = useState(true)
  const [error,     setError]     = useState('')
  const [filter,    setFilter]    = useState({ food_type: 'all' })
  const [claimMsg,  setClaimMsg]  = useState({})   // { [id]: message }
  const [claiming,  setClaiming]  = useState(null)
  const [myClaims,  setMyClaims]  = useState([])
  const [tab,       setTab]       = useState('browse')  // 'browse' | 'my-claims'

  const fetchDonations = useCallback(async () => {
    setLoading(true)
    try {
      const params = {}
      if (filter.food_type !== 'all') params.food_type = filter.food_type
      const res = await api.get('/donations', { params })
      setDonations(res.data)
    } catch {
      setError('Failed to load donations')
    } finally {
      setLoading(false)
    }
  }, [filter])

  const fetchMyClaims = useCallback(async () => {
    try {
      const res = await api.get('/claims/my')
      setMyClaims(res.data)
    } catch { /* silent */ }
  }, [])

  useEffect(() => { fetchDonations() }, [fetchDonations])
  useEffect(() => { fetchMyClaims()  }, [fetchMyClaims])

  const handleClaim = async (donationId) => {
    setClaiming(donationId)
    try {
      await api.post('/claims', {
        donation_id: donationId,
        message: claimMsg[donationId] || '',
      })
      setClaimMsg(m => ({ ...m, [donationId]: '' }))
      fetchDonations()
      fetchMyClaims()
    } catch (err) {
      alert(err.response?.data?.error || 'Failed to claim')
    } finally {
      setClaiming(null)
    }
  }

  return (
    <div className="max-w-5xl mx-auto px-4 py-8">
      {/* Header */}
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-2xl font-bold">NGO Dashboard 🤝</h1>
          <p className="text-gray-500 text-sm mt-1">Find and claim food donations near you</p>
        </div>
        <Link to="/ngo/map" className="btn-secondary text-sm">🗺 Map View</Link>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 mb-6 bg-gray-100 p-1 rounded-lg w-fit">
        {[['browse', 'Browse Donations'], ['my-claims', 'My Claims']].map(([key, label]) => (
          <button
            key={key}
            onClick={() => setTab(key)}
            className={`px-4 py-1.5 rounded-md text-sm font-medium transition-colors ${
              tab === key ? 'bg-white shadow-sm text-gray-900' : 'text-gray-500 hover:text-gray-700'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {/* Browse tab */}
      {tab === 'browse' && (
        <>
          {/* Filters */}
          <div className="flex gap-2 mb-6 flex-wrap">
            {FOOD_TYPE_OPTIONS.map(type => (
              <button
                key={type}
                onClick={() => setFilter(f => ({ ...f, food_type: type }))}
                className={`px-3 py-1.5 rounded-full text-sm font-medium border transition-colors capitalize ${
                  filter.food_type === type
                    ? 'bg-brand-600 text-white border-brand-600'
                    : 'bg-white text-gray-600 border-gray-300 hover:border-brand-400'
                }`}
              >
                {type === 'all' ? 'All Types' : type}
              </button>
            ))}
          </div>

          {loading && <p className="text-center text-gray-500 py-12">Loading donations…</p>}
          {error   && <p className="text-center text-red-500 py-12">{error}</p>}

          {!loading && !error && donations.length === 0 && (
            <div className="text-center py-16">
              <span className="text-6xl">🍽️</span>
              <p className="mt-4 text-gray-500">No active donations found.</p>
            </div>
          )}

          <div className="space-y-4">
            {donations.map(donation => (
              <DonationCard
                key={donation.id}
                donation={donation}
                onClaim={handleClaim}
                claiming={claiming === donation.id}
                message={claimMsg[donation.id] || ''}
                onMessageChange={(msg) => setClaimMsg(m => ({ ...m, [donation.id]: msg }))}
              />
            ))}
          </div>
        </>
      )}

      {/* My claims tab */}
      {tab === 'my-claims' && (
        <div className="space-y-4">
          {myClaims.length === 0 && (
            <div className="text-center py-16">
              <span className="text-6xl">📋</span>
              <p className="mt-4 text-gray-500">You haven't claimed any donations yet.</p>
            </div>
          )}
          {myClaims.map(claim => (
            <div key={claim.id} className="card">
              <div className="flex items-start justify-between">
                <div>
                  <h3 className="font-semibold text-lg">{claim.donation_title}</h3>
                  <p className="text-sm text-gray-500 mt-1">
                    {claim.quantity} • {claim.food_type} • {claim.donation_status}
                  </p>
                  <p className="text-sm text-gray-400">📍 {claim.pickup_address}</p>
                  <p className="text-sm text-gray-400 mt-1">
                    Donor: {claim.donor_name} ({claim.donor_phone})
                  </p>
                </div>
                <span className={`shrink-0 inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold ${
                  claim.status === 'confirmed'  ? 'bg-green-100 text-green-700' :
                  claim.status === 'completed'  ? 'bg-purple-100 text-purple-700' :
                  'bg-yellow-100 text-yellow-700'
                }`}>
                  {claim.status}
                </span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
