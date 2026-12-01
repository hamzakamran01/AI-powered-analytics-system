'use client'

import { CalendarDays } from 'lucide-react'
import { DateRangePreset } from '@/types/analytics'
import { cn } from '@/lib/utils'

interface DateRangePickerProps {
  value: { preset?: DateRangePreset; startDate?: string; endDate?: string }
  onChange: (value: { preset?: DateRangePreset; startDate?: string; endDate?: string }) => void
}

const PRESETS = [
  { label: 'Today', value: DateRangePreset.TODAY },
  { label: '7D', value: DateRangePreset.LAST_7_DAYS, title: 'Last 7 days' },
  { label: '30D', value: DateRangePreset.LAST_30_DAYS, title: 'Last 30 days' },
  { label: '90D', value: DateRangePreset.LAST_90_DAYS, title: 'Last 90 days' },
  { label: 'Week', value: DateRangePreset.THIS_WEEK, title: 'This week' },
  { label: 'Month', value: DateRangePreset.THIS_MONTH, title: 'This month' },
  { label: 'Custom', value: DateRangePreset.CUSTOM },
]

const dateCls =
  'h-9 rounded-lg border border-ink-200 bg-white px-2.5 text-sm text-ink-800 shadow-xs outline-none hover:border-ink-300 focus:border-brand-500 focus:ring-4 focus:ring-brand-500/15'

/** Compact one-row range control: segmented presets + inline custom dates. */
export default function DateRangePicker({ value, onChange }: DateRangePickerProps) {
  const custom = value.preset === DateRangePreset.CUSTOM
  return (
    <div className="flex flex-wrap items-center gap-2">
      <CalendarDays className="hidden h-4 w-4 text-ink-400 sm:block" aria-hidden />
      <div className="scrollbar-none inline-flex max-w-full overflow-x-auto rounded-lg bg-ink-100 p-0.5" role="tablist" aria-label="Date range">
        {PRESETS.map((p) => (
          <button
            key={p.value}
            role="tab"
            title={p.title}
            aria-selected={value.preset === p.value}
            onClick={() =>
              p.value === DateRangePreset.CUSTOM
                ? onChange({ preset: p.value, startDate: value.startDate ?? '', endDate: value.endDate ?? '' })
                : onChange({ preset: p.value })
            }
            className={cn(
              'whitespace-nowrap rounded-md px-2.5 py-1.5 text-xs font-semibold transition-colors',
              value.preset === p.value ? 'bg-white text-ink-950 shadow-xs' : 'text-ink-500 hover:text-ink-900'
            )}
          >
            {p.label}
          </button>
        ))}
      </div>
      {custom && (
        <div className="flex items-center gap-1.5">
          <input
            type="date"
            aria-label="Start date"
            value={value.startDate || ''}
            max={value.endDate || undefined}
            onChange={(e) => onChange({ ...value, preset: DateRangePreset.CUSTOM, startDate: e.target.value })}
            className={dateCls}
          />
          <span className="text-xs text-ink-400">to</span>
          <input
            type="date"
            aria-label="End date"
            value={value.endDate || ''}
            min={value.startDate || undefined}
            onChange={(e) => onChange({ ...value, preset: DateRangePreset.CUSTOM, endDate: e.target.value })}
            className={dateCls}
          />
        </div>
      )}
    </div>
  )
}
