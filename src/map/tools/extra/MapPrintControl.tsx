import { useEffect, useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Printer, Download } from 'lucide-react'
import { useAppSelector } from '../../../app/store/hooks'
import {
  selectCategoryEnabled,
  useEntityLookup,
} from '../../../features/entities'
import {
  selectCoordinateFormat,
  selectMapProjection,
  selectMapTheme,
} from '../../../features/settings'
import { isRtlLanguage } from '../../../i18n'
import { toast } from '../../../shared/components/ui/Toast'
import { useMapInstance } from '../../core/MapInstanceContext'
import type { ToolItemConfig } from '../types/mapTools.types'
import { Modal } from '../ui/Modal'
import {
  captureMapCanvasDataUrl,
  downloadMapReportPng,
  printMapReportToPdf,
  type PageOrientation,
  type PaperSize,
  type ReportLegendItem,
} from './mapReportExport'

export interface MapPrintControlProps {
  config?: ToolItemConfig
  openSignal?: number
}

export function MapPrintControl({ openSignal }: MapPrintControlProps) {
  const { t, i18n } = useTranslation()
  const map = useMapInstance()
  const isRtl = isRtlLanguage(i18n.language)

  const theme = useAppSelector(selectMapTheme)
  const projection = useAppSelector(selectMapProjection)
  const coordinateFormat = useAppSelector(selectCoordinateFormat)
  const categoryEnabled = useAppSelector(selectCategoryEnabled)
  const { aircrafts, airports, ships, maritimeTowers } = useEntityLookup()

  const [open, setOpen] = useState(false)
  const [previewUrl, setPreviewUrl] = useState<string | null>(null)
  const [title, setTitle] = useState('')
  const [subtitle, setSubtitle] = useState('')
  const [paperSize, setPaperSize] = useState<PaperSize>('A4')
  const [orientation, setOrientation] = useState<PageOrientation>('landscape')
  const [includeLegend, setIncludeLegend] = useState(true)
  const [includeCompass, setIncludeCompass] = useState(true)
  const [includeScaleBar, setIncludeScaleBar] = useState(true)
  const [includeMetadata, setIncludeMetadata] = useState(true)
  const [isExporting, setIsExporting] = useState(false)

  const openModal = () => {
    setTitle((prev) => prev || t('print.defaultReportTitle'))
    if (map) {
      try {
        setPreviewUrl(captureMapCanvasDataUrl(map))
      } catch {
        setPreviewUrl(null)
      }
    }
    setOpen(true)
  }

  useEffect(() => {
    if (openSignal && openSignal > 0) {
      openModal()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [openSignal])

  const legendItems = useMemo<ReportLegendItem[]>(() => {
    const items: ReportLegendItem[] = []
    if (categoryEnabled.aircrafts) {
      items.push({
        label: t('layers.categories.aircrafts'),
        color: '#f59e0b',
        count: aircrafts.length,
      })
    }
    if (categoryEnabled.airports) {
      items.push({
        label: t('layers.categories.airports'),
        color: '#10b981',
        count: airports.length,
      })
    }
    if (categoryEnabled.ships) {
      items.push({
        label: t('layers.categories.ships'),
        color: '#38bdf8',
        count: ships.length,
      })
    }
    if (categoryEnabled.maritimeTowers) {
      items.push({
        label: t('layers.categories.maritimeTowers'),
        color: '#a855f7',
        count: maritimeTowers.length,
      })
    }
    return items
  }, [
    categoryEnabled,
    aircrafts.length,
    airports.length,
    ships.length,
    maritimeTowers.length,
    t,
  ])

  const buildReportOptions = () => {
    if (!map) return null
    return {
      map,
      title: title.trim() || t('print.defaultReportTitle'),
      subtitle: subtitle.trim(),
      paperSize,
      orientation,
      includeLegend,
      includeCompass,
      includeScaleBar,
      includeMetadata,
      legendItems,
      coordinateFormat,
      themeName: t(`basemaps.${theme}.name`),
      projectionLabel:
        projection === 'globe'
          ? t('sidebar.items.globe')
          : '2D Mercator',
      isRtl,
      labels: {
        legendTitle: t('print.legendTitle'),
        north: t('print.north'),
        east: t('print.east'),
        south: t('print.south'),
        west: t('print.west'),
        centerLabel: t('print.centerLabel'),
        zoomLabel: t('print.zoomLabel'),
        projectionLabel: t('print.projectionLabel'),
        themeLabel: t('print.themeLabel'),
        generatedAt: t('print.generatedAt'),
        scaleUnitMap: {
          m: t('mapTools.scaleBar.units.m'),
          km: t('mapTools.scaleBar.units.km'),
          ft: t('mapTools.scaleBar.units.ft'),
          mi: t('mapTools.scaleBar.units.mi'),
          nm: t('mapTools.scaleBar.units.nm'),
        },
        itemsCount: (count: number) =>
          t('print.itemsCount', { count: count.toLocaleString() }),
      },
    }
  }

  const handlePrintPdf = () => {
    const opts = buildReportOptions()
    if (!opts) return
    const ok = printMapReportToPdf(opts)
    if (ok) {
      toast.success(t('print.exportedPdfToast'))
    } else {
      toast.error(t('print.exportErrorToast'))
    }
  }

  const handleDownloadPng = async () => {
    const opts = buildReportOptions()
    if (!opts) return
    setIsExporting(true)
    try {
      const ok = await downloadMapReportPng(opts)
      if (ok) {
        toast.success(t('print.exportedPngToast'))
      } else {
        toast.error(t('print.exportErrorToast'))
      }
    } catch {
      toast.error(t('print.exportErrorToast'))
    } finally {
      setIsExporting(false)
    }
  }

  return (
    <>
      <button
        type="button"
        className={`mlt-icon-btn ${open ? 'mlt-icon-btn-active' : ''}`}
        onClick={openModal}
        title={t('print.tooltip')}
        aria-label={t('print.tooltip')}
      >
        <Printer size={18} />
      </button>

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title={t('print.modalTitle')}
        maxWidth={480}
        footer={
          <>
            <button
              type="button"
              className="mlt-btn mlt-btn-secondary"
              onClick={() => setOpen(false)}
            >
              {t('mapTools.common.cancel')}
            </button>
            <button
              type="button"
              className="mlt-btn mlt-btn-outlined"
              disabled={isExporting}
              onClick={() => void handleDownloadPng()}
            >
              <Download size={14} /> {t('print.downloadPng')}
            </button>
            <button
              type="button"
              className="mlt-btn mlt-btn-primary"
              onClick={handlePrintPdf}
            >
              <Printer size={14} /> {t('print.printPdf')}
            </button>
          </>
        }
      >
        {previewUrl && (
          <div className="mlt-print-preview">
            <img src={previewUrl} alt={t('print.previewAlt')} />
            {includeCompass && (
              <span className="mlt-print-preview-badge mlt-print-compass-badge">
                {t('print.north')} ▲
              </span>
            )}
            {includeLegend && legendItems.length > 0 && (
              <div className="mlt-print-preview-legend">
                {legendItems.map((item) => (
                  <span key={item.label} className="mlt-print-preview-legend-item">
                    <span
                      className="mlt-print-preview-swatch"
                      style={{ background: item.color }}
                    />
                    {item.label}
                  </span>
                ))}
              </div>
            )}
          </div>
        )}

        <div className="mlt-form-group">
          <label className="mlt-form-label">{t('print.reportTitle')}</label>
          <input
            type="text"
            className="mlt-input"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
          />
        </div>

        <div className="mlt-form-group">
          <label className="mlt-form-label">{t('print.subtitle')}</label>
          <input
            type="text"
            className="mlt-input"
            placeholder={t('print.subtitlePlaceholder')}
            value={subtitle}
            onChange={(e) => setSubtitle(e.target.value)}
          />
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
          <div className="mlt-form-group">
            <label className="mlt-form-label">{t('print.paperSize')}</label>
            <select
              className="mlt-select"
              value={paperSize}
              onChange={(e) => setPaperSize(e.target.value as PaperSize)}
            >
              <option value="A4">A4</option>
              <option value="A3">A3</option>
              <option value="Letter">Letter</option>
            </select>
          </div>
          <div className="mlt-form-group">
            <label className="mlt-form-label">{t('print.orientation')}</label>
            <select
              className="mlt-select"
              value={orientation}
              onChange={(e) =>
                setOrientation(e.target.value as PageOrientation)
              }
            >
              <option value="landscape">{t('print.landscape')}</option>
              <option value="portrait">{t('print.portrait')}</option>
            </select>
          </div>
        </div>

        <div className="mlt-print-checks">
          <label className="mlt-print-check">
            <input
              type="checkbox"
              checked={includeLegend}
              onChange={(e) => setIncludeLegend(e.target.checked)}
            />
            <span>{t('print.includeLegend')}</span>
          </label>
          <label className="mlt-print-check">
            <input
              type="checkbox"
              checked={includeCompass}
              onChange={(e) => setIncludeCompass(e.target.checked)}
            />
            <span>{t('print.includeCompass')}</span>
          </label>
          <label className="mlt-print-check">
            <input
              type="checkbox"
              checked={includeScaleBar}
              onChange={(e) => setIncludeScaleBar(e.target.checked)}
            />
            <span>{t('print.includeScaleBar')}</span>
          </label>
          <label className="mlt-print-check">
            <input
              type="checkbox"
              checked={includeMetadata}
              onChange={(e) => setIncludeMetadata(e.target.checked)}
            />
            <span>{t('print.includeMetadata')}</span>
          </label>
        </div>
      </Modal>
    </>
  )
}
