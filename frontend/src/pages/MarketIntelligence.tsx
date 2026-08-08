import { useState } from 'react'
import { motion } from 'framer-motion'
import { Search, Loader2, TrendingUp, Target, Globe, Shield, ChevronRight } from 'lucide-react'
import { api } from '../services/api'

interface MarketResult {
  query: string
  answer: string
  provider: string
  latencyMs?: number
  structured?: {
    competitors?: Array<{ name: string; market_position: string; key_advantages: string[] }>
    partnerships?: Array<{ partner: string; type: string; region: string }>
    statistics?: Array<{ metric: string; value: string; source?: string; period?: string }>
    regulatory?: Array<{ region: string; policy: string; impact: string }>
  }
}

export default function MarketIntelligence() {
  const [query, setQuery] = useState('')
  const [loading, setLoading] = useState(false)
  const [result, setResult] = useState<MarketResult | null>(null)
  const [error, setError] = useState('')

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!query.trim()) return
    setLoading(true)
    setError('')
    try {
      const { data } = await api.post('/ai/market-intelligence', { query: query.trim() })
      setResult(data.data)
    } catch {
      setError('Search failed. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  const suggestedQueries = [
    'Medical device pricing trends 2025',
    'Hospital equipment market regulations',
    'Competitive analysis for surgical devices',
    'Medical device reimbursement policies',
  ]

  return (
    <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }} className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-neutral-900 tracking-tight">Market Intelligence</h1>
        <p className="text-sm text-neutral-500 mt-1">Powered by Tavily AI — live market data, competitor pricing, regulatory updates</p>
      </div>

      <form onSubmit={handleSearch} className="flex gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-neutral-400" />
          <input
            type="text"
            value={query}
            onChange={e => setQuery(e.target.value)}
            placeholder="Search market trends, competitor pricing, regulations..."
            className="w-full pl-9 pr-4 py-2.5 text-sm border border-neutral-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-150"
          />
        </div>
        <button type="submit" disabled={loading || !query.trim()} className="px-6 py-2.5 bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400 text-white text-sm font-medium rounded-lg transition-colors duration-150 flex items-center gap-2">
          {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Search className="w-4 h-4" />}
          Search
        </button>
      </form>

      {error && <div className="p-3 rounded-md bg-red-50 border border-red-200 text-sm text-red-700">{error}</div>}

      <div className="flex flex-wrap gap-2">
        <span className="text-xs text-neutral-500 mr-2">Try:</span>
        {suggestedQueries.map(sq => (
          <button key={sq} onClick={() => setQuery(sq)} className="px-3 py-1.5 text-xs bg-neutral-100 hover:bg-neutral-200 text-neutral-700 rounded-full transition-colors duration-150">
            {sq}
          </button>
        ))}
      </div>

      {result && (
        <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
          <div className="bg-white rounded-xl border border-neutral-200 shadow-sm p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-semibold text-neutral-900">Market Intelligence Report</h3>
              <div className="flex items-center gap-2 text-xs text-neutral-500">
                <span className="px-2 py-1 bg-blue-50 text-blue-700 rounded-full capitalize">{result.provider}</span>
                {result.latencyMs && <span>{result.latencyMs}ms</span>}
              </div>
            </div>

            {result.structured?.statistics && result.structured.statistics.length > 0 && (
              <div>
                <h4 className="text-sm font-medium text-neutral-900 mb-3 flex items-center gap-2">
                  <TrendingUp className="w-4 h-4 text-blue-600" />
                  Market Statistics
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                  {result.structured.statistics.map((stat, i) => (
                    <div key={i} className="bg-neutral-50 rounded-lg p-4 border border-neutral-200">
                      <p className="text-xs text-neutral-500 mb-1">{stat.metric}</p>
                      <p className="text-lg font-semibold text-neutral-900">{stat.value}</p>
                      {stat.source && <p className="text-xs text-neutral-400 mt-1">Source: {stat.source}</p>}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {result.structured?.competitors && result.structured.competitors.length > 0 && (
              <div>
                <h4 className="text-sm font-medium text-neutral-900 mb-3 flex items-center gap-2">
                  <Target className="w-4 h-4 text-blue-600" />
                  Key Competitors
                </h4>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {result.structured.competitors.map((comp, i) => (
                    <div key={i} className="bg-neutral-50 rounded-lg p-4 border border-neutral-200">
                      <div className="flex items-center justify-between mb-2">
                        <h5 className="font-medium text-neutral-900">{comp.name}</h5>
                        <span className="text-xs px-2 py-1 bg-blue-50 text-blue-700 rounded-full">{comp.market_position}</span>
                      </div>
                      <div className="space-y-1">
                        {comp.key_advantages?.map((adv, j) => (
                          <p key={j} className="text-xs text-neutral-600 flex items-start gap-1.5">
                            <span className="w-1 h-1 rounded-full bg-blue-600 mt-1.5 flex-shrink-0" />
                            {adv}
                          </p>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {result.structured?.partnerships && result.structured.partnerships.length > 0 && (
              <div>
                <h4 className="text-sm font-medium text-neutral-900 mb-3 flex items-center gap-2">
                  <Globe className="w-4 h-4 text-blue-600" />
                  Partnerships & Distribution
                </h4>
                <div className="bg-neutral-50 rounded-lg border border-neutral-200 overflow-hidden">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b border-neutral-200 bg-neutral-100">
                        <th className="text-left px-4 py-2 font-medium text-neutral-700">Partner</th>
                        <th className="text-left px-4 py-2 font-medium text-neutral-700">Type</th>
                        <th className="text-left px-4 py-2 font-medium text-neutral-700">Region</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-neutral-200">
                      {result.structured.partnerships.map((p, i) => (
                        <tr key={i}>
                          <td className="px-4 py-2 text-neutral-900">{p.partner}</td>
                          <td className="px-4 py-2 text-neutral-600">{p.type}</td>
                          <td className="px-4 py-2 text-neutral-600">{p.region}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {result.structured?.regulatory && result.structured.regulatory.length > 0 && (
              <div>
                <h4 className="text-sm font-medium text-neutral-900 mb-3 flex items-center gap-2">
                  <Shield className="w-4 h-4 text-blue-600" />
                  Regulatory Landscape
                </h4>
                <div className="space-y-2">
                  {result.structured.regulatory.map((r, i) => (
                    <div key={i} className="bg-amber-50 rounded-lg p-3 border border-amber-200">
                      <div className="flex items-center justify-between mb-1">
                        <span className="text-sm font-medium text-amber-900">{r.region}</span>
                        <span className="text-xs px-2 py-0.5 bg-amber-100 text-amber-700 rounded-full">{r.impact}</span>
                      </div>
                      <p className="text-sm text-amber-800">{r.policy}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="pt-4 border-t border-neutral-100">
              <p className="text-xs text-neutral-400">Query: {result.query}</p>
            </div>
          </div>

          <div className="bg-white rounded-xl border border-neutral-200 shadow-sm">
            <details className="group">
              <summary className="p-4 cursor-pointer text-sm font-medium text-neutral-700 hover:text-neutral-900 transition-colors duration-150 flex items-center justify-between">
                View Raw AI Analysis
                <ChevronRight className="w-4 h-4 text-neutral-400 group-open:rotate-90 transition-transform duration-200" />
              </summary>
              <div className="px-4 pb-4 pt-0">
                <div className="bg-neutral-50 rounded-lg p-4 text-sm text-neutral-700 whitespace-pre-wrap leading-relaxed border border-neutral-200">
                  {result.answer}
                </div>
              </div>
            </details>
          </div>
        </motion.div>
      )}

      {!result && !loading && (
        <div className="bg-white rounded-xl border border-neutral-200 shadow-sm p-12 text-center">
          <Search className="w-12 h-12 text-neutral-300 mx-auto mb-4" />
          <h3 className="text-lg font-medium text-neutral-900 mb-2">No market data yet</h3>
          <p className="text-sm text-neutral-500">Search for pricing trends, competitor analysis, or regulatory updates to get started.</p>
        </div>
      )}
    </motion.div>
  )
}
