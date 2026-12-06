import { useState, useEffect, type FormEvent } from 'react'
import { X, MapPin, Check, Copy } from 'lucide-react'

export interface NewPlacePayload {
  id: number
  name: string
  category: string
  lng: number
  lat: number
}

export interface PlaceModalProps {
  isOpen: boolean
  onClose: () => void
  initialCoords?: { lng: number; lat: number } | null
  onAddPlace: (place: NewPlacePayload) => void
}

export default function PlaceModal({
  isOpen,
  onClose,
  initialCoords,
  onAddPlace,
}: PlaceModalProps) {
  const [name, setName] = useState('')
  const [category, setCategory] = useState('city')
  const [lng, setLng] = useState('')
  const [lat, setLat] = useState('')
  const [copied, setCopied] = useState(false)

  useEffect(() => {
    if (initialCoords) {
      setLng(Number(initialCoords.lng).toFixed(4))
      setLat(Number(initialCoords.lat).toFixed(4))
    }
  }, [initialCoords])

  if (!isOpen) return null

  const sqlQuery = `INSERT INTO places (name, category, geom)\nVALUES ('${name || 'New Place'}', '${category}', ST_SetSRID(ST_MakePoint(${lng || 0}, ${lat || 0}), 4326));`

  const handleCopySql = () => {
    navigator.clipboard.writeText(sqlQuery)
    setCopied(true)
    window.setTimeout(() => setCopied(false), 2000)
  }

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault()
    if (!name.trim()) return

    onAddPlace({
      name: name.trim(),
      category,
      lng: parseFloat(lng),
      lat: parseFloat(lat),
      id: Date.now(),
    })

    setName('')
    onClose()
  }

  return (
    <div className="modal-backdrop">
      <div className="modal-card">
        <div className="modal-header">
          <div className="modal-title-row">
            <MapPin size={20} className="modal-icon" />
            <h2>Add New Location</h2>
          </div>
          <button type="button" className="modal-close-btn" onClick={onClose}>
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="modal-form">
          <div className="form-group">
            <label>Place Name</label>
            <input
              type="text"
              placeholder="e.g. Isfahan, Shiraz, Istanbul..."
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
              className="form-input"
              autoFocus
            />
          </div>

          <div className="form-group">
            <label>Category</label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="form-select"
            >
              <option value="city">City</option>
              <option value="capital">Capital</option>
              <option value="landmark">Landmark / POI</option>
              <option value="port">Port / Harbor</option>
              <option value="airport">Airport</option>
            </select>
          </div>

          <div className="form-row">
            <div className="form-group">
              <label>Longitude (°E)</label>
              <input
                type="number"
                step="any"
                value={lng}
                onChange={(e) => setLng(e.target.value)}
                required
                className="form-input"
              />
            </div>
            <div className="form-group">
              <label>Latitude (°N)</label>
              <input
                type="number"
                step="any"
                value={lat}
                onChange={(e) => setLat(e.target.value)}
                required
                className="form-input"
              />
            </div>
          </div>

          <div className="sql-preview-box">
            <div className="sql-header">
              <span>PostGIS SQL Equivalent</span>
              <button
                type="button"
                className="copy-sql-btn"
                onClick={handleCopySql}
              >
                {copied ? <Check size={12} /> : <Copy size={12} />}
                <span>{copied ? 'Copied' : 'Copy SQL'}</span>
              </button>
            </div>
            <pre className="sql-code">{sqlQuery}</pre>
          </div>

          <div className="modal-actions">
            <button type="button" className="btn-cancel" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="btn-submit">
              Add Place to Map
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
