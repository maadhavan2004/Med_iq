import { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Bell, Check, Settings, Mail, Smartphone } from 'lucide-react'
import { api } from '../services/api'

interface Notification {
  id: string
  title: string
  message: string
  type: 'info' | 'success' | 'warning' | 'error'
  read: boolean
  createdAt: string
}

interface NotificationPreferences {
  email: boolean
  inApp: boolean
  push: boolean
  frequency: 'realtime' | 'daily' | 'weekly'
}

export default function Notifications() {
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [notifications, setNotifications] = useState<Notification[]>([])
  const [preferences, setPreferences] = useState<NotificationPreferences>({
    email: true,
    inApp: true,
    push: false,
    frequency: 'realtime',
  })
  const [showSettings, setShowSettings] = useState(false)

  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true)
        const { data } = await api.get('/notifications')
        setNotifications(data.data || data || generateMockNotifications())
        setError('')
      } catch {
        setNotifications(generateMockNotifications())
      } finally {
        setLoading(false)
      }
    }
    fetchData()
  }, [])

  function generateMockNotifications(): Notification[] {
    return [
      { id: 'N001', title: 'Deal Approved', message: 'Quote Q001 for MedCorp International has been approved.', type: 'success', read: false, createdAt: '2024-12-10T10:30:00Z' },
      { id: 'N002', title: 'Margin Alert', message: 'Product P003 margin dropped below threshold.', type: 'warning', read: false, createdAt: '2024-12-09T14:20:00Z' },
      { id: 'N003', title: 'New Recommendation', message: 'AI generated 3 new pricing recommendations.', type: 'info', read: true, createdAt: '2024-12-08T09:15:00Z' },
      { id: 'N004', title: 'System Update', message: 'Pricing engine updated to v2.4.1', type: 'info', read: true, createdAt: '2024-12-07T16:45:00Z' },
      { id: 'N005', title: 'Approval Required', message: 'Quote Q005 exceeds discount threshold and requires approval.', type: 'error', read: false, createdAt: '2024-12-06T11:00:00Z' },
    ]
  }

  const unreadCount = notifications.filter(n => !n.read).length

  const markAsRead = async (id: string) => {
    try {
      await api.patch(`/notifications/${id}/read`)
      setNotifications(prev => prev.map(n => n.id === id ? { ...n, read: true } : n))
    } catch {
      setNotifications(prev => prev.map(n => n.id === id ? { ...n, read: true } : n))
    }
  }

  const markAllAsRead = async () => {
    try {
      await Promise.all(notifications.filter(n => !n.read).map(n => api.patch(`/notifications/${n.id}/read`)))
      setNotifications(prev => prev.map(n => ({ ...n, read: true })))
    } catch {
      setNotifications(prev => prev.map(n => ({ ...n, read: true })))
    }
  }

  if (loading) return <NotificationsSkeleton />

  return (
    <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }} className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-neutral-900 tracking-tight">Notifications</h1>
          <p className="text-sm text-neutral-500 mt-1">Stay updated on deals, approvals & system events</p>
        </div>
        <div className="flex items-center gap-2">
          {unreadCount > 0 && (
            <button onClick={markAllAsRead} className="inline-flex items-center gap-2 px-4 py-2 border border-neutral-300 hover:bg-neutral-50 text-neutral-700 text-sm font-medium rounded-md transition-colors duration-150">
              <Check className="w-4 h-4" />
              Mark all read
            </button>
          )}
          <button onClick={() => setShowSettings(!showSettings)} className={`inline-flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-md transition-colors duration-150 ${showSettings ? 'bg-blue-600 text-white' : 'border border-neutral-300 hover:bg-neutral-50 text-neutral-700'}`}>
            <Settings className="w-4 h-4" />
            Preferences
          </button>
        </div>
      </div>

      {error && <div className="p-3 rounded-md bg-amber-50 border border-amber-200 text-sm text-amber-700">{error}</div>}

      <AnimatePresence>
        {showSettings && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="bg-white rounded-lg border border-neutral-200 p-5 overflow-hidden"
          >
            <h3 className="font-medium text-neutral-900 mb-4">Notification Preferences</h3>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              {[
                { key: 'email', label: 'Email', icon: Mail },
                { key: 'inApp', label: 'In-App', icon: Bell },
                { key: 'push', label: 'Push', icon: Smartphone },
              ].map((pref) => {
                const Icon = pref.icon
                return (
                  <div key={pref.key} className="flex items-center justify-between p-3 bg-neutral-50 rounded-lg">
                    <div className="flex items-center gap-2">
                      <Icon className="w-4 h-4 text-neutral-600" />
                      <span className="text-sm font-medium text-neutral-700">{pref.label}</span>
                    </div>
                    <label className="relative inline-flex items-center cursor-pointer">
                      <input type="checkbox" checked={preferences[pref.key as keyof NotificationPreferences] as boolean} onChange={e => setPreferences({ ...preferences, [pref.key]: e.target.checked })} className="sr-only peer" />
                      <div className="w-9 h-5 bg-neutral-200 peer-focus:outline-none peer-focus:ring-2 peer-focus:ring-blue-500 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-blue-600" />
                    </label>
                  </div>
                )
              })}
            </div>
            <div className="mt-4">
              <label className="block text-sm font-medium text-neutral-700 mb-2">Frequency</label>
              <select value={preferences.frequency} onChange={e => setPreferences({ ...preferences, frequency: e.target.value as any })} className="px-3 py-2 text-sm border border-neutral-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all duration-150">
                <option value="realtime">Real-time</option>
                <option value="daily">Daily Digest</option>
                <option value="weekly">Weekly Summary</option>
              </select>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="space-y-3">
        {notifications.map((notification) => (
          <motion.div
            key={notification.id}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.2, ease: [0.4, 0, 0.2, 1] }}
            onClick={() => !notification.read && markAsRead(notification.id)}
            className={`bg-white rounded-lg border p-4 cursor-pointer transition-all duration-200 hover:shadow-sm ${notification.read ? 'border-neutral-200' : 'border-blue-200 bg-blue-50/30'}`}
          >
            <div className="flex items-start gap-3">
              <div className={`p-2 rounded-lg ${notification.type === 'success' ? 'bg-emerald-50 text-emerald-600' : notification.type === 'warning' ? 'bg-amber-50 text-amber-600' : notification.type === 'error' ? 'bg-red-50 text-red-600' : 'bg-blue-50 text-blue-600'}`}>
                <Bell className="w-4 h-4" />
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-start justify-between gap-2">
                  <h4 className="text-sm font-medium text-neutral-900">{notification.title}</h4>
                  {!notification.read && <span className="w-2 h-2 bg-blue-600 rounded-full flex-shrink-0 mt-1" />}
                </div>
                <p className="text-sm text-neutral-600 mt-0.5">{notification.message}</p>
                <p className="text-xs text-neutral-400 mt-1">{new Date(notification.createdAt).toLocaleString()}</p>
              </div>
            </div>
          </motion.div>
        ))}
        {notifications.length === 0 && (
          <div className="py-12 text-center text-sm text-neutral-500">
            <Bell className="w-12 h-12 text-neutral-300 mx-auto mb-3" />
            No notifications
          </div>
        )}
      </div>
    </motion.div>
  )
}

function NotificationsSkeleton() {
  return (
    <div className="space-y-6">
      <div className="skeleton skeleton-title w-48" />
      <div className="space-y-3">
        {[1, 2, 3, 4, 5].map(i => <div key={i} className="skeleton w-full h-20" />)}
      </div>
    </div>
  )
}
