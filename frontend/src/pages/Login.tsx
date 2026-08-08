import { useState } from 'react'
import { motion } from 'framer-motion'
import { DollarSign, User } from 'lucide-react'
import { useAuth } from '../hooks/useAuth'
import { Link } from 'react-router-dom'

interface LoginForm {
  email: string
  password: string
  remember: boolean
}

const DEMO_ACCOUNTS = [
  { email: 'admin@acme.com', password: 'password123', role: 'Admin' },
  { email: 'exec@acme.com', password: 'password123', role: 'Executive' },
  { email: 'finance@acme.com', password: 'password123', role: 'Finance Controller' },
  { email: 'pricing@acme.com', password: 'password123', role: 'Pricing Manager' },
  { email: 'sales@acme.com', password: 'password123', role: 'Sales User' },
]

export default function Login() {
  const [form, setForm] = useState<LoginForm>({ email: '', password: '', remember: false })
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const { login } = useAuth()

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      await login(form.email, form.password, form.remember)
      window.location.href = '/dashboard'
    } catch (err: any) {
      setError(err.response?.data?.message || 'Invalid credentials')
    } finally {
      setLoading(false)
    }
  }

  const handleDemoLogin = async (email: string, password: string) => {
    setError('')
    setLoading(true)
    try {
      await login(email, password, false)
      window.location.href = '/dashboard'
    } catch (err: any) {
      setError(err.response?.data?.message || 'Invalid credentials')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-neutral-50 px-4">
      <motion.div
        initial={{ opacity: 0, y: 12, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
        className="w-full max-w-md"
      >
        <div className="bg-white rounded-xl border border-neutral-200 shadow-sm p-8">
          <div className="text-center mb-8">
            <div className="w-12 h-12 rounded-xl bg-blue-600 flex items-center justify-center mx-auto mb-4">
              <DollarSign className="w-6 h-6 text-white" />
            </div>
            <h1 className="text-2xl font-semibold text-neutral-900 tracking-tight">Welcome back</h1>
            <p className="text-sm text-neutral-500 mt-1">Sign in to MedPrice IQ</p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            {error && (
              <motion.div
                initial={{ opacity: 0, y: -4 }}
                animate={{ opacity: 1, y: 0 }}
                className="p-3 rounded-md bg-red-50 border border-red-200 text-sm text-red-700"
              >
                {error}
              </motion.div>
            )}

            <div>
              <label className="block text-sm font-medium text-neutral-700 mb-1">Email</label>
              <input
                type="email"
                required
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                className="w-full px-3 py-2 rounded-md border border-neutral-300 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-150"
                placeholder="you@company.com"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-neutral-700 mb-1">Password</label>
              <input
                type="password"
                required
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
                className="w-full px-3 py-2 rounded-md border border-neutral-300 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-150"
                placeholder="Enter your password"
              />
            </div>

            <div className="flex items-center justify-between">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.remember}
                  onChange={(e) => setForm({ ...form, remember: e.target.checked })}
                  className="w-4 h-4 rounded border-neutral-300 text-blue-600 focus:ring-blue-500 transition-colors duration-150"
                />
                <span className="text-sm text-neutral-600">Remember me</span>
              </label>
              <button
                type="button"
                className="text-sm text-blue-600 hover:text-blue-700 transition-colors duration-150"
              >
                Forgot password?
              </button>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-2.5 px-4 bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400 text-white text-sm font-medium rounded-md transition-colors duration-150 flex items-center justify-center gap-2"
            >
              {loading ? (
                <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              ) : (
                'Sign in'
              )}
            </button>

            <div className="pt-4">
              <p className="text-xs text-neutral-500 mb-2 text-center">Demo accounts — click to autofill</p>
              <div className="grid grid-cols-2 gap-2">
                {DEMO_ACCOUNTS.map((demo) => (
                  <button
                    key={demo.email}
                    type="button"
                    onClick={() => handleDemoLogin(demo.email, demo.password)}
                    className="flex items-center gap-2 px-3 py-2 text-xs bg-neutral-50 hover:bg-neutral-100 border border-neutral-200 rounded-md transition-colors duration-150"
                  >
                    <User className="w-3.5 h-3.5 text-neutral-500" />
                    <div className="text-left">
                      <div className="font-medium text-neutral-900 truncate">{demo.role}</div>
                      <div className="text-neutral-500 truncate">{demo.email}</div>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          </form>

          <p className="text-center text-xs text-neutral-400 mt-6">
            Don't have an account? <Link to="/register" className="text-blue-600 hover:text-blue-700 transition-colors duration-150">Request access</Link>
          </p>
        </div>
      </motion.div>
    </div>
  )
}
