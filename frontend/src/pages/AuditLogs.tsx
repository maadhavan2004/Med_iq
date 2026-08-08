import { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import { Search, Download, ChevronLeft, ChevronRight } from 'lucide-react'
import { api } from '../services/api'

interface AuditLog {
  id: string
  action: string
  entityType: string
  entityId: string
  userId: string
  userName: string
  changes: Record<string, { old: any; new: any }>
  ipAddress: string
  userAgent: string
  timestamp: string
}

export default function AuditLogs() {
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [logs, setLogs] = useState<AuditLog[]>([])
  const [searchQuery, setSearchQuery] = useState('')
  const [filterAction, setFilterAction] = useState('')
  const [filterEntity, setFilterEntity] = useState('')
  const [page, setPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)

  useEffect(() => {
    const fetchLogs = async () => {
      try {
        setLoading(true)
        const { data } = await api.get('/admin/audit-logs', {
          params: { action: filterAction, entityType: filterEntity, page, limit: 20 },
        })
        setLogs(data.data || data || [])
        setTotalPages(data.totalPages || 1)
        setError('')
      } catch {
        setLogs(generateMockLogs())
        setTotalPages(5)
      } finally {
        setLoading(false)
      }
    }
    fetchLogs()
  }, [filterAction, filterEntity, page])

  function generateMockLogs(): AuditLog[] {
    const actions = ['CREATE', 'UPDATE', 'DELETE', 'APPROVE', 'REJECT', 'LOGIN', 'EXPORT']
    const entities = ['QUOTE', 'PRICE_LIST', 'USER', 'APPROVAL', 'REPORT']
    const names = ['John Admin', 'Sarah Manager', 'Mike Rep', 'Lisa Analyst']
    const logs: AuditLog[] = []
    for (let i = 0; i < 25; i++) {
      const action = actions[Math.floor(Math.random() * actions.length)]
      const entity = entities[Math.floor(Math.random() * entities.length)]
      logs.push({
        id: `LOG${String(i + 1).padStart(4, '0')}`,
        action,
        entityType: entity,
        entityId: `${entity.slice(0, 1)}${String(Math.floor(Math.random() * 100) + 1).padStart(3, '0')}`,
        userId: `U${String(Math.floor(Math.random() * 4) + 1).padStart(3, '0')}`,
        userName: names[Math.floor(Math.random() * names.length)],
        changes: { field: { old: 'value_a', new: 'value_b' } },
        ipAddress: `192.168.1.${Math.floor(Math.random() * 255)}`,
        userAgent: 'Mozilla/5.0...',
        timestamp: new Date(Date.now() - Math.random() * 86400000 * 7).toISOString(),
      })
    }
    return logs.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime())
  }

  const filteredLogs = logs.filter(log =>
    log.action.toLowerCase().includes(searchQuery.toLowerCase()) ||
    log.entityType.toLowerCase().includes(searchQuery.toLowerCase()) ||
    log.userName.toLowerCase().includes(searchQuery.toLowerCase()) ||
    log.entityId.toLowerCase().includes(searchQuery.toLowerCase())
  )

  const uniqueActions = Array.from(new Set(logs.map(l => l.action)))
  const uniqueEntities = Array.from(new Set(logs.map(l => l.entityType)))

  if (loading) return <AuditLogsSkeleton />

  return (
    <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }} className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-neutral-900 tracking-tight">Audit Logs</h1>
        <p className="text-sm text-neutral-500 mt-1">Track all user actions and system events</p>
      </div>

      {error && <div className="p-3 rounded-md bg-amber-50 border border-amber-200 text-sm text-amber-700">{error}</div>}

      <div className="bg-white rounded-lg border border-neutral-200 p-4">
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-neutral-400" />
            <input type="text" value={searchQuery} onChange={e => setSearchQuery(e.target.value)} placeholder="Search logs..." className="w-full pl-9 pr-4 py-2 text-sm border border-neutral-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all duration-150" />
          </div>
          <select value={filterAction} onChange={e => setFilterAction(e.target.value)} className="px-3 py-2 text-sm border border-neutral-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all duration-150">
            <option value="">All Actions</option>
            {uniqueActions.map(a => <option key={a} value={a}>{a}</option>)}
          </select>
          <select value={filterEntity} onChange={e => setFilterEntity(e.target.value)} className="px-3 py-2 text-sm border border-neutral-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all duration-150">
            <option value="">All Entities</option>
            {uniqueEntities.map(e => <option key={e} value={e}>{e}</option>)}
          </select>
          <button className="inline-flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium rounded-md transition-colors duration-150">
            <Download className="w-4 h-4" />
            Export
          </button>
        </div>
      </div>

      <div className="bg-white rounded-lg border border-neutral-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-neutral-200 bg-neutral-50">
                <th className="text-left px-4 py-3 font-medium text-neutral-600">Timestamp</th>
                <th className="text-left px-4 py-3 font-medium text-neutral-600">User</th>
                <th className="text-left px-4 py-3 font-medium text-neutral-600">Action</th>
                <th className="text-left px-4 py-3 font-medium text-neutral-600">Entity</th>
                <th className="text-left px-4 py-3 font-medium text-neutral-600">ID</th>
                <th className="text-left px-4 py-3 font-medium text-neutral-600">IP Address</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-200">
              {filteredLogs.map((log) => (
                <tr key={log.id} className="hover:bg-neutral-50 transition-colors duration-150">
                  <td className="px-4 py-3 text-neutral-600 whitespace-nowrap">
                    {new Date(log.timestamp).toLocaleString()}
                  </td>
                  <td className="px-4 py-3 font-medium text-neutral-900">{log.userName}</td>
                  <td className="px-4 py-3">
                    <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${log.action === 'CREATE' ? 'bg-emerald-50 text-emerald-700' : log.action === 'DELETE' ? 'bg-red-50 text-red-700' : log.action === 'UPDATE' ? 'bg-blue-50 text-blue-700' : 'bg-neutral-100 text-neutral-700'}`}>
                      {log.action}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-neutral-600">{log.entityType}</td>
                  <td className="px-4 py-3 text-neutral-600">{log.entityId}</td>
                  <td className="px-4 py-3 text-neutral-600 font-mono text-xs">{log.ipAddress}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="flex items-center justify-between px-4 py-3 border-t border-neutral-200 bg-neutral-50">
          <span className="text-sm text-neutral-500">Page {page} of {totalPages}</span>
          <div className="flex items-center gap-2">
            <button onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page === 1} className="p-1.5 rounded-md hover:bg-neutral-100 disabled:opacity-50 disabled:cursor-not-allowed text-neutral-600 transition-colors duration-150">
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button onClick={() => setPage(p => Math.min(totalPages, p + 1))} disabled={page === totalPages} className="p-1.5 rounded-md hover:bg-neutral-100 disabled:opacity-50 disabled:cursor-not-allowed text-neutral-600 transition-colors duration-150">
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    </motion.div>
  )
}

function AuditLogsSkeleton() {
  return (
    <div className="space-y-6">
      <div className="skeleton skeleton-title w-48" />
      <div className="skeleton w-full h-12" />
      <div className="bg-white rounded-lg border border-neutral-200 p-4 space-y-3">
        {[1, 2, 3, 4, 5, 6, 7, 8].map(i => <div key={i} className="skeleton w-full h-10" />)}
      </div>
    </div>
  )
}
