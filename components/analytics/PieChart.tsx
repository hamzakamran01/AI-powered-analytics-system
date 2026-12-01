'use client'

import EnhancedPieChart from './EnhancedPieChart'

interface PieChartProps {
  data: any[]
  dataKey: string
  nameKey: string
  colors: string[]
  height?: number
  showLegend?: boolean
  innerRadius?: number
  outerRadius?: number
}

export default function PieChart(props: PieChartProps) {
  return <EnhancedPieChart {...props} />
}
