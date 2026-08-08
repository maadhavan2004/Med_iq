import { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import {
  DollarSign,
  Download,
  Plus,
  Percent,
  Calculator,
} from 'lucide-react'
import { api } from '../services/api'
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts'

interface PriceList {
  id: string
  name: string
  currency: string
  validFrom: string
  validTo: string
  status: string
}

interface Cost {
  id: string
  productId: string
  productName: string
  unitCost: number
  freightCost: number
  totalCost: number
}

interface Discount {
  id: string
  name: string
  type: 'percentage' | 'fixed'
  value: number
  applicableTo: string
}

export default function PricingDetail() {
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [priceLists, setPriceLists] = useState<PriceList[]>([])
  const [costs, setCosts] = useState<Cost[]>([])
  const [discounts, setDiscounts] = useState<Discount[]>([])
  const [_showCreateModal, _setShowCreateModal] = useState(false)
  const [activeTab, setActiveTab] = useState<'price-lists' | 'costs' | 'discounts'>('price-lists')

  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true)
        const [plRes, cRes, dRes] = await Promise.all([
          api.get('/pricing/price-lists'),
          api.get('/pricing/costs'),
          api.get('/pricing/discounts'),
        ])
        setPriceLists(plRes.data.data || plRes.data || [])
        setCosts(cRes.data.data || cRes.data || [])
        setDiscounts(dRes.data.data || dRes.data || [])
        setError('')
      } catch {
        setError('Failed to load pricing data')
        setPriceLists(generateMockPriceLists())
        setCosts(generateMockCosts())
        setDiscounts(generateMockDiscounts())
      } finally {
        setLoading(false)
      }
    }
    fetchData()
  }, [])

  function generateMockPriceLists(): PriceList[] {
    return [
      { id: '1', name: 'Standard Price List 2024', currency: 'USD', validFrom: '2024-01-01', validTo: '2024-12-31', status: 'active' },
      { id: '2', name: 'EU Price List Q1', currency: 'EUR', validFrom: '2024-01-01', validTo: '2024-03-31', status: 'active' },
      { id: '3', name: 'APAC Regional Pricing', currency: 'USD', validFrom: '2024-04-01', validTo: '2024-09-30', status: 'draft' },
    ]
  }

  function generateMockCosts(): Cost[] {
    return [
      { id: '1', productId: 'P001', productName: 'Surgical Kit Alpha', unitCost: 450, freightCost: 25, totalCost: 475 },
      { id: '2', productId: 'P002', productName: 'Implant Beta', unitCost: 1200, freightCost: 45, totalCost: 1245 },
      { id: '3', productId: 'P003', productName: 'Diagnostic Device Gamma', unitCost: 890, freightCost: 30, totalCost: 920 },
    ]
  }

  function generateMockDiscounts(): Discount[] {
    return [
      { id: '1', name: 'Volume Discount', type: 'percentage', value: 15, applicableTo: 'All Products' },
      { id: '2', name: 'Early Payment', type: 'fixed', value: 500, applicableTo: 'Invoices >$5000' },
      { id: '3', name: 'Loyalty Program', type: 'percentage', value: 10, applicableTo: 'Existing Customers' },
    ]
  }

  const marginData = costs.map((c) => ({
    name: c.productName.split(' ').slice(-1)[0],
    cost: c.totalCost,
    margin: Math.floor(Math.random() * 40) + 20,
  }))

  if (loading) return <PricingSkeleton />

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
      className="space-y-6"
    >
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-neutral-900 tracking-tight">Pricing Detail</h1>
          <p className="text-sm text-neutral-500 mt-1">Price lists, costs, discounts & contribution margin</p>
        </div>
        <button
          onClick={() => _setShowCreateModal(true)}
          className="inline-flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium rounded-md transition-colors duration-150"
        >
          <Plus className="w-4 h-4" />
          New Price List
        </button>
      </div>

      {error && (
        <div className="p-3 rounded-md bg-amber-50 border border-amber-200 text-sm text-amber-700">
          {error}
        </div>
      )}

      <div className="border-b border-neutral-200">
        <nav className="flex gap-4">
          {[
            { key: 'price-lists', label: 'Price Lists', icon: DollarSign },
            { key: 'costs', label: 'Costs', icon: Calculator },
            { key: 'discounts', label: 'Discounts', icon: Percent },
          ].map((tab) => {
            const Icon = tab.icon
            return (
              <button
                key={tab.key}
                onClick={() => setActiveTab(tab.key as any)}
                className={`
                  flex items-center gap-2 pb-3 px-1 text-sm font-medium border-b-2 transition-colors duration-150
                  ${activeTab === tab.key
                    ? 'border-blue-600 text-blue-600'
                    : 'border-transparent text-neutral-500 hover:text-neutral-700'
                  }
                `}
              >
                <Icon className="w-4 h-4" />
                {tab.label}
              </button>
            )
          })}
        </nav>
      </div>

      {activeTab === 'price-lists' && (
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.2, ease: [0.4, 0, 0.2, 1] }}
          className="bg-white rounded-lg border border-neutral-200 overflow-hidden"
        >
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-neutral-200 bg-neutral-50">
                  <th className="text-left px-4 py-3 font-medium text-neutral-600">Name</th>
                  <th className="text-left px-4 py-3 font-medium text-neutral-600">Currency</th>
                  <th className="text-left px-4 py-3 font-medium text-neutral-600">Valid From</th>
                  <th className="text-left px-4 py-3 font-medium text-neutral-600">Valid To</th>
                  <th className="text-left px-4 py-3 font-medium text-neutral-600">Status</th>
                  <th className="text-right px-4 py-3 font-medium text-neutral-600">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-200">
                {priceLists.map((pl) => (
                  <tr key={pl.id} className="hover:bg-neutral-50 transition-colors duration-150">
                    <td className="px-4 py-3 font-medium text-neutral-900">{pl.name}</td>
                    <td className="px-4 py-3 text-neutral-600">{pl.currency}</td>
                    <td className="px-4 py-3 text-neutral-600">{pl.validFrom}</td>
                    <td className="px-4 py-3 text-neutral-600">{pl.validTo}</td>
                    <td className="px-4 py-3">
                      <span className={`
                        inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium
                        ${pl.status === 'active' ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-700'}
                      `}>
                        {pl.status}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button className="text-neutral-500 hover:text-neutral-700 transition-colors duration-150">
                        <Download className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </motion.div>
      )}

      {activeTab === 'costs' && (
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.2, ease: [0.4, 0, 0.2, 1] }}
          className="space-y-6"
        >
          <div className="bg-white rounded-lg border border-neutral-200 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-neutral-200 bg-neutral-50">
                    <th className="text-left px-4 py-3 font-medium text-neutral-600">Product</th>
                    <th className="text-left px-4 py-3 font-medium text-neutral-600">Unit Cost</th>
                    <th className="text-left px-4 py-3 font-medium text-neutral-600">Freight</th>
                    <th className="text-left px-4 py-3 font-medium text-neutral-600">Total Cost</th>
                    <th className="text-right px-4 py-3 font-medium text-neutral-600">Margin</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-neutral-200">
                  {costs.map((c) => (
                    <tr key={c.id} className="hover:bg-neutral-50 transition-colors duration-150">
                      <td className="px-4 py-3">
                        <div>
                          <div className="font-medium text-neutral-900">{c.productName}</div>
                          <div className="text-xs text-neutral-500">{c.productId}</div>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-neutral-600">${c.unitCost.toLocaleString()}</td>
                      <td className="px-4 py-3 text-neutral-600">${c.freightCost.toLocaleString()}</td>
                      <td className="px-4 py-3 font-medium text-neutral-900">${c.totalCost.toLocaleString()}</td>
                      <td className="px-4 py-3 text-right">
                        <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-emerald-50 text-emerald-700">
                          {((Math.random() * 30) + 15).toFixed(1)}%
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="bg-white rounded-lg border border-neutral-200 p-5">
            <h3 className="font-medium text-neutral-900 mb-4">Contribution Margin by Product</h3>
            <div className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={marginData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e5e5e5" />
                  <XAxis dataKey="name" stroke="#a3a3a3" fontSize={12} tickLine={false} axisLine={false} />
                  <YAxis stroke="#a3a3a3" fontSize={12} tickLine={false} axisLine={false} tickFormatter={(v) => `$${v}`} />
                  <Tooltip
                    contentStyle={{ borderRadius: '0.5rem', border: '1px solid #e5e5e5', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
                    formatter={(value: any) => [`$${value.toLocaleString()}`, 'Cost']}
                  />
                  <Bar dataKey="cost" fill="#737373" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </motion.div>
      )}

      {activeTab === 'discounts' && (
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.2, ease: [0.4, 0, 0.2, 1] }}
          className="bg-white rounded-lg border border-neutral-200 overflow-hidden"
        >
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-neutral-200 bg-neutral-50">
                  <th className="text-left px-4 py-3 font-medium text-neutral-600">Name</th>
                  <th className="text-left px-4 py-3 font-medium text-neutral-600">Type</th>
                  <th className="text-left px-4 py-3 font-medium text-neutral-600">Value</th>
                  <th className="text-left px-4 py-3 font-medium text-neutral-600">Applicable To</th>
                  <th className="text-right px-4 py-3 font-medium text-neutral-600">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-200">
                {discounts.map((d) => (
                  <tr key={d.id} className="hover:bg-neutral-50 transition-colors duration-150">
                    <td className="px-4 py-3 font-medium text-neutral-900">{d.name}</td>
                    <td className="px-4 py-3">
                      <span className="inline-flex items-center gap-1 text-neutral-600">
                        {d.type === 'percentage' ? <Percent className="w-3.5 h-3.5" /> : <DollarSign className="w-3.5 h-3.5" />}
                        {d.type}
                      </span>
                    </td>
                    <td className="px-4 py-3 font-medium text-neutral-900">
                      {d.type === 'percentage' ? `${d.value}%` : `$${d.value.toLocaleString()}`}
                    </td>
                    <td className="px-4 py-3 text-neutral-600">{d.applicableTo}</td>
                    <td className="px-4 py-3 text-right">
                      <button className="text-neutral-500 hover:text-neutral-700 transition-colors duration-150">
                        <Download className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </motion.div>
      )}
    </motion.div>
  )
}

function PricingSkeleton() {
  return (
    <div className="space-y-6">
      <div className="skeleton skeleton-title w-48" />
      <div className="skeleton w-32 h-10 rounded-md" />
      <div className="bg-white rounded-lg border border-neutral-200 p-5 space-y-3">
        <div className="skeleton w-full h-96" />
      </div>
    </div>
  )
}
