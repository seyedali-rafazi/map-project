import { useEffect, useMemo, useRef } from 'react'
import { useVirtualizer } from '@tanstack/react-virtual'
import { Search, Eye, EyeOff, Tag, RefreshCw, Scan } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { useAppDispatch, useAppSelector } from '@/app/store/hooks'
import {
  selectCategoryLabelsMap,
  selectViewportLoading,
  toggleLayerLabels,
  toggleViewportLoading,
} from '@/features/settings'
import {
  Badge,
  Button,
  Input,
  Label,
  Switch,
  Tabs,
  TabsList,
  TabsTrigger,
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@/shared/components/ui'
import { cn } from '@/shared/lib/utils'
import type { LayerCategory, MapEntity } from '@/shared/types/entities'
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

const ESTIMATED_ROW_HEIGHT = 60

export function LayersPanel() {
  const { t, i18n } = useTranslation()
  const dispatch = useAppDispatch()
  const scrollParentRef = useRef<HTMLDivElement | null>(null)

  const activeCategory = useAppSelector(selectActiveCategory)
  const categoryEnabled = useAppSelector(selectCategoryEnabled)
  const categoryLabels = useAppSelector(selectCategoryLabelsMap)
  const viewportLoading = useAppSelector(selectViewportLoading)
  const searchQuery = useAppSelector(selectEntitySearchQueryMap)
  const selectedEntity = useAppSelector(selectSelectedEntity)
  const isItemVisible = useAppSelector(selectIsEntityVisibleFn)

  const {
    aircrafts,
    airports,
    ships,
    maritimeTowers,
    categoryStatus,
    isViewportScoped,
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

  const rowVirtualizer = useVirtualizer({
    count: items.length,
    getScrollElement: () => scrollParentRef.current,
    estimateSize: () => ESTIMATED_ROW_HEIGHT,
    overscan: 8,
  })

  // Scroll back to top when switching category tabs
  useEffect(() => {
    scrollParentRef.current?.scrollTo({ top: 0 })
  }, [activeCategory])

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

  const virtualRows = rowVirtualizer.getVirtualItems()

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-3 px-3.5 pt-1 pb-3.5">
      {/* Segmented 4-category selector (Radix Tabs) */}
      <Tabs
        value={activeCategory}
        onValueChange={(value) => dispatch(setActiveCategory(value as LayerCategory))}
        className="shrink-0"
      >
        <TabsList className="grid h-auto w-full grid-cols-4 divide-x divide-border overflow-hidden rounded-[10px] border border-border bg-surface p-0 rtl:divide-x-reverse">
          {(Object.keys(ENTITY_CATEGORY_CONFIG) as LayerCategory[]).map((cat) => (
            <TabsTrigger
              key={cat}
              value={cat}
              title={t(ENTITY_CATEGORY_CONFIG[cat].labelKey)}
              className="flex flex-col items-center justify-center gap-1.5 rounded-none px-1.5 py-2.5 text-[0.62rem] font-semibold tracking-[0.04em] rtl:tracking-normal"
            >
              <span
                className="inline-flex"
                style={{
                  color:
                    activeCategory === cat
                      ? ENTITY_CATEGORY_CONFIG[cat].color
                      : 'inherit',
                }}
              >
                {ENTITY_CATEGORY_CONFIG[cat].icon}
              </span>
              <span>{t(ENTITY_CATEGORY_CONFIG[cat].shortLabelKey)}</span>
            </TabsTrigger>
          ))}
        </TabsList>
      </Tabs>

      {/* Category Switch + Count */}
      <div className="flex shrink-0 items-center justify-between gap-2.5">
        <Label className="inline-flex cursor-pointer items-center gap-2.5">
          <Switch
            checked={categoryEnabled[activeCategory]}
            onCheckedChange={() => dispatch(toggleCategory(activeCategory))}
          />
          <span className="text-[0.8rem] font-medium text-muted-foreground">
            {t('layers.showCategory', { category: activeCategoryLabel })}
          </span>
        </Label>
        <div className="inline-flex items-center gap-1.5">
          {isViewportScoped && (
            <Badge
              variant="info"
              className="px-1.5 py-0.5 text-[0.66rem]"
              title={t('layers.toggleViewport')}
            >
              {t('layers.viewportBadge')}
            </Badge>
          )}
          <span className="text-[0.76rem] tabular-nums text-muted-foreground">
            {visibleCount.toLocaleString()}/{items.length.toLocaleString()}
          </span>
        </div>
      </div>

      {/* Quick Actions */}
      <div className="flex shrink-0 items-center gap-2">
        <Tooltip>
          <TooltipTrigger asChild>
            <Button
              type="button"
              variant="secondary"
              size="icon-xs"
              className="size-[30px] rounded-full border-white/8 bg-surface-elevated text-slate-300 hover:bg-[#353942] hover:text-white"
              onClick={() =>
                dispatch(
                  setCategoryItemsVisibility({
                    category: activeCategory,
                    visible: true,
                  })
                )
              }
            >
              <Eye size={15} />
            </Button>
          </TooltipTrigger>
          <TooltipContent>{t('layers.showAll')}</TooltipContent>
        </Tooltip>

        <Tooltip>
          <TooltipTrigger asChild>
            <Button
              type="button"
              variant="secondary"
              size="icon-xs"
              className="size-[30px] rounded-full border-white/8 bg-surface-elevated text-slate-300 hover:bg-[#353942] hover:text-white"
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
            </Button>
          </TooltipTrigger>
          <TooltipContent>{t('layers.hideAll')}</TooltipContent>
        </Tooltip>

        <Tooltip>
          <TooltipTrigger asChild>
            <Button
              type="button"
              variant="secondary"
              size="icon-xs"
              className={cn(
                'size-[30px] rounded-full border-white/8 bg-surface-elevated text-slate-300 hover:bg-[#353942] hover:text-white',
                categoryLabels[activeCategory] &&
                  'border-[var(--rail-accent-border)] bg-[var(--rail-accent-bg)] text-[var(--rail-accent)] hover:bg-[var(--rail-accent-bg)] hover:text-[var(--rail-accent)]'
              )}
              onClick={() => dispatch(toggleLayerLabels(activeCategory))}
            >
              <Tag size={14} />
            </Button>
          </TooltipTrigger>
          <TooltipContent>{t('layers.toggleLabels')}</TooltipContent>
        </Tooltip>

        <Tooltip>
          <TooltipTrigger asChild>
            <Button
              type="button"
              variant="secondary"
              size="icon-xs"
              className={cn(
                'size-[30px] rounded-full border-white/8 bg-surface-elevated text-slate-300 hover:bg-[#353942] hover:text-white',
                viewportLoading &&
                  'border-[var(--rail-accent-border)] bg-[var(--rail-accent-bg)] text-[var(--rail-accent)] hover:bg-[var(--rail-accent-bg)] hover:text-[var(--rail-accent)]'
              )}
              onClick={() => dispatch(toggleViewportLoading())}
            >
              <Scan size={14} />
            </Button>
          </TooltipTrigger>
          <TooltipContent>{t('layers.toggleViewport')}</TooltipContent>
        </Tooltip>

        <Tooltip>
          <TooltipTrigger asChild>
            <Button
              type="button"
              variant="secondary"
              size="icon-xs"
              className="size-[30px] rounded-full border-white/8 bg-surface-elevated text-slate-300 hover:bg-[#353942] hover:text-white"
              disabled={activeStatus.isFetching}
              onClick={() => void refetchEntities(activeCategory)}
            >
              <RefreshCw
                size={14}
                className={cn(activeStatus.isFetching && 'animate-spin')}
              />
            </Button>
          </TooltipTrigger>
          <TooltipContent>{t('layers.refresh')}</TooltipContent>
        </Tooltip>
      </div>

      {/* Search Box */}
      <div className="relative flex shrink-0 items-center">
        <Search
          size={15}
          className="pointer-events-none absolute start-3 text-gray-500"
        />
        <Input
          type="text"
          className="latin-digits h-9.5 rounded-lg border-border bg-surface ps-9 text-[0.84rem]"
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

      {/* Virtualized Scrollable Entity List */}
      <div
        ref={scrollParentRef}
        className="thin-scrollbar flex min-h-0 flex-1 flex-col overflow-y-auto pe-1.5"
      >
        {activeStatus.isLoading ? (
          <div className="px-3 py-6 text-center text-[0.8rem] text-gray-500">
            {t('layers.loadingItems', { category: searchCategoryText })}
          </div>
        ) : activeStatus.isError ? (
          <div className="flex flex-col items-center gap-2.5 px-3 py-6 text-center text-[0.8rem] text-red-400">
            <span>{t('layers.errorLoading')}</span>
            <Button
              type="button"
              variant="destructive"
              size="sm"
              onClick={() => void refetchEntities(activeCategory)}
            >
              {t('layers.retry')}
            </Button>
          </div>
        ) : items.length === 0 ? (
          <div className="px-3 py-6 text-center text-[0.8rem] text-gray-500">
            {t('layers.noItemsFound', { category: searchCategoryText })}
          </div>
        ) : (
          <div
            style={{
              height: `${rowVirtualizer.getTotalSize()}px`,
              width: '100%',
              position: 'relative',
            }}
          >
            {virtualRows.map((virtualRow) => {
              const item = items[virtualRow.index]
              if (!item) return null
              return (
                <div
                  key={item.id}
                  data-index={virtualRow.index}
                  ref={rowVirtualizer.measureElement}
                  style={{
                    position: 'absolute',
                    top: 0,
                    left: 0,
                    width: '100%',
                    transform: `translateY(${virtualRow.start}px)`,
                  }}
                >
                  <EntityListRow
                    category={activeCategory}
                    item={item}
                    visible={isItemVisible(activeCategory, item.id)}
                    isSelected={
                      selectedEntity?.category === activeCategory &&
                      selectedEntity?.id === item.id
                    }
                    onFocus={(cat, id) =>
                      dispatch(focusEntity({ category: cat, id }))
                    }
                    onToggleVisibility={(cat, id) =>
                      dispatch(toggleItemVisibility({ category: cat, id }))
                    }
                  />
                </div>
              )
            })}
          </div>
        )}
      </div>

      {selectedData && selectedEntity && (
        <SelectedEntityCard selected={selectedEntity} data={selectedData} />
      )}
    </div>
  )
}

export default LayersPanel
