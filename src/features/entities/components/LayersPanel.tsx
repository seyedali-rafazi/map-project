import { useMemo } from 'react'
import { Search, Eye, EyeOff, Tag, RefreshCw } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { useAppDispatch, useAppSelector } from '../../../app/store/hooks'
import {
  selectCategoryLabelsMap,
  toggleLayerLabels,
} from '../../settings'
import type { LayerCategory, MapEntity } from '../../../shared/types/entities'
import { ENTITY_CATEGORY_CONFIG } from '../constants/categoryConfig'
import { useEntityLookup } from '../hooks/useEntityLookup'
import {
  selectActiveCategory,
  selectCategoryEnabled,
  selectEntitySearchQueryMap,
  selectIsEntityVisibleFn,
  selectSelectedEntity,
} from '../store/entitiesUiSelectors'
import {
  focusEntity,
  setActiveCategory,
  setCategoryItemsVisibility,
  setEntitySearchQuery,
  toggleCategory,
  toggleItemVisibility,
} from '../store/entitiesUiSlice'
import { matchesEntitySearch } from '../utils/entityFormatters'
import { EntityListRow } from './EntityListRow'
import { SelectedEntityCard } from './SelectedEntityCard'

export function LayersPanel() {
  const { t, i18n } = useTranslation()
  const dispatch = useAppDispatch()

  const activeCategory = useAppSelector(selectActiveCategory)
  const categoryEnabled = useAppSelector(selectCategoryEnabled)
  const categoryLabels = useAppSelector(selectCategoryLabelsMap)
  const searchQuery = useAppSelector(selectEntitySearchQueryMap)
  const selectedEntity = useAppSelector(selectSelectedEntity)
  const isItemVisible = useAppSelector(selectIsEntityVisibleFn)

  const {
    aircrafts,
    airports,
    ships,
    maritimeTowers,
    categoryStatus,
    refetchEntities,
    getEntityData,
  } = useEntityLookup()

  const activeStatus = categoryStatus[activeCategory]
  const activeQueryText = searchQuery[activeCategory]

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
      matchesEntitySearch(activeCategory, item, activeQueryText)
    )
  }, [
    activeCategory,
    aircrafts,
    airports,
    ships,
    maritimeTowers,
    activeQueryText,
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

  const activeCategoryLabel = t(ENTITY_CATEGORY_CONFIG[activeCategory].labelKey)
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
        {(Object.keys(ENTITY_CATEGORY_CONFIG) as LayerCategory[]).map((cat) => (
          <button
            key={cat}
            type="button"
            className={`drawer-seg-tab ${activeCategory === cat ? 'is-active' : ''}`}
            onClick={() => dispatch(setActiveCategory(cat))}
            title={t(ENTITY_CATEGORY_CONFIG[cat].labelKey)}
          >
            <span
              style={{
                color:
                  activeCategory === cat
                    ? ENTITY_CATEGORY_CONFIG[cat].color
                    : 'inherit',
                display: 'inline-flex',
              }}
            >
              {ENTITY_CATEGORY_CONFIG[cat].icon}
            </span>
            <span>{t(ENTITY_CATEGORY_CONFIG[cat].shortLabelKey)}</span>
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
            onClick={() => dispatch(toggleCategory(activeCategory))}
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

      {/* Quick Actions */}
      <div className="drawer-circle-actions">
        <button
          type="button"
          className="circle-action-btn"
          title={t('layers.showAll')}
          onClick={() =>
            dispatch(
              setCategoryItemsVisibility({ category: activeCategory, visible: true })
            )
          }
        >
          <Eye size={15} />
        </button>
        <button
          type="button"
          className="circle-action-btn"
          title={t('layers.hideAll')}
          onClick={() =>
            dispatch(
              setCategoryItemsVisibility({
                category: activeCategory,
                visible: false,
              })
            )
          }
        >
          <EyeOff size={15} />
        </button>
        <button
          type="button"
          className={`circle-action-btn ${categoryLabels[activeCategory] ? 'is-highlighted' : ''}`}
          title={t('layers.toggleLabels')}
          onClick={() => dispatch(toggleLayerLabels(activeCategory))}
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
          value={activeQueryText}
          onChange={(e) =>
            dispatch(
              setEntitySearchQuery({
                category: activeCategory,
                query: e.target.value,
              })
            )
          }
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
          items.map((item) => (
            <EntityListRow
              key={item.id}
              category={activeCategory}
              item={item}
              visible={isItemVisible(activeCategory, item.id)}
              isSelected={
                selectedEntity?.category === activeCategory &&
                selectedEntity?.id === item.id
              }
              onFocus={(cat, id) => dispatch(focusEntity({ category: cat, id }))}
              onToggleVisibility={(cat, id) =>
                dispatch(toggleItemVisibility({ category: cat, id }))
              }
            />
          ))
        )}
      </div>

      {selectedData && selectedEntity && (
        <SelectedEntityCard selected={selectedEntity} data={selectedData} />
      )}
    </div>
  )
}

export default LayersPanel
