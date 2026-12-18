import { useEffect, useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Printer, Download } from 'lucide-react'
import { useAppSelector } from '@/app/store/hooks'
import {
  selectCategoryEnabled,
  useEntityLookup,
} from '@/features/entities'
import {
  selectCoordinateFormat,
  selectMapProjection,
  selectMapTheme,
} from '@/features/settings'
import { isRtlLanguage } from '@/i18n'
import {
  Button,
  Checkbox,
  Input,
  Label,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/shared/components/ui'
import { toast } from '@/shared/components/ui/Toast'
import { useMapInstance } from '../../core/MapInstanceContext'
import type { ToolItemConfig } from '../types/mapTools.types'
import { Modal } from '../ui/Modal'
import { ToolIconButton } from '../ui/ToolIconButton'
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
        projection === 'globe' ? t('sidebar.items.globe') : '2D Mercator',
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

  const checkOptions = [
    {
      id: 'legend',
      label: t('print.includeLegend'),
      checked: includeLegend,
      onChange: setIncludeLegend,
    },
    {
      id: 'compass',
      label: t('print.includeCompass'),
      checked: includeCompass,
      onChange: setIncludeCompass,
    },
    {
      id: 'scaleBar',
      label: t('print.includeScaleBar'),
      checked: includeScaleBar,
      onChange: setIncludeScaleBar,
    },
    {
      id: 'metadata',
      label: t('print.includeMetadata'),
      checked: includeMetadata,
      onChange: setIncludeMetadata,
    },
  ]

  return (
    <>
      <ToolIconButton
        active={open}
        onClick={openModal}
        tooltip={t('print.tooltip')}
      >
        <Printer size={18} />
      </ToolIconButton>

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title={t('print.modalTitle')}
        maxWidth={480}
        footer={
          <>
            <Button
              type="button"
              variant="secondary"
              onClick={() => setOpen(false)}
            >
              {t('mapTools.common.cancel')}
            </Button>
            <Button
              type="button"
              variant="outline"
              disabled={isExporting}
              onClick={() => void handleDownloadPng()}
            >
              <Download size={14} /> {t('print.downloadPng')}
            </Button>
            <Button type="button" onClick={handlePrintPdf}>
              <Printer size={14} /> {t('print.printPdf')}
            </Button>
          </>
        }
      >
        {previewUrl && (
          <div className="relative h-[170px] w-full overflow-hidden rounded-[10px] border border-border bg-black/20">
            <img
              src={previewUrl}
              alt={t('print.previewAlt')}
              className="block size-full object-cover"
            />
            {includeCompass && (
              <span className="absolute top-2 end-2 rounded-full border border-white/20 bg-slate-900/85 px-2 py-0.5 text-[0.68rem] font-extrabold text-red-400">
                {t('print.north')} ▲
              </span>
            )}
            {includeLegend && legendItems.length > 0 && (
              <div className="absolute start-2 bottom-2 flex flex-wrap gap-1.5 rounded-md bg-slate-900/82 px-2 py-1 text-[0.66rem] text-slate-50">
                {legendItems.map((item) => (
                  <span
                    key={item.label}
                    className="inline-flex items-center gap-1"
                  >
                    <span
                      className="inline-block size-2 rounded-[2px]"
                      style={{ background: item.color }}
                    />
                    {item.label}
                  </span>
                ))}
              </div>
            )}
          </div>
        )}

        <div className="flex flex-col gap-1.5">
          <Label>{t('print.reportTitle')}</Label>
          <Input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
          />
        </div>

        <div className="flex flex-col gap-1.5">
          <Label>{t('print.subtitle')}</Label>
          <Input
            type="text"
            placeholder={t('print.subtitlePlaceholder')}
            value={subtitle}
            onChange={(e) => setSubtitle(e.target.value)}
          />
        </div>

        <div className="grid grid-cols-2 gap-2.5">
          <div className="flex flex-col gap-1.5">
            <Label>{t('print.paperSize')}</Label>
            <Select
              value={paperSize}
              onValueChange={(v) => setPaperSize(v as PaperSize)}
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="A4">A4</SelectItem>
                <SelectItem value="A3">A3</SelectItem>
                <SelectItem value="Letter">Letter</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="flex flex-col gap-1.5">
            <Label>{t('print.orientation')}</Label>
            <Select
              value={orientation}
              onValueChange={(v) => setOrientation(v as PageOrientation)}
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="landscape">{t('print.landscape')}</SelectItem>
                <SelectItem value="portrait">{t('print.portrait')}</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2 pt-1">
          {checkOptions.map((opt) => (
            <Label
              key={opt.id}
              className="inline-flex cursor-pointer items-center gap-2 text-[0.78rem] font-normal text-foreground"
            >
              <Checkbox
                checked={opt.checked}
                onCheckedChange={(checked) => opt.onChange(checked === true)}
              />
              <span>{opt.label}</span>
            </Label>
          ))}
        </div>
      </Modal>
    </>
  )
}
