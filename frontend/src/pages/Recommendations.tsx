import { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Sparkles, TrendingUp, AlertTriangle, CheckCircle, ArrowUpRight, ArrowDownRight } from 'lucide-react'
import { api } from '../services/api'

interface Recommendation {
  id: string
  entityType: string
  entityId: string
  impact: number
  confidence: number
  drivers: string[]
  evidence: string[]
  status: 'pending' | 'approved' | 'rejected'
  createdAt: string
}

export default function Recommendations() {
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [recommendations, setRecommendations] = useState<Recommendation[]>([])
  const [selectedRec, setSelectedRec] = useState<Recommendation | null>(null)
  const [view, setView] = useState<'impact' | 'confidence' | 'drivers'>('impact')
  const [provider, setProvider] = useState<'gemini' | 'groq'>('gemini')

  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true)
        const { data } = await api.get('/recommendations')
        setRecommendations(data.data || data || [])
        setError('')
      } catch {
        setError('Failed to load recommendations')
        setRecommendations(generateMockRecommendations())
      } finally {
        setLoading(false)
      }
    }
    fetchData()
  }, [])

  function generateMockRecommendations(): Recommendation[] {
    return [
      {
        id: 'R001', entityType: 'price_list', entityId: 'PL001',
        impact: 12.5, confidence: 0.92,
        drivers: ['Market gap', 'Competitor pricing', 'Historical elasticity'],
        evidence: ['Competitor X raised prices 8%', 'Demand stable at -0.3 elasticity', 'Margin buffer available'],
        status: 'pending', createdAt: '2024-12-01'
      },
      {
        id: 'R002', entityType: 'quote', entityId: 'Q001',
        impact: 8.3, confidence: 0.87,
        drivers: ['Volume commitment', 'Loyalty history', 'Segment pricing'],
        evidence: ['Customer committed to 15% volume increase', '3-year relationship', 'Segment avg discount 12%'],
        status: 'pending', createdAt: '2024-12-02'
      },
      {
        id: 'R003', entityType: 'product', entityId: 'P001',
        impact: -2.1, confidence: 0.78,
        drivers: ['Oversupply risk', 'Seasonal demand drop', 'New competitor entry'],
        evidence: ['Inventory at 120% capacity', 'Q1 demand typically drops 15%', 'New entrant pricing 10% lower'],
        status: 'approved', createdAt: '2024-11-28'
      },
    ]
  }

  if (loading) return <RecommendationsSkeleton />

  const sortedRecs = [...recommendations].sort((a, b) => {
    if (view === 'impact') return Math.abs(b.impact) - Math.abs(a.impact)
    if (view === 'confidence') return b.confidence - a.confidence
    return a.drivers.length - b.drivers.length
  })

  return (
    <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }} className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-neutral-900 tracking-tight">Recommendations</h1>
          <p className="text-sm text-neutral-500 mt-1">AI suggestions with impact, confidence & assumptions</p>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-xs text-neutral-500">Model:</span>
          <div className="flex items-center bg-neutral-100 rounded-md p-0.5">
            {(['gemini', 'groq'] as const).map(p => (
              <button key={p} onClick={() => setProvider(p)} className={`px-3 py-1 text-sm rounded-md transition-colors duration-150 capitalize ${provider === p ? 'bg-white text-neutral-900 shadow-sm' : 'text-neutral-600 hover:text-neutral-900'}`}>
                {p}
              </button>
            ))}
          </div>
        </div>
      </div>

      {error && <div className="p-3 rounded-md bg-amber-50 border border-amber-200 text-sm text-amber-700">{error}</div>}

      <div className="border-b border-neutral-200">
        <nav className="flex gap-4">
          {[
            { key: 'impact', label: 'By Impact' },
            { key: 'confidence', label: 'By Confidence' },
            { key: 'drivers', label: 'By Drivers' },
          ].map(tab => (
            <button key={tab.key} onClick={() => setView(tab.key as any)} className={`pb-3 px-1 text-sm font-medium border-b-2 transition-colors duration-150 ${view === tab.key ? 'border-blue-600 text-blue-600' : 'border-transparent text-neutral-500 hover:text-neutral-700'}`}>
              {tab.label}
            </button>
          ))}
        </nav>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-1 space-y-3">
          {sortedRecs.map((rec) => (
            <button key={rec.id} onClick={() => setSelectedRec(rec)} className={`w-full text-left p-4 rounded-lg border transition-all duration-200 ${selectedRec?.id === rec.id ? 'bg-blue-50 border-blue-200' : 'bg-white border-neutral-200 hover:border-neutral-300 hover:shadow-sm'}`}>
              <div className="flex items-start justify-between mb-2">
                <span className="text-xs font-medium text-neutral-500 uppercase tracking-wider">{rec.entityType}</span>
                <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${rec.status === 'approved' ? 'bg-emerald-50 text-emerald-700' : rec.status === 'rejected' ? 'bg-red-50 text-red-700' : 'bg-amber-50 text-amber-700'}`}>
                  {rec.status}
                </span>
              </div>
              <div className="font-medium text-sm text-neutral-900 mb-1">{rec.entityId}</div>
              <div className="flex items-center gap-3 text-xs text-neutral-500">
                <span className={rec.impact >= 0 ? 'text-emerald-600' : 'text-red-600'}>
                  {rec.impact >= 0 ? <ArrowUpRight className="w-3 h-3 inline mr-0.5" /> : <ArrowDownRight className="w-3 h-3 inline mr-0.5" />}
                  {Math.abs(rec.impact)}% impact
                </span>
                <span>{Math.round(rec.confidence * 100)}% confidence</span>
              </div>
            </button>
          ))}
        </div>

        <AnimatePresence mode="wait">
          {selectedRec ? (
            <motion.div key={selectedRec.id} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.2, ease: [0.4, 0, 0.2, 1] }} className="lg:col-span-2 space-y-4">
              <div className="bg-white rounded-lg border border-neutral-200 p-5">
                <div className="flex items-start justify-between mb-4">
                  <div>
                    <h3 className="font-semibold text-neutral-900">{selectedRec.entityType}: {selectedRec.entityId}</h3>
                    <p className="text-sm text-neutral-500 mt-1">Created {selectedRec.createdAt}</p>
                  </div>
                  <span className={`inline-flex items-center px-3 py-1 rounded-full text-sm font-medium ${selectedRec.status === 'approved' ? 'bg-emerald-50 text-emerald-700' : selectedRec.status === 'rejected' ? 'bg-red-50 text-red-700' : 'bg-amber-50 text-amber-700'}`}>
                    {selectedRec.status}
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-4 mb-6">
                  <div className="bg-neutral-50 rounded-lg p-4">
                    <div className="flex items-center gap-2 mb-1">
                      <Sparkles className="w-4 h-4 text-blue-600" />
                      <span className="text-xs font-medium text-neutral-500 uppercase tracking-wider">Impact</span>
                    </div>
                    <div className={`text-2xl font-semibold ${selectedRec.impact >= 0 ? 'text-emerald-600' : 'text-red-600'}`}>
                      {selectedRec.impact >= 0 ? '+' : ''}{selectedRec.impact.toFixed(1)}%
                    </div>
                  </div>
                  <div className="bg-neutral-50 rounded-lg p-4">
                    <div className="flex items-center gap-2 mb-1">
                      <CheckCircle className="w-4 h-4 text-emerald-600" />
                      <span className="text-xs font-medium text-neutral-500 uppercase tracking-wider">Confidence</span>
                    </div>
                    <div className="text-2xl font-semibold text-neutral-900">
                      {Math.round(selectedRec.confidence * 100)}%
                    </div>
                    <div className="w-full bg-neutral-200 rounded-full h-1.5 mt-2">
                      <div className="bg-blue-600 h-1.5 rounded-full transition-all duration-500" style={{ width: `${selectedRec.confidence * 100}%` }} />
                    </div>
                  </div>
                </div>

                <div className="space-y-4">
                  <div>
                    <h4 className="text-sm font-medium text-neutral-900 mb-2 flex items-center gap-2">
                      <TrendingUp className="w-4 h-4 text-blue-600" /> Drivers
                    </h4>
                    <div className="flex flex-wrap gap-2">
                      {selectedRec.drivers.map((driver) => (
                        <span key={driver} className="inline-flex items-center px-2.5 py-1 rounded-md bg-blue-50 text-blue-700 text-xs font-medium">
                          {driver}
                        </span>
                      ))}
                    </div>
                  </div>

                  <div>
                    <h4 className="text-sm font-medium text-neutral-900 mb-2 flex items-center gap-2">
                      <AlertTriangle className="w-4 h-4 text-amber-600" /> Evidence & Assumptions
                    </h4>
                    <ul className="space-y-2">
                      {selectedRec.evidence.map((item) => (
                        <li key={item} className="flex items-start gap-2 text-sm text-neutral-600">
                          <span className="w-1.5 h-1.5 rounded-full bg-amber-400 mt-1.5 flex-shrink-0" />
                          {item}
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              </div>
            </motion.div>
          ) : (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="lg:col-span-2 flex items-center justify-center h-96 bg-white rounded-lg border border-neutral-200 border-dashed">
              <div className="text-center">
                <Sparkles className="w-12 h-12 text-neutral-300 mx-auto mb-3" />
                <p className="text-sm text-neutral-500">Select a recommendation to view details</p>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </motion.div>
  )
}

function RecommendationsSkeleton() {
  return (
    <div className="space-y-6">
      <div className="skeleton skeleton-title w-48" />
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="space-y-3">
          {[1, 2, 3].map(i => <div key={i} className="skeleton w-full h-24" />)}
        </div>
        <div className="lg:col-span-2 bg-white rounded-lg border border-neutral-200 p-5 space-y-3">
          <div className="skeleton w-48 h-6" />
          <div className="skeleton w-full h-64" />
        </div>
      </div>
    </div>
  )
}
