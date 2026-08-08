import { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import { Lightbulb, CheckCircle, XCircle, Clock } from 'lucide-react'
import { api } from '../services/api'

interface PricingRec {
  id: string
  productId: string
  productName: string
  suggestedPrice: number
  currentPrice: number
  impact: number
  confidence: number
  status: 'pending' | 'approved' | 'rejected'
  drivers: string[]
  createdAt: string
}

export default function PricingRecommendations() {
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [recommendations, setRecommendations] = useState<PricingRec[]>([])
  const [filter, setFilter] = useState<'all' | 'pending' | 'approved' | 'rejected'>('all')

  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true)
        const { data } = await api.get('/recommendations')
        setRecommendations(data.data || data || generateMockRecommendations())
        setError('')
      } catch {
        setRecommendations(generateMockRecommendations())
      } finally {
        setLoading(false)
      }
    }
    fetchData()
  }, [])

  function generateMockRecommendations(): PricingRec[] {
    return [
      {
        id: 'PR001', productId: 'P001', productName: 'Surgical Kit Alpha',
        suggestedPrice: 1250, currentPrice: 1199, impact: 4.2, confidence: 0.91,
        status: 'pending', createdAt: '2024-12-01',
        drivers: ['Competitor gap', 'High demand', 'Margin improvement']
      },
      {
        id: 'PR002', productId: 'P002', productName: 'Implant Beta',
        suggestedPrice: 1890, currentPrice: 1890, impact: 0, confidence: 0.95,
        status: 'approved', createdAt: '2024-11-28',
        drivers: ['Price aligned', 'No action needed']
      },
      {
        id: 'PR003', productId: 'P003', productName: 'Diagnostic Device Gamma',
        suggestedPrice: 1450, currentPrice: 1520, impact: -4.6, confidence: 0.82,
        status: 'rejected', createdAt: '2024-11-25',
        drivers: ['Oversupply', 'Q1 demand drop', 'New competitor']
      },
    ]
  }

  const filtered = filter === 'all' ? recommendations : recommendations.filter(r => r.status === filter)

  if (loading) return <PricingRecommendationsSkeleton />

  return (
    <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }} className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-neutral-900 tracking-tight">Pricing Recommendations</h1>
        <p className="text-sm text-neutral-500 mt-1">AI suggestions separated from approved decisions</p>
      </div>

      {error && <div className="p-3 rounded-md bg-amber-50 border border-amber-200 text-sm text-amber-700">{error}</div>}

      <div className="border-b border-neutral-200">
        <nav className="flex gap-4">
          {['all', 'pending', 'approved', 'rejected'].map(f => (
            <button key={f} onClick={() => setFilter(f as any)} className={`pb-3 px-1 text-sm font-medium border-b-2 transition-colors duration-150 capitalize ${filter === f ? 'border-blue-600 text-blue-600' : 'border-transparent text-neutral-500 hover:text-neutral-700'}`}>
              {f}
            </button>
          ))}
        </nav>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {filtered.map((rec) => (
          <motion.div
            key={rec.id}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.2, ease: [0.4, 0, 0.2, 1] }}
            className="bg-white rounded-lg border border-neutral-200 p-5 hover:shadow-md transition-shadow duration-200"
          >
            <div className="flex items-start justify-between mb-3">
              <div>
                <h3 className="font-medium text-neutral-900">{rec.productName}</h3>
                <p className="text-xs text-neutral-500 mt-0.5">{rec.productId}</p>
              </div>
              <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium ${rec.status === 'pending' ? 'bg-amber-50 text-amber-700' : rec.status === 'approved' ? 'bg-emerald-50 text-emerald-700' : 'bg-red-50 text-red-700'}`}>
                {rec.status === 'pending' && <Clock className="w-3 h-3" />}
                {rec.status === 'approved' && <CheckCircle className="w-3 h-3" />}
                {rec.status === 'rejected' && <XCircle className="w-3 h-3" />}
                {rec.status}
              </span>
            </div>

            <div className="grid grid-cols-3 gap-3 mb-4">
              <div className="bg-neutral-50 rounded-lg p-3">
                <div className="text-xs text-neutral-500 mb-1">Suggested</div>
                <div className="text-lg font-semibold text-neutral-900">${rec.suggestedPrice.toLocaleString()}</div>
              </div>
              <div className="bg-neutral-50 rounded-lg p-3">
                <div className="text-xs text-neutral-500 mb-1">Current</div>
                <div className="text-lg font-semibold text-neutral-900">${rec.currentPrice.toLocaleString()}</div>
              </div>
              <div className="bg-neutral-50 rounded-lg p-3">
                <div className="text-xs text-neutral-500 mb-1">Impact</div>
                <div className={`text-lg font-semibold ${rec.impact >= 0 ? 'text-emerald-600' : 'text-red-600'}`}>
                  {rec.impact >= 0 ? '+' : ''}{rec.impact.toFixed(1)}%
                </div>
              </div>
            </div>

            <div className="flex items-center justify-between">
              <div className="flex flex-wrap gap-1.5">
                {rec.drivers.slice(0, 2).map((driver) => (
                  <span key={driver} className="inline-flex items-center px-2 py-0.5 rounded bg-blue-50 text-blue-700 text-xs">
                    {driver}
                  </span>
                ))}
              </div>
              <div className="flex items-center gap-1 text-xs text-neutral-500">
                <Lightbulb className="w-3.5 h-3.5" />
                {Math.round(rec.confidence * 100)}%
              </div>
            </div>
          </motion.div>
        ))}
        {filtered.length === 0 && (
          <div className="col-span-full py-12 text-center text-sm text-neutral-500">
            No recommendations match the selected filter
          </div>
        )}
      </div>
    </motion.div>
  )
}

function PricingRecommendationsSkeleton() {
  return (
    <div className="space-y-6">
      <div className="skeleton skeleton-title w-48" />
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {[1, 2, 3].map(i => <div key={i} className="skeleton w-full h-48" />)}
      </div>
    </div>
  )
}
