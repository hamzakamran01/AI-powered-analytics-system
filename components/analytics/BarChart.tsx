'use client'

import EnhancedBarChart from './EnhancedBarChart'

interface BarChartProps {
  data: any[]
  xKey: string
  yKeys: { key: string; color: string; name: string }[]
  height?: number
  xAxisLabel?: string
  yAxisLabel?: string
  showLegend?: boolean
  showGrid?: boolean
  layout?: 'horizontal' | 'vertical'
  customColors?: string[]
}

export default function BarChart(props: BarChartProps) {
  return <EnhancedBarChart {...props} />
}
