import { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import {
  DollarSign,
  TrendingUp,
  Target,
  Activity,
  ArrowUpRight,
  ArrowDownRight,
  Calendar,
  Download,
} from 'lucide-react'
import { api } from '../services/api'
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  AreaChart,
  Area,
} from 'recharts'

interface KPI {
  label: string
  value: number
  change: number
  format: 'currency' | 'percent' | 'number'
  icon: typeof DollarSign
  color: string
}

interface ChartData {
  month: string
  revenue: number
  margin: number
}

function formatValue(value: number, format: KPI['format']) {
  if (format === 'currency') return `$${(value / 1000).toFixed(0)}k`
  if (format === 'percent') return `${value.toFixed(1)}%`
  return value.toLocaleString()
}

function useCountUp(end: number, duration: number = 1000) {
  const [count, setCount] = useState(0)
  useEffect(() => {
    let start = 0
    const increment = end / (duration / 16)
    const timer = setInterval(() => {
      start += increment
      if (start >= end) {
        setCount(end)
        clearInterval(timer)
      } else {
        setCount(Math.floor(start))
      }
    }, 16)
    return () => clearInterval(timer)
  }, [end, duration])
  return count
}

export default function Dashboard() {
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [dateRange, setDateRange] = useState({ start: '2024-01-01', end: '2024-12-31' })
  const [chartData, setChartData] = useState<ChartData[]>([])
  const [kpis, setKpis] = useState<KPI[]>([])

  const displayedRevenue = useCountUp(kpis[0]?.value || 0)
  const displayedMargin = useCountUp(kpis[1]?.value || 0)
  const displayedQuotes = useCountUp(kpis[2]?.value || 0)
  const displayedApprovals = useCountUp(kpis[3]?.value || 0)

  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true)
        const [revenueRes] = await Promise.all([
          api.get('/reports/revenue', { params: dateRange }),
        ])
        const data = revenueRes.data
        setChartData(data.monthly || generateMockChartData())
        setKpis([
          {
            label: 'Total Revenue',
            value: data.totalRevenue || 2450000,
            change: 12.5,
            format: 'currency',
            icon: DollarSign,
            color: 'text-blue-600',
          },
          {
            label: 'Avg Margin',
            value: data.avgMargin || 34.2,
            change: 2.1,
            format: 'percent',
            icon: TrendingUp,
            color: 'text-emerald-600',
          },
          {
            label: 'Active Quotes',
            value: data.activeQuotes || 156,
            change: -3.2,
            format: 'number',
            icon: Target,
            color: 'text-amber-600',
          },
          {
            label: 'Approval Rate',
            value: data.approvalRate || 89.4,
            change: 5.7,
            format: 'percent',
            icon: Activity,
            color: 'text-purple-600',
          },
        ])
        setError('')
      } catch (err) {
        setError('Failed to load dashboard data')
        setChartData(generateMockChartData())
        setKpis([
          { label: 'Total Revenue', value: 2450000, change: 12.5, format: 'currency', icon: DollarSign, color: 'text-blue-600' },
          { label: 'Avg Margin', value: 34.2, change: 2.1, format: 'percent', icon: TrendingUp, color: 'text-emerald-600' },
          { label: 'Active Quotes', value: 156, change: -3.2, format: 'number', icon: Target, color: 'text-amber-600' },
          { label: 'Approval Rate', value: 89.4, change: 5.7, format: 'percent', icon: Activity, color: 'text-purple-600' },
        ])
      } finally {
        setLoading(false)
      }
    }
    fetchData()
  }, [dateRange])

  function generateMockChartData(): ChartData[] {
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
    return months.map((month) => ({
      month,
      revenue: Math.floor(Math.random() * 200000) + 150000,
      margin: Math.floor(Math.random() * 20) + 25,
    }))
  }

  if (loading) {
    return <DashboardSkeleton />
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
      className="space-y-6"
    >
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-neutral-900 tracking-tight">Dashboard</h1>
          <p className="text-sm text-neutral-500 mt-1">Revenue & Profitability Overview</p>
        </div>
        <div className="flex items-center gap-2">
          <input
            type="date"
            value={dateRange.start}
            onChange={(e) => setDateRange({ ...dateRange, start: e.target.value })}
            className="px-3 py-1.5 text-sm border border-neutral-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all duration-150"
          />
          <span className="text-neutral-400 text-sm">to</span>
          <input
            type="date"
            value={dateRange.end}
            onChange={(e) => setDateRange({ ...dateRange, end: e.target.value })}
            className="px-3 py-1.5 text-sm border border-neutral-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all duration-150"
          />
          <button className="p-1.5 rounded-md hover:bg-neutral-100 text-neutral-500 transition-colors duration-150">
            <Download className="w-4 h-4" />
          </button>
        </div>
      </div>

      {error && (
        <div className="p-3 rounded-md bg-amber-50 border border-amber-200 text-sm text-amber-700">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {kpis.map((kpi, index) => {
          const Icon = kpi.icon
          const displayValue = index === 0 ? displayedRevenue : index === 1 ? displayedMargin : index === 2 ? displayedQuotes : displayedApprovals
          return (
            <motion.div
              key={kpi.label}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.3, delay: index * 0.05, ease: [0.16, 1, 0.3, 1] }}
              className="bg-white rounded-lg border border-neutral-200 p-5 hover:shadow-md transition-shadow duration-200"
            >
              <div className="flex items-start justify-between">
                <div className="p-2 rounded-lg bg-neutral-50">
                  <Icon className={`w-5 h-5 ${kpi.color}`} />
                </div>
                <div className={`flex items-center gap-1 text-xs font-medium ${kpi.change >= 0 ? 'text-emerald-600' : 'text-red-600'}`}>
                  {kpi.change >= 0 ? <ArrowUpRight className="w-3 h-3" /> : <ArrowDownRight className="w-3 h-3" />}
                  {Math.abs(kpi.change)}%
                </div>
              </div>
              <div className="mt-3">
                <div className="text-2xl font-semibold text-neutral-900 tracking-tight">
                  {formatValue(displayValue, kpi.format)}
                </div>
                <div className="text-sm text-neutral-500 mt-0.5">{kpi.label}</div>
              </div>
            </motion.div>
          )
        })}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3, delay: 0.2, ease: [0.16, 1, 0.3, 1] }}
          className="bg-white rounded-lg border border-neutral-200 p-5"
        >
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-medium text-neutral-900">Revenue Trend</h3>
            <Calendar className="w-4 h-4 text-neutral-400" />
          </div>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartData}>
                <defs>
                  <linearGradient id="colorRevenue" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#2563eb" stopOpacity={0.1} />
                    <stop offset="95%" stopColor="#2563eb" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#e5e5e5" />
                <XAxis dataKey="month" stroke="#a3a3a3" fontSize={12} tickLine={false} axisLine={false} />
                <YAxis stroke="#a3a3a3" fontSize={12} tickLine={false} axisLine={false} tickFormatter={(v) => `$${v / 1000}k`} />
                <Tooltip
                  contentStyle={{ borderRadius: '0.5rem', border: '1px solid #e5e5e5', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
                  formatter={(value: any) => [`$${value.toLocaleString()}`, 'Revenue']}
                />
                <Area type="monotone" dataKey="revenue" stroke="#2563eb" fillOpacity={1} fill="url(#colorRevenue)" strokeWidth={2} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3, delay: 0.25, ease: [0.16, 1, 0.3, 1] }}
          className="bg-white rounded-lg border border-neutral-200 p-5"
        >
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-medium text-neutral-900">Margin Trend</h3>
            <TrendingUp className="w-4 h-4 text-neutral-400" />
          </div>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e5e5e5" />
                <XAxis dataKey="month" stroke="#a3a3a3" fontSize={12} tickLine={false} axisLine={false} />
                <YAxis stroke="#a3a3a3" fontSize={12} tickLine={false} axisLine={false} tickFormatter={(v) => `${v}%`} domain={[0, 50]} />
                <Tooltip
                  contentStyle={{ borderRadius: '0.5rem', border: '1px solid #e5e5e5', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
                  formatter={(value: any) => [`${value.toFixed(1)}%`, 'Margin']}
                />
                <Line type="monotone" dataKey="margin" stroke="#16a34a" strokeWidth={2} dot={false} activeDot={{ r: 4, fill: '#16a34a' }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </motion.div>
      </div>
    </motion.div>
  )
}

function DashboardSkeleton() {
  return (
    <div className="space-y-6">
      <div className="skeleton skeleton-title w-48" />
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {[1, 2, 3, 4].map((i) => (
          <div key={i} className="bg-white rounded-lg border border-neutral-200 p-5 space-y-3">
            <div className="skeleton w-10 h-10 rounded-lg" />
            <div className="skeleton w-24 h-6" />
            <div className="skeleton w-32 h-4" />
          </div>
        ))}
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-lg border border-neutral-200 p-5 space-y-3">
          <div className="skeleton w-32 h-5" />
          <div className="skeleton w-full h-64" />
        </div>
        <div className="bg-white rounded-lg border border-neutral-200 p-5 space-y-3">
          <div className="skeleton w-32 h-5" />
          <div className="skeleton w-full h-64" />
        </div>
      </div>
    </div>
  )
}
