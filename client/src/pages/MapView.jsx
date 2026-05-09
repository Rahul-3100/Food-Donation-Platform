import { useState, useEffect } from 'react'
import { MapContainer, TileLayer, Marker, Popup } from 'react-leaflet'
import { Link } from 'react-router-dom'
import L from 'leaflet'
import api from '../api'

// Fix default Leaflet marker icon broken by Vite
delete L.Icon.Default.prototype._getIconUrl
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
  iconUrl:       'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
  shadowUrl:     'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
})

// Color-coded icons based on food type
const icons = {
  cooked:   new L.Icon({ iconUrl: 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-red.png',    shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png', iconSize: [25, 41], iconAnchor: [12, 41], popupAnchor: [1, -34] }),
  packaged: new L.Icon({ iconUrl: 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-blue.png',   shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png', iconSize: [25, 41], iconAnchor: [12, 41], popupAnchor: [1, -34] }),
  raw:      new L.Icon({ iconUrl: 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-green.png',  shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png', iconSize: [25, 41], iconAnchor: [12, 41], popupAnchor: [1, -34] }),
}

export default function MapView() {
  const [donations, setDonations]   = useState([])
  const [loading,   setLoading]     = useState(true)
  const [claiming,  setClaiming]    = useState(null)
  const [userPos,   setUserPos]     = useState([20.5937, 78.9629])   // India center default

  useEffect(() => {
    api.get('/donations').then(res => {
      setDonations(res.data.filter(d => d.lat && d.lng))
      setLoading(false)
    })
    // Try to get user's location for map center
    navigator.geolocation?.getCurrentPosition(
      pos => setUserPos([pos.coords.latitude, pos.coords.longitude])
    )
  }, [])

  const handleClaim = async (donationId) => {
    setClaiming(donationId)
    try {
      await api.post('/claims', { donation_id: donationId })
      setDonations(prev =>
        prev.map(d => d.id === donationId ? { ...d, status: 'accepted' } : d)
      )
    } catch (err) {
      alert(err.response?.data?.error || 'Failed to claim')
    } finally {
      setClaiming(null)
    }
  }

  return (
    <div className="flex flex-col h-[calc(100vh-64px)]">
      {/* Toolbar */}
      <div className="flex items-center justify-between px-4 py-3 bg-white border-b">
        <h1 className="font-semibold text-lg">🗺 Donations Map</h1>
        <div className="flex items-center gap-4 text-xs text-gray-500">
          <span className="flex items-center gap-1"><span className="w-3 h-3 rounded-full bg-red-500 inline-block" /> Cooked</span>
          <span className="flex items-center gap-1"><span className="w-3 h-3 rounded-full bg-blue-500 inline-block" /> Packaged</span>
          <span className="flex items-center gap-1"><span className="w-3 h-3 rounded-full bg-green-500 inline-block" /> Raw</span>
          <Link to="/ngo" className="text-brand-600 font-medium hover:underline">← List View</Link>
        </div>
      </div>

      {loading && (
        <div className="flex-1 flex items-center justify-center text-gray-500">
          Loading map…
        </div>
      )}

      {!loading && (
        <MapContainer
          center={userPos}
          zoom={12}
          className="flex-1 z-0"
          style={{ height: '100%' }}
        >
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/">OpenStreetMap</a> contributors'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />
          {donations.map(d => (
            <Marker
              key={d.id}
              position={[parseFloat(d.lat), parseFloat(d.lng)]}
              icon={icons[d.food_type] || icons.packaged}
            >
              <Popup maxWidth={260}>
                <div className="text-sm">
                  <p className="font-bold text-base mb-1">{d.title}</p>
                  <p className="text-gray-600">{d.quantity} • {d.food_type}</p>
                  <p className="text-gray-500 text-xs mt-1">📍 {d.pickup_address}</p>
                  <p className="text-gray-500 text-xs">
                    ⏰ Expires: {new Date(d.expires_at).toLocaleString()}
                  </p>
                  <p className="text-gray-500 text-xs">By: {d.donor_name}</p>
                  {d.status === 'active' ? (
                    <button
                      onClick={() => handleClaim(d.id)}
                      disabled={claiming === d.id}
                      className="mt-2 w-full bg-brand-600 hover:bg-brand-700 text-white text-xs font-semibold py-1.5 rounded transition-colors disabled:opacity-50"
                    >
                      {claiming === d.id ? 'Claiming…' : 'Claim This Donation'}
                    </button>
                  ) : (
                    <span className="mt-2 block text-center text-xs font-medium text-gray-400 capitalize">
                      Status: {d.status}
                    </span>
                  )}
                </div>
              </Popup>
            </Marker>
          ))}
        </MapContainer>
      )}
    </div>
  )
}
