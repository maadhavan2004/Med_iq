import { Outlet, NavLink, useNavigate, useLocation } from 'react-router-dom'
import {
  LayoutDashboard,
  DollarSign,
  CheckCircle,
  Sparkles,
  TrendingUp,
  Lightbulb,
  Target,
  FileText,
  Bell,
  Users,
  Shield,
  LogOut,
  Menu,
  X,
  Search,
  ChevronRight,
  Globe,
} from 'lucide-react'
import { useState } from 'react'
import { useAuth } from '../hooks/useAuth'

const navItems = [
  { path: '/dashboard', label: 'Dashboard', icon: LayoutDashboard, roles: ['admin', 'pricing_manager', 'sales_user', 'executive'] },
  { path: '/pricing', label: 'Pricing Detail', icon: DollarSign, roles: ['admin', 'pricing_manager', 'finance_controller'] },
  { path: '/deal-approval', label: 'Deal Approval', icon: CheckCircle, roles: ['admin', 'pricing_manager', 'sales_user'] },
  { path: '/recommendations', label: 'Recommendations', icon: Sparkles, roles: ['admin', 'pricing_manager', 'finance_controller'] },
  { path: '/forecasts', label: 'Forecasts', icon: TrendingUp, roles: ['admin', 'pricing_manager', 'finance_controller'] },
  { path: '/pricing-recommendations', label: 'Pricing Recommendations', icon: Lightbulb, roles: ['admin', 'pricing_manager'] },
  { path: '/realised-impact', label: 'Realised Impact', icon: Target, roles: ['admin', 'pricing_manager', 'finance_controller'] },
  { path: '/reports', label: 'Reports', icon: FileText, roles: ['admin', 'pricing_manager', 'sales_user', 'executive', 'finance_controller'] },
  { path: '/notifications', label: 'Notifications', icon: Bell, roles: ['admin', 'pricing_manager', 'sales_user', 'executive', 'finance_controller'] },
  { path: '/market-intelligence', label: 'Market Intelligence', icon: Globe, roles: ['admin', 'pricing_manager', 'sales_user', 'executive', 'finance_controller'] },
  { path: '/users', label: 'User Management', icon: Users, roles: ['admin'] },
  { path: '/audit-logs', label: 'Audit Logs', icon: Shield, roles: ['admin'] },
]

export default function MainLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [searchOpen, setSearchOpen] = useState(false)
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()

  const userRole = user?.role?.toLowerCase().replace(/\s+/g, '_') || 'sales_user'

  const filteredNav = navItems.filter((item) =>
    item.roles.includes(userRole)
  )

  const breadcrumbs = location.pathname
    .split('/')
    .filter(Boolean)
    .map((segment, index, arr) => ({
      label: segment.replace(/-/g, ' ').replace(/\b\w/g, (l) => l.toUpperCase()),
      path: '/' + arr.slice(0, index + 1).join('/'),
    }))

  return (
    <div className="min-h-screen bg-neutral-50 flex">
      <aside
        className={`
          fixed inset-y-0 left-0 z-40 w-64 bg-white border-r border-neutral-200 transform transition-transform duration-200 ease-out
          lg:translate-x-0 lg:static lg:z-auto
          ${sidebarOpen ? 'translate-x-0' : '-translate-x-full'}
        `}
      >
        <div className="h-16 flex items-center justify-between px-4 border-b border-neutral-200">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-blue-600 flex items-center justify-center">
              <DollarSign className="w-5 h-5 text-white" />
            </div>
            <span className="font-semibold text-neutral-900 tracking-tight">MedPrice IQ</span>
          </div>
          <button
            onClick={() => setSidebarOpen(false)}
            className="lg:hidden p-1 rounded-md hover:bg-neutral-100 transition-colors duration-150"
          >
            <X className="w-5 h-5 text-neutral-500" />
          </button>
        </div>

        <nav className="p-2 space-y-0.5 overflow-y-auto h-[calc(100vh-4rem)]">
          {filteredNav.map((item) => {
            const Icon = item.icon
            const isActive = location.pathname === item.path
            return (
              <NavLink
                key={item.path}
                to={item.path}
                onClick={() => setSidebarOpen(false)}
                className={`
                  flex items-center gap-3 px-3 py-2 rounded-md text-sm font-medium transition-colors duration-150
                  ${isActive
                    ? 'bg-blue-50 text-blue-700'
                    : 'text-neutral-600 hover:bg-neutral-100 hover:text-neutral-900'
                  }
                `}
              >
                <Icon className="w-4 h-4" />
                {item.label}
                {isActive && <ChevronRight className="w-3 h-3 ml-auto" />}
              </NavLink>
            )
          })}
        </nav>
      </aside>

      {sidebarOpen && (
        <div
          className="fixed inset-0 bg-black/20 z-30 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      <div className="flex-1 flex flex-col min-w-0">
        <header className="h-16 bg-white border-b border-neutral-200 flex items-center justify-between px-4 lg:px-6">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden p-1.5 -ml-1.5 rounded-md hover:bg-neutral-100 transition-colors duration-150"
            >
              <Menu className="w-5 h-5 text-neutral-500" />
            </button>
            <nav className="hidden sm:flex items-center gap-1 text-sm">
              {breadcrumbs.map((crumb, index) => (
                <div key={crumb.path} className="flex items-center gap-1">
                  {index > 0 && <ChevronRight className="w-3.5 h-3.5 text-neutral-400" />}
                  <span
                    className={`
                      transition-colors duration-150
                      ${index === breadcrumbs.length - 1
                        ? 'text-neutral-900 font-medium'
                        : 'text-neutral-500 hover:text-neutral-700 cursor-pointer'
                      }
                    `}
                    onClick={() => index < breadcrumbs.length - 1 && navigate(crumb.path)}
                  >
                    {crumb.label}
                  </span>
                </div>
              ))}
            </nav>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => setSearchOpen(!searchOpen)}
              className="hidden sm:flex items-center gap-2 px-3 py-1.5 text-sm text-neutral-500 bg-neutral-100 rounded-md hover:bg-neutral-200 transition-colors duration-150"
            >
              <Search className="w-4 h-4" />
              <span>Search</span>
              <kbd className="hidden lg:inline-flex items-center px-1.5 py-0.5 text-xs font-medium text-neutral-400 bg-neutral-200 rounded">⌘K</kbd>
            </button>
            <div className="flex items-center gap-3 pl-2 border-l border-neutral-200">
              <div className="text-right hidden sm:block">
                <div className="text-sm font-medium text-neutral-900">
                  {user?.firstName} {user?.lastName}
                </div>
                <div className="text-xs text-neutral-500 capitalize">{userRole.replace(/_/g, ' ')}</div>
              </div>
              <button
                onClick={logout}
                className="p-1.5 rounded-md hover:bg-neutral-100 text-neutral-500 hover:text-neutral-700 transition-colors duration-150"
                title="Sign out"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          </div>
        </header>

        <main className="flex-1 p-4 lg:p-6 overflow-auto">
          <Outlet />
        </main>
      </div>
    </div>
  )
}
