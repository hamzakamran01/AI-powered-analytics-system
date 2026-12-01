'use client'

import EnhancedLineChart from './EnhancedLineChart'

interface AreaChartProps {
  data: any[]
  xKey: string
  yKeys: { key: string; color: string; name: string }[]
  height?: number
  xAxisLabel?: string
  yAxisLabel?: string
  showLegend?: boolean
  showGrid?: boolean
}

export default function AreaChart(props: AreaChartProps) {
  return <EnhancedLineChart {...props} showGradient />
}
