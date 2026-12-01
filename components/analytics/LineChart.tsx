'use client'

import EnhancedLineChart from './EnhancedLineChart'

interface LineChartProps {
  data: any[]
  xKey: string
  yKeys: { key: string; color: string; name: string }[]
  height?: number
  xAxisLabel?: string
  yAxisLabel?: string
  showLegend?: boolean
  showGrid?: boolean
  showDots?: boolean
}

export default function LineChart(props: LineChartProps) {
  return <EnhancedLineChart {...props} showGradient={false} />
}
