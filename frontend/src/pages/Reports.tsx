import { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { FileText, Download, Save, Calendar } from 'lucide-react'
import { api } from '../services/api'

interface ReportConfig {
  id: string
  name: string
  type: 'revenue' | 'margin' | 'custom'
  schedule: string
  format: 'csv' | 'pdf'
  lastRun: string
  createdAt: string
}

export default function Reports() {
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [reports, setReports] = useState<ReportConfig[]>([])
  const [showExportModal, setShowExportModal] = useState(false)
  const [exportFormat, setExportFormat] = useState<'csv' | 'pdf'>('csv')
  const [dateRange, setDateRange] = useState({ start: '2024-01-01', end: '2024-12-31' })

  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true)
        const { data: _data } = await api.get('/reports/margin')
        const { data: configs } = await api.get('/reports/configs')
        setReports(configs || generateMockReports())
        setError('')
      } catch {
        setReports(generateMockReports())
      } finally {
        setLoading(false)
      }
    }
    fetchData()
  }, [])

  function generateMockReports(): ReportConfig[] {
    return [
      { id: 'R001', name: 'Monthly Revenue Report', type: 'revenue', schedule: 'Monthly', format: 'csv', lastRun: '2024-12-01', createdAt: '2024-01-01' },
      { id: 'R002', name: 'Quarterly Margin Analysis', type: 'margin', schedule: 'Quarterly', format: 'pdf', lastRun: '2024-11-15', createdAt: '2024-01-15' },
      { id: 'R003', name: 'Deal Approval Summary', type: 'custom', schedule: 'Weekly', format: 'csv', lastRun: '2024-12-05', createdAt: '2024-03-01' },
    ]
  }

  const handleExport = async () => {
    try {
      const response = await api.get('/reports/export/csv', {
        params: { startDate: dateRange.start, endDate: dateRange.end, format: exportFormat },
        responseType: 'blob',
      })
      const url = window.URL.createObjectURL(new Blob([response.data]))
      const link = document.createElement('a')
      link.href = url
      link.setAttribute('download', `report-${Date.now()}.${exportFormat}`)
      document.body.appendChild(link)
      link.click()
      link.remove()
      setShowExportModal(false)
    } catch {
      setError('Failed to export report')
    }
  }

  if (loading) return <ReportsSkeleton />

  return (
    <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }} className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-neutral-900 tracking-tight">Reports</h1>
          <p className="text-sm text-neutral-500 mt-1">Export, schedule & manage reports</p>
        </div>
        <div className="flex items-center gap-2">
          <button onClick={() => setShowExportModal(true)} className="inline-flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium rounded-md transition-colors duration-150">
            <Download className="w-4 h-4" />
            Export Report
          </button>
          <button className="inline-flex items-center gap-2 px-4 py-2 border border-neutral-300 hover:bg-neutral-50 text-neutral-700 text-sm font-medium rounded-md transition-colors duration-150">
            <Save className="w-4 h-4" />
            Save Config
          </button>
        </div>
      </div>

      {error && <div className="p-3 rounded-md bg-amber-50 border border-amber-200 text-sm text-amber-700">{error}</div>}

      <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3, delay: 0.1, ease: [0.16, 1, 0.3, 1] }} className="bg-white rounded-lg border border-neutral-200 p-5">
        <h3 className="font-medium text-neutral-900 mb-4">Quick Stats</h3>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {[
            { label: 'Total Reports', value: '24', icon: FileText },
            { label: 'Exports This Month', value: '12', icon: Download },
            { label: 'Scheduled', value: '5', icon: Calendar },
          ].map((stat, _i) => (
            <div key={stat.label} className="flex items-center gap-3 p-3 bg-neutral-50 rounded-lg">
              <div className="p-2 bg-white rounded-lg border border-neutral-200">
                <stat.icon className="w-4 h-4 text-neutral-600" />
              </div>
              <div>
                <div className="text-lg font-semibold text-neutral-900">{stat.value}</div>
                <div className="text-xs text-neutral-500">{stat.label}</div>
              </div>
            </div>
          ))}
        </div>
      </motion.div>

      <div className="bg-white rounded-lg border border-neutral-200 overflow-hidden">
        <div className="px-4 py-3 border-b border-neutral-200 bg-neutral-50">
          <h3 className="font-medium text-neutral-900">Saved Report Configs</h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-neutral-200">
                <th className="text-left px-4 py-3 font-medium text-neutral-600">Name</th>
                <th className="text-left px-4 py-3 font-medium text-neutral-600">Type</th>
                <th className="text-left px-4 py-3 font-medium text-neutral-600">Schedule</th>
                <th className="text-left px-4 py-3 font-medium text-neutral-600">Format</th>
                <th className="text-left px-4 py-3 font-medium text-neutral-600">Last Run</th>
                <th className="text-right px-4 py-3 font-medium text-neutral-600">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-200">
              {reports.map((report) => (
                <tr key={report.id} className="hover:bg-neutral-50 transition-colors duration-150">
                  <td className="px-4 py-3 font-medium text-neutral-900">{report.name}</td>
                  <td className="px-4 py-3 text-neutral-600 capitalize">{report.type}</td>
                  <td className="px-4 py-3 text-neutral-600">{report.schedule}</td>
                  <td className="px-4 py-3 text-neutral-600">
                    <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-neutral-100 text-neutral-700 uppercase">
                      {report.format}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-neutral-600">{report.lastRun}</td>
                  <td className="px-4 py-3 text-right">
                    <button className="text-neutral-500 hover:text-neutral-700 transition-colors duration-150 inline-flex items-center gap-1">
                      <Download className="w-4 h-4" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <AnimatePresence>
        {showExportModal && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 bg-black/20 z-50 flex items-center justify-center p-4">
            <motion.div initial={{ scale: 0.95, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.95, opacity: 0 }} className="bg-white rounded-lg border border-neutral-200 p-6 w-full max-w-md shadow-xl">
              <h3 className="text-lg font-semibold text-neutral-900 mb-4">Export Report</h3>
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-neutral-700 mb-1">Format</label>
                  <div className="flex gap-3">
                    {(['csv', 'pdf'] as const).map((fmt) => (
                      <button key={fmt} onClick={() => setExportFormat(fmt)} className={`flex-1 py-2 text-sm font-medium rounded-md border transition-colors duration-150 ${exportFormat === fmt ? 'border-blue-600 bg-blue-50 text-blue-700' : 'border-neutral-300 text-neutral-600 hover:bg-neutral-50'}`}>
                        {fmt.toUpperCase()}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-sm font-medium text-neutral-700 mb-1">Start Date</label>
                    <input type="date" value={dateRange.start} onChange={e => setDateRange({ ...dateRange, start: e.target.value })} className="w-full px-3 py-2 text-sm border border-neutral-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all duration-150" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-neutral-700 mb-1">End Date</label>
                    <input type="date" value={dateRange.end} onChange={e => setDateRange({ ...dateRange, end: e.target.value })} className="w-full px-3 py-2 text-sm border border-neutral-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all duration-150" />
                  </div>
                </div>
              </div>
              <div className="flex items-center justify-end gap-3 mt-6">
                <button onClick={() => setShowExportModal(false)} className="px-4 py-2 text-sm font-medium text-neutral-700 hover:bg-neutral-100 rounded-md transition-colors duration-150">Cancel</button>
                <button onClick={handleExport} className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium rounded-md transition-colors duration-150">Export</button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  )
}

function ReportsSkeleton() {
  return (
    <div className="space-y-6">
      <div className="skeleton skeleton-title w-48" />
      <div className="skeleton w-32 h-10 rounded-md" />
      <div className="bg-white rounded-lg border border-neutral-200 p-5 space-y-3">
        <div className="skeleton w-full h-32" />
      </div>
      <div className="bg-white rounded-lg border border-neutral-200 p-5 space-y-3">
        <div className="skeleton w-48 h-5" />
        <div className="skeleton w-full h-64" />
      </div>
    </div>
  )
}
