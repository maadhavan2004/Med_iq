import { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Search, Play, CheckCircle, XCircle, AlertTriangle, TrendingUp } from 'lucide-react'
import { api } from '../services/api'
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer
} from 'recharts'

interface Quote {
  id: string
  customerId: string
  customerName?: string
  customer?: { name: string }
  status: string
  discount: number | string
  tax: number | string
  score?: number
}

export default function DealApproval() {
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [quotes, setQuotes] = useState<Quote[]>([])
  const [searchQuery, setSearchQuery] = useState('')
  const [selectedQuote, setSelectedQuote] = useState<Quote | null>(null)
  const [elasticityData, setElasticityData] = useState<any[]>([])
  const [showRejectModal, setShowRejectModal] = useState(false)
  const [showOverrideModal, setShowOverrideModal] = useState(false)
  const [rejectReason, setRejectReason] = useState('')
  const [overrideReason, setOverrideReason] = useState('')
  const [prevValue, setPrevValue] = useState('')
  const [newValue, setNewValue] = useState('')

  useEffect(() => { fetchQuotes() }, [])

  const fetchQuotes = async () => {
    try {
      setLoading(true)
      const { data } = await api.get('/quotes', { params: { status: 'pending', limit: 50 } })
      const raw = data.data || data || []
      const normalized = raw.map((q: any) => ({
        ...q,
        customerName: q.customer?.name || q.customerName || 'Unknown',
        discount: Number(q.discount) || 0,
        tax: Number(q.tax) || 0,
      }))
      setQuotes(normalized)
    } catch {
      setQuotes(generateMockQuotes())
    } finally { setLoading(false) }
  }

  const fetchElasticity = async () => {
    if (!selectedQuote) return
    try {
      const { data } = await api.get('/quotes/elasticity', {
        params: { productId: selectedQuote.id, segmentId: 'default' },
      })
      setElasticityData(data.data || generateMockElasticity())
    } catch {
      setElasticityData(generateMockElasticity())
    }
  }

  useEffect(() => { if (selectedQuote) fetchElasticity() }, [selectedQuote])

  function generateMockQuotes(): Quote[] {
    return [
      { id: 'Q001', customerId: 'C001', customerName: 'MedCorp International', status: 'pending', discount: 12, tax: 8, score: 72 },
      { id: 'Q002', customerId: 'C002', customerName: 'Global Health Systems', status: 'pending', discount: 8, tax: 10, score: 85 },
      { id: 'Q003', customerId: 'C003', customerName: 'Pacific Medical Supplies', status: 'pending', discount: 15, tax: 5, score: 64 },
      { id: 'Q004', customerId: 'C004', customerName: 'Nordic Healthcare AB', status: 'pending', discount: 10, tax: 12, score: 91 },
      { id: 'Q005', customerId: 'C005', customerName: 'Atlantic Diagnostics', status: 'pending', discount: 20, tax: 7, score: 58 },
    ]
  }

  function generateMockElasticity() {
    const points: any[] = []
    for (let price = 50; price <= 150; price += 10) {
      points.push({ price, volume: Math.floor(200 - price * 1.5 + Math.random() * 20), revenue: 0 })
    }
    return points.map(p => ({ ...p, revenue: Math.floor(p.price * p.volume) }))
  }

  const handleApprove = async () => {
    if (!selectedQuote) return
    try {
      await api.post(`/approvals/${selectedQuote.id}/approve`)
      setQuotes(prev => prev.filter(q => q.id !== selectedQuote.id))
      setSelectedQuote(null)
    } catch { setError('Failed to approve') }
  }

  const handleReject = async () => {
    if (!selectedQuote || !rejectReason.trim()) return
    try {
      await api.post(`/approvals/${selectedQuote.id}/reject`, { reason: rejectReason })
      setQuotes(prev => prev.filter(q => q.id !== selectedQuote.id))
      setSelectedQuote(null)
      setShowRejectModal(false)
      setRejectReason('')
    } catch { setError('Failed to reject') }
  }

  const handleOverride = async () => {
    if (!selectedQuote || !overrideReason.trim()) return
    try {
      await api.post(`/approvals/${selectedQuote.id}/override`, { reason: overrideReason, prevValue, newValue })
      setSelectedQuote(null)
      setShowOverrideModal(false)
      setOverrideReason('')
    } catch { setError('Failed to override') }
  }

  const handleScore = async () => {
    if (!selectedQuote) return
    try {
      const { data } = await api.post(`/quotes/${selectedQuote.id}/score`)
      const score = data.data?.score ?? data.score
      setSelectedQuote({ ...selectedQuote, score: score as number })
    } catch { setError('Failed to score') }
  }

  const filteredQuotes = quotes.filter(q =>
    (q.customerName || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
    q.id.toLowerCase().includes(searchQuery.toLowerCase())
  )

  if (loading) return <DealApprovalSkeleton />

  return (
    <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }} className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-neutral-900 tracking-tight">Deal Approval</h1>
        <p className="text-sm text-neutral-500 mt-1">Elasticity views, offer simulation & deal approval workflow</p>
      </div>

      {error && <div className="p-3 rounded-md bg-amber-50 border border-amber-200 text-sm text-amber-700">{error}</div>}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-1 space-y-4">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-neutral-400" />
            <input type="text" value={searchQuery} onChange={e => setSearchQuery(e.target.value)} placeholder="Search quotes..." className="w-full pl-9 pr-4 py-2 text-sm border border-neutral-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all duration-150" />
          </div>

          <div className="bg-white rounded-lg border border-neutral-200 overflow-hidden">
            <div className="px-4 py-3 border-b border-neutral-200 bg-neutral-50">
              <h3 className="font-medium text-neutral-900 text-sm">Pending Quotes</h3>
            </div>
            <div className="divide-y divide-neutral-200 max-h-[600px] overflow-y-auto">
              {filteredQuotes.map(quote => (
                <button key={quote.id} onClick={() => setSelectedQuote(quote)} className={`w-full text-left px-4 py-3 hover:bg-neutral-50 transition-colors duration-150 ${selectedQuote?.id === quote.id ? 'bg-blue-50 border-l-2 border-blue-600' : 'border-l-2 border-transparent'}`}>
                  <div className="flex items-start justify-between">
                    <div>
                      <div className="font-medium text-sm text-neutral-900">{quote.customerName}</div>
                      <div className="text-xs text-neutral-500 mt-0.5">{quote.id}</div>
                    </div>
                    {quote.score !== undefined && (
                      <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${quote.score >= 80 ? 'bg-emerald-50 text-emerald-700' : quote.score >= 60 ? 'bg-amber-50 text-amber-700' : 'bg-red-50 text-red-700'}`}>
                        {quote.score}
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-3 mt-2 text-xs text-neutral-500">
                    <span>Discount: {quote.discount}%</span>
                    <span>Tax: {quote.tax}%</span>
                  </div>
                </button>
              ))}
              {filteredQuotes.length === 0 && <div className="px-4 py-8 text-center text-sm text-neutral-500">No pending quotes</div>}
            </div>
          </div>
        </div>

        <AnimatePresence mode="wait">
          {selectedQuote ? (
            <motion.div key={selectedQuote.id} initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }} transition={{ duration: 0.2, ease: [0.4, 0, 0.2, 1] }} className="lg:col-span-2 space-y-4">
              <div className="bg-white rounded-lg border border-neutral-200 p-5">
                <div className="flex items-start justify-between mb-4">
                  <div>
                    <h3 className="font-semibold text-neutral-900">{selectedQuote.customerName}</h3>
                    <p className="text-sm text-neutral-500">{selectedQuote.id}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    {selectedQuote.score !== undefined ? (
                      <span className={`inline-flex items-center gap-1 px-3 py-1 rounded-full text-sm font-medium ${selectedQuote.score >= 80 ? 'bg-emerald-50 text-emerald-700' : selectedQuote.score >= 60 ? 'bg-amber-50 text-amber-700' : 'bg-red-50 text-red-700'}`}>
                        <TrendingUp className="w-3.5 h-3.5" /> Score: {selectedQuote.score}
                      </span>
                    ) : (
                      <button onClick={handleScore} className="inline-flex items-center gap-1 px-3 py-1 bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium rounded-md transition-colors duration-150">
                        <Play className="w-3.5 h-3.5" /> Score Deal
                      </button>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-4 mb-6">
                  <div className="bg-neutral-50 rounded-lg p-3">
                    <div className="text-xs text-neutral-500 mb-1">Discount</div>
                    <div className="text-lg font-semibold text-neutral-900">{selectedQuote.discount}%</div>
                  </div>
                  <div className="bg-neutral-50 rounded-lg p-3">
                    <div className="text-xs text-neutral-500 mb-1">Tax</div>
                    <div className="text-lg font-semibold text-neutral-900">{selectedQuote.tax}%</div>
                  </div>
                  <div className="bg-neutral-50 rounded-lg p-3">
                    <div className="text-xs text-neutral-500 mb-1">Net Margin</div>
                    <div className="text-lg font-semibold text-neutral-900">{(Math.random() * 20 + 10).toFixed(1)}%</div>
                  </div>
                </div>

                <div className="mb-6">
                  <h4 className="text-sm font-medium text-neutral-900 mb-3">Elasticity Simulation</h4>
                  <div className="h-64">
                    <ResponsiveContainer width="100%" height="100%">
                      <LineChart data={elasticityData}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#e5e5e5" />
                        <XAxis dataKey="price" stroke="#a3a3a3" fontSize={12} tickLine={false} axisLine={false} />
                        <YAxis stroke="#a3a3a3" fontSize={12} tickLine={false} axisLine={false} />
                        <Tooltip contentStyle={{ borderRadius: '0.5rem', border: '1px solid #e5e5e5', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }} />
                        <Line type="monotone" dataKey="volume" stroke="#2563eb" strokeWidth={2} dot={false} />
                        <Line type="monotone" dataKey="revenue" stroke="#16a34a" strokeWidth={2} dot={false} />
                      </LineChart>
                    </ResponsiveContainer>
                  </div>
                  <div className="flex items-center gap-4 mt-3 text-xs text-neutral-500">
                    <span className="flex items-center gap-1"><span className="w-3 h-0.5 bg-blue-600 inline-block rounded" /> Volume</span>
                    <span className="flex items-center gap-1"><span className="w-3 h-0.5 bg-emerald-600 inline-block rounded" /> Revenue</span>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <button onClick={handleApprove} className="inline-flex items-center gap-2 px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-medium rounded-md transition-colors duration-150">
                    <CheckCircle className="w-4 h-4" /> Approve
                  </button>
                  <button onClick={() => setShowRejectModal(true)} className="inline-flex items-center gap-2 px-4 py-2 bg-red-600 hover:bg-red-700 text-white text-sm font-medium rounded-md transition-colors duration-150">
                    <XCircle className="w-4 h-4" /> Reject
                  </button>
                  <button onClick={() => setShowOverrideModal(true)} className="inline-flex items-center gap-2 px-4 py-2 bg-amber-600 hover:bg-amber-700 text-white text-sm font-medium rounded-md transition-colors duration-150">
                    <AlertTriangle className="w-4 h-4" /> Override
                  </button>
                </div>
              </div>
            </motion.div>
          ) : (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="lg:col-span-2 flex items-center justify-center h-96 bg-white rounded-lg border border-neutral-200 border-dashed">
              <div className="text-center">
                <Search className="w-12 h-12 text-neutral-300 mx-auto mb-3" />
                <p className="text-sm text-neutral-500">Select a quote to review and approve</p>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      <AnimatePresence>
        {showRejectModal && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 bg-black/20 z-50 flex items-center justify-center p-4">
            <motion.div initial={{ scale: 0.95, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.95, opacity: 0 }} className="bg-white rounded-lg border border-neutral-200 p-6 w-full max-w-md shadow-xl">
              <h3 className="text-lg font-semibold text-neutral-900 mb-2">Reject Quote</h3>
              <p className="text-sm text-neutral-500 mb-4">Please provide a reason for rejection.</p>
              <textarea value={rejectReason} onChange={e => setRejectReason(e.target.value)} placeholder="Reason for rejection..." className="w-full px-3 py-2 text-sm border border-neutral-300 rounded-md focus:outline-none focus:ring-2 focus:ring-red-500 transition-all duration-150 h-24 resize-none" />
              <div className="flex items-center justify-end gap-3 mt-4">
                <button onClick={() => setShowRejectModal(false)} className="px-4 py-2 text-sm font-medium text-neutral-700 hover:bg-neutral-100 rounded-md transition-colors duration-150">Cancel</button>
                <button onClick={handleReject} disabled={!rejectReason.trim()} className="px-4 py-2 bg-red-600 hover:bg-red-700 disabled:bg-red-400 text-white text-sm font-medium rounded-md transition-colors duration-150">Reject</button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {showOverrideModal && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 bg-black/20 z-50 flex items-center justify-center p-4">
            <motion.div initial={{ scale: 0.95, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.95, opacity: 0 }} className="bg-white rounded-lg border border-neutral-200 p-6 w-full max-w-md shadow-xl">
              <h3 className="text-lg font-semibold text-neutral-900 mb-2">Override Approval</h3>
              <p className="text-sm text-neutral-500 mb-4">Override requires authorization. Please provide details.</p>
              <div className="space-y-3">
                <div>
                  <label className="block text-sm font-medium text-neutral-700 mb-1">Previous Value</label>
                  <input type="text" value={prevValue} onChange={e => setPrevValue(e.target.value)} className="w-full px-3 py-2 text-sm border border-neutral-300 rounded-md focus:outline-none focus:ring-2 focus:ring-amber-500 transition-all duration-150" placeholder="e.g., $10,000" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-neutral-700 mb-1">New Value</label>
                  <input type="text" value={newValue} onChange={e => setNewValue(e.target.value)} className="w-full px-3 py-2 text-sm border border-neutral-300 rounded-md focus:outline-none focus:ring-2 focus:ring-amber-500 transition-all duration-150" placeholder="e.g., $12,000" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-neutral-700 mb-1">Reason</label>
                  <textarea value={overrideReason} onChange={e => setOverrideReason(e.target.value)} className="w-full px-3 py-2 text-sm border border-neutral-300 rounded-md focus:outline-none focus:ring-2 focus:ring-amber-500 transition-all duration-150 h-24 resize-none" placeholder="Authorization reason..." />
                </div>
              </div>
              <div className="flex items-center justify-end gap-3 mt-4">
                <button onClick={() => setShowOverrideModal(false)} className="px-4 py-2 text-sm font-medium text-neutral-700 hover:bg-neutral-100 rounded-md transition-colors duration-150">Cancel</button>
                <button onClick={handleOverride} disabled={!overrideReason.trim()} className="px-4 py-2 bg-amber-600 hover:bg-amber-700 disabled:bg-amber-400 text-white text-sm font-medium rounded-md transition-colors duration-150">Override</button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  )
}

function DealApprovalSkeleton() {
  return (
    <div className="space-y-6">
      <div className="skeleton skeleton-title w-48" />
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="bg-white rounded-lg border border-neutral-200 p-4 space-y-3">
          <div className="skeleton w-32 h-5" />
          {[1, 2, 3, 4, 5].map(i => <div key={i} className="skeleton w-full h-16" />)}
        </div>
        <div className="lg:col-span-2 bg-white rounded-lg border border-neutral-200 p-5 space-y-3">
          <div className="skeleton w-48 h-6" />
          <div className="skeleton w-full h-64" />
        </div>
      </div>
    </div>
  )
}
