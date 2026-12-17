import { useMemo, type ReactNode } from 'react'
import {
  Plane,
  Building2,
  Ship,
  RadioTower,
  Search,
  Eye,
  EyeOff,
  Tag,
  RefreshCw,
} from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { useMapLayers } from '../context/MapLayersContext'
import {
  SHIP_CATEGORY_PALETTE,
  resolveShipCategory,
} from '../layers/ship/shipIcons'
import type {
  AircraftEntity,
  AirportEntity,
  LayerCategory,
  MapEntity,
  MaritimeTowerEntity,
  ShipEntity,
} from '../types/entities'

const CATEGORY_CONFIG: Record<
  LayerCategory,
  { labelKey: string; shortLabelKey: string; icon: ReactNode; color: string }
> = {
  aircrafts: {
    labelKey: 'layers.categories.aircrafts',
    shortLabelKey: 'layers.categories.aircraftsShort',
    icon: <Plane size={15} />,
    color: '#f2fa0a',
  },
  airports: {
    labelKey: 'layers.categories.airports',
    shortLabelKey: 'layers.categories.airportsShort',
    icon: <Building2 size={15} />,
    color: '#60a5fa',
  },
  ships: {
    labelKey: 'layers.categories.ships',
    shortLabelKey: 'layers.categories.shipsShort',
    icon: <Ship size={15} />,
    color: '#34d399',
  },
  maritimeTowers: {
    labelKey: 'layers.categories.maritimeTowers',
    shortLabelKey: 'layers.categories.maritimeTowersShort',
    icon: <RadioTower size={15} />,
    color: '#a78bfa',
  },
}

function getItemLabel(category: LayerCategory, item: MapEntity) {
  if (category === 'aircrafts') {
    const a = item as AircraftEntity
    return {
      primary: a.callsign,
      secondaryText: `${a.airline} · ${a.aircraftType} · ${a.origin}→${a.destination}`,
      secondaryMetric: null as string | null,
    }
  }
  if (category === 'airports') {
    const a = item as AirportEntity
    const codes = [a.iata, a.icao].filter(Boolean).join(' / ')
    const location = [a.city, a.country].filter(Boolean).join(', ')
    return {
      primary: a.name,
      secondaryText: [codes, location].filter(Boolean).join(' · '),
      secondaryMetric: null as string | null,
    }
  }
  if (category === 'ships') {
    const s = item as ShipEntity
    return {
      primary: s.name,
      secondaryText: `${s.vesselType} · ${s.originPort}→${s.destinationPort}`,
      secondaryMetric: `${s.speedKnots} kn`,
    }
  }
  const t = item as MaritimeTowerEntity
  return {
    primary: t.name,
    secondaryText: `${t.code} · ${t.waterBody}`,
    secondaryMetric: `${t.radarRangeNm} NM`,
  }
}

function matchesSearch(
  category: LayerCategory,
  item: MapEntity,
  query: string
): boolean {
  const q = query.toLowerCase().trim()
  if (!q) return true
  const { primary, secondaryText, secondaryMetric } = getItemLabel(category, item)
  const secondary = [secondaryText, secondaryMetric].filter(Boolean).join(' · ')
  if (
    primary.toLowerCase().includes(q) ||
    secondary.toLowerCase().includes(q) ||
    item.id.toLowerCase().includes(q)
  ) {
    return true
  }
  return JSON.stringify(item).toLowerCase().includes(q)
}

export default function LayersPanel() {
  const { t, i18n } = useTranslation()
  const {
    activeCategory,
    setActiveCategory,
    categoryEnabled,
    toggleCategory,
    categoryLabels,
    toggleCategoryLabels,
    isItemVisible,
    toggleItemVisibility,
    setCategoryItemsVisibility,
    searchQuery,
    setSearchQuery,
    selectedEntity,
    focusEntity,
    aircrafts,
    airports,
    ships,
    maritimeTowers,
    getEntityData,
    categoryStatus,
    refetchEntities,
  } = useMapLayers()

  const activeStatus = categoryStatus[activeCategory]

  const items = useMemo(() => {
    const data: MapEntity[] =
      activeCategory === 'aircrafts'
        ? aircrafts
        : activeCategory === 'airports'
        ? airports
        : activeCategory === 'ships'
        ? ships
        : maritimeTowers
    return data.filter((item) =>
      matchesSearch(activeCategory, item, searchQuery[activeCategory])
    )
  }, [
    activeCategory,
    aircrafts,
    airports,
    ships,
    maritimeTowers,
    searchQuery,
  ])

  const visibleCount = useMemo(
    () =>
      items.reduce(
        (acc, item) => acc + (isItemVisible(activeCategory, item.id) ? 1 : 0),
        0
      ),
    [items, isItemVisible, activeCategory]
  )

  const selectedData = selectedEntity
    ? getEntityData(selectedEntity.category, selectedEntity.id)
    : null

  const activeCategoryLabel = t(CATEGORY_CONFIG[activeCategory].labelKey)
  const searchCategoryText =
    i18n.language === 'en'
      ? activeCategoryLabel.toLowerCase()
      : activeCategoryLabel

  return (
    <div className="drawer-body">
      {/* Segmented 4-category selector */}
      <div
        className="drawer-segmented-tabs"
        style={{ gridTemplateColumns: 'repeat(4, 1fr)' }}
      >
        {(Object.keys(CATEGORY_CONFIG) as LayerCategory[]).map((cat) => (
          <button
            key={cat}
            type="button"
            className={`drawer-seg-tab ${activeCategory === cat ? 'is-active' : ''}`}
            onClick={() => setActiveCategory(cat)}
            title={t(CATEGORY_CONFIG[cat].labelKey)}
          >
            <span
              style={{
                color:
                  activeCategory === cat
                    ? CATEGORY_CONFIG[cat].color
                    : 'inherit',
                display: 'inline-flex',
              }}
            >
              {CATEGORY_CONFIG[cat].icon}
            </span>
            <span>{t(CATEGORY_CONFIG[cat].shortLabelKey)}</span>
          </button>
        ))}
      </div>

      {/* Category Switch + Count */}
      <div className="drawer-control-row">
        <label className="drawer-switch-label">
          <button
            type="button"
            role="switch"
            aria-checked={categoryEnabled[activeCategory]}
            className={`drawer-switch ${categoryEnabled[activeCategory] ? 'is-on' : ''}`}
            onClick={() => toggleCategory(activeCategory)}
          >
            <span className="drawer-switch-thumb" />
          </button>
          <span className="drawer-switch-text">
            {t('layers.showCategory', { category: activeCategoryLabel })}
          </span>
        </label>
        <span className="drawer-count-badge">
          {visibleCount.toLocaleString()}/{items.length.toLocaleString()}
        </span>
      </div>

      {/* Quick Actions: Show All / Hide All / Labels */}
      <div className="drawer-circle-actions">
        <button
          type="button"
          className="circle-action-btn"
          title={t('layers.showAll')}
          onClick={() => setCategoryItemsVisibility(activeCategory, true)}
        >
          <Eye size={15} />
        </button>
        <button
          type="button"
          className="circle-action-btn"
          title={t('layers.hideAll')}
          onClick={() => setCategoryItemsVisibility(activeCategory, false)}
        >
          <EyeOff size={15} />
        </button>
        <button
          type="button"
          className={`circle-action-btn ${categoryLabels[activeCategory] ? 'is-highlighted' : ''}`}
          title={t('layers.toggleLabels')}
          onClick={() => toggleCategoryLabels(activeCategory)}
        >
          <Tag size={14} />
        </button>
        <button
          type="button"
          className={`circle-action-btn ${activeStatus.isFetching ? 'is-spinning' : ''}`}
          title={t('layers.refresh')}
          disabled={activeStatus.isFetching}
          onClick={() => void refetchEntities(activeCategory)}
        >
          <RefreshCw size={14} />
        </button>
      </div>

      {/* Search Box */}
      <div className="drawer-search-box">
        <Search size={15} className="drawer-search-icon" />
        <input
          type="text"
          className="drawer-search-input"
          placeholder={t('layers.searchPlaceholder', {
            category: searchCategoryText,
          })}
          value={searchQuery[activeCategory]}
          onChange={(e) => setSearchQuery(activeCategory, e.target.value)}
        />
      </div>

      {/* Scrollable Entity List */}
      <div className="drawer-list">
        {activeStatus.isLoading ? (
          <div className="empty-state">
            {t('layers.loadingItems', { category: searchCategoryText })}
          </div>
        ) : activeStatus.isError ? (
          <div className="empty-state drawer-error-state">
            <span>{t('layers.errorLoading')}</span>
            <button
              type="button"
              className="drawer-retry-btn"
              onClick={() => void refetchEntities(activeCategory)}
            >
              {t('layers.retry')}
            </button>
          </div>
        ) : items.length === 0 ? (
          <div className="empty-state">
            {t('layers.noItemsFound', { category: searchCategoryText })}
          </div>
        ) : (
          items.map((item) => {
            const { primary, secondaryText, secondaryMetric } = getItemLabel(
              activeCategory,
              item
            )
            const visible = isItemVisible(activeCategory, item.id)
            const isSelected =
              selectedEntity?.category === activeCategory &&
              selectedEntity?.id === item.id

            const shipColor =
              activeCategory === 'ships'
                ? SHIP_CATEGORY_PALETTE[
                    resolveShipCategory((item as ShipEntity).vesselType)
                  ].fill
                : null

            return (
              <div
                key={item.id}
                className={`drawer-list-row ${isSelected ? 'is-selected' : ''}`}
                style={{ opacity: visible ? 1 : 0.45 }}
                onClick={() => focusEntity(activeCategory, item.id)}
              >
                <div className="drawer-row-text">
                  <div className="drawer-row-title-wrap">
                    {shipColor && (
                      <span
                        className="theme-swatch-dot"
                        style={{
                          background: shipColor,
                          borderColor: 'rgba(0,0,0,0.4)',
                          width: 9,
                          height: 9,
                        }}
                      />
                    )}
                    <span className="drawer-row-title">{primary}</span>
                  </div>
                  <span className="drawer-row-sub">
                    <span className="latin-digits">{secondaryText}</span>
                    {secondaryMetric && <> · {secondaryMetric}</>}
                  </span>
                </div>
                <button
                  type="button"
                  className={`row-eye-btn ${visible ? 'is-visible' : ''}`}
                  onClick={(e) => {
                    e.stopPropagation()
                    toggleItemVisibility(activeCategory, item.id)
                  }}
                  title={visible ? t('layers.hideItem') : t('layers.showItem')}
                >
                  {visible ? <Eye size={16} /> : <EyeOff size={16} />}
                </button>
              </div>
            )
          })
        )}
      </div>

      {/* Pinned SELECTED Card */}
      {selectedData && selectedEntity && (
        <div className="ase-selected-card">
          <div className="ase-selected-header">
            <span
              className="ase-selected-icon"
              style={{ color: CATEGORY_CONFIG[selectedEntity.category].color }}
            >
              {CATEGORY_CONFIG[selectedEntity.category].icon}
            </span>
            <span className="ase-selected-label">{t('layers.selected')}</span>
            <span className="ase-selected-id-chip">{selectedEntity.id}</span>
          </div>

          {selectedEntity.category === 'aircrafts' && (() => {
            const ac = selectedData as AircraftEntity
            return (
              <>
                <div className="ase-selected-name">{ac.callsign}</div>
                <div className="ase-selected-meta latin-digits">{ac.airline}</div>
                <div
                  className="ase-selected-meta latin-digits"
                  style={{ marginTop: 4 }}
                >
                  {ac.originName} → {ac.destinationName}
                </div>
                <div className="ase-selected-meta">
                  {t('layers.alt')}: {ac.altitudeFt.toLocaleString()}{' '}
                  {t('filter.units.ft')} · {ac.speedKnots}{' '}
                  {t('filter.units.kts')}
                </div>
              </>
            )
          })()}

          {selectedEntity.category === 'airports' && (() => {
            const ap = selectedData as AirportEntity
            return (
              <>
                <div className="ase-selected-name">{ap.name}</div>
                <div className="ase-selected-meta latin-digits">
                  {ap.iata} / {ap.icao}
                </div>
                <div className="ase-selected-meta" style={{ marginTop: 4 }}>
                  <span className="latin-digits">{ap.city}</span> · {ap.runways}{' '}
                  {t('layers.runways')}
                </div>
              </>
            )
          })()}

          {selectedEntity.category === 'ships' && (() => {
            const shp = selectedData as ShipEntity
            return (
              <>
                <div className="ase-selected-name">{shp.name}</div>
                <div className="ase-selected-meta latin-digits">
                  {shp.vesselType} · MMSI {shp.mmsi}
                </div>
                <div className="ase-selected-meta" style={{ marginTop: 4 }}>
                  <span className="latin-digits">
                    {shp.originPort} → {shp.destinationPort}
                  </span>{' '}
                  · {shp.speedKnots} {t('filter.units.kn')}
                </div>
              </>
            )
          })()}

          {selectedEntity.category === 'maritimeTowers' && (() => {
            const twr = selectedData as MaritimeTowerEntity
            return (
              <>
                <div className="ase-selected-name">{twr.name}</div>
                <div className="ase-selected-meta latin-digits">
                  {twr.code} · {twr.towerType}
                </div>
                <div className="ase-selected-meta" style={{ marginTop: 4 }}>
                  {t('layers.range')}: {twr.radarRangeNm} {t('filter.units.NM')}{' '}
                  · <span className="latin-digits">{twr.status}</span>
                </div>
              </>
            )
          })()}
        </div>
      )}
    </div>
  )
}
