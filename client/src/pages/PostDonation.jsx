import { useState } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import api from '../api'

const FOOD_TYPES = [
  { value: 'cooked',    label: '🍛 Cooked Food' },
  { value: 'packaged',  label: '📦 Packaged Food' },
  { value: 'raw',       label: '🥦 Raw Ingredients' },
]

// Default expiry = 4 hours from now
const defaultExpiry = () => {
  const d = new Date(Date.now() + 4 * 60 * 60 * 1000)
  return d.toISOString().slice(0, 16)   // "YYYY-MM-DDTHH:mm"
}

export default function PostDonation() {
  const navigate = useNavigate()
  const [form, setForm] = useState({
    title: '', description: '', quantity: '',
    food_type: 'cooked', expires_at: defaultExpiry(),
    pickup_address: '', lat: '', lng: '',
  })
  const [error,   setError]   = useState('')
  const [loading, setLoading] = useState(false)

  const handle = (field) => (e) => setForm(f => ({ ...f, [field]: e.target.value }))

  // Try to geolocate the user's current position
  const handleGeolocate = () => {
    if (!navigator.geolocation) return alert('Geolocation not supported in this browser.')
    navigator.geolocation.getCurrentPosition(
      (pos) => setForm(f => ({
        ...f,
        lat: pos.coords.latitude.toFixed(6),
        lng: pos.coords.longitude.toFixed(6),
      })),
      () => alert('Could not get location. Please enter manually.')
    )
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      await api.post('/donations', {
        ...form,
        lat: form.lat ? parseFloat(form.lat) : undefined,
        lng: form.lng ? parseFloat(form.lng) : undefined,
      })
      navigate('/donor')
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to post donation')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="max-w-2xl mx-auto px-4 py-8">
      <div className="flex items-center gap-3 mb-8">
        <Link to="/donor" className="text-gray-400 hover:text-gray-600">←</Link>
        <div>
          <h1 className="text-2xl font-bold">Post a Donation</h1>
          <p className="text-gray-500 text-sm">Help someone who needs it</p>
        </div>
      </div>

      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 rounded-lg px-4 py-3 mb-6 text-sm">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="card space-y-5">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Title *</label>
          <input className="input" placeholder="e.g. 20 plates of dal rice" value={form.title} onChange={handle('title')} required />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Description</label>
          <textarea className="input resize-none" rows={3} placeholder="Any allergies, packaging details, etc." value={form.description} onChange={handle('description')} />
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Quantity *</label>
            <input className="input" placeholder="e.g. 20 plates / 5 kg" value={form.quantity} onChange={handle('quantity')} required />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Food Type *</label>
            <select className="input" value={form.food_type} onChange={handle('food_type')}>
              {FOOD_TYPES.map(t => <option key={t.value} value={t.value}>{t.label}</option>)}
            </select>
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Expires At *</label>
          <input type="datetime-local" className="input" value={form.expires_at} onChange={handle('expires_at')} required min={new Date().toISOString().slice(0,16)} />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Pickup Address *</label>
          <textarea className="input resize-none" rows={2} placeholder="Full address for pickup" value={form.pickup_address} onChange={handle('pickup_address')} required />
        </div>

        {/* Location */}
        <div>
          <div className="flex items-center justify-between mb-1">
            <label className="block text-sm font-medium text-gray-700">Location (lat / lng)</label>
            <button type="button" onClick={handleGeolocate} className="text-xs text-brand-600 hover:underline font-medium">
              📍 Use my location
            </button>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <input className="input" placeholder="Latitude" value={form.lat} onChange={handle('lat')} />
            <input className="input" placeholder="Longitude" value={form.lng} onChange={handle('lng')} />
          </div>
          <p className="text-xs text-gray-400 mt-1">Used for map view & distance filtering. Optional but recommended.</p>
        </div>

        <div className="flex gap-3 pt-2">
          <Link to="/donor" className="btn-secondary flex-1 text-center">Cancel</Link>
          <button type="submit" className="btn-primary flex-1" disabled={loading}>
            {loading ? 'Posting…' : 'Post Donation'}
          </button>
        </div>
      </form>
    </div>
  )
}
