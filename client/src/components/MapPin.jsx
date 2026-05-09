import L from 'leaflet'

/**
 * MapPin — returns a custom DivIcon for Leaflet markers.
 * Used to render color-coded, emoji-enhanced pins.
 *
 * Usage (inside react-leaflet <Marker icon={MapPin({ foodType: 'cooked' })} />)
 */
const COLORS = {
  cooked:   '#ef4444',  // red
  packaged: '#3b82f6',  // blue
  raw:      '#22c55e',  // green
}

const EMOJIS = {
  cooked:   '🍛',
  packaged: '📦',
  raw:      '🥦',
}

export default function MapPin({ foodType = 'cooked' }) {
  const color = COLORS[foodType] ?? '#6b7280'
  const emoji = EMOJIS[foodType] ?? '🍽️'

  return new L.DivIcon({
    className: '',
    html: `
      <div style="
        background: ${color};
        width: 36px;
        height: 36px;
        border-radius: 50% 50% 50% 0;
        transform: rotate(-45deg);
        border: 3px solid white;
        box-shadow: 0 2px 6px rgba(0,0,0,0.3);
        display: flex;
        align-items: center;
        justify-content: center;
      ">
        <span style="transform: rotate(45deg); font-size: 16px; line-height: 1;">
          ${emoji}
        </span>
      </div>
    `,
    iconSize:   [36, 36],
    iconAnchor: [18, 36],
    popupAnchor:[0, -36],
  })
}
