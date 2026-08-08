import { Routes, Route, Navigate } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import MainLayout from './layouts/MainLayout'
import Login from './pages/Login'
import Register from './pages/Register'
import Dashboard from './pages/Dashboard'
import PricingDetail from './pages/PricingDetail'
import DealApproval from './pages/DealApproval'
import Recommendations from './pages/Recommendations'
import Forecasts from './pages/Forecasts'
import PricingRecommendations from './pages/PricingRecommendations'
import RealisedImpact from './pages/RealisedImpact'
import Reports from './pages/Reports'
import Notifications from './pages/Notifications'
import UserManagement from './pages/UserManagement'
import AuditLogs from './pages/AuditLogs'
import MarketIntelligence from './pages/MarketIntelligence'
import { useAuth } from './hooks/useAuth'

function ProtectedRoute({ children, roles }: { children: React.ReactNode; roles?: string[] }) {
  const { isAuthenticated, isLoading, user } = useAuth()
  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="w-8 h-8 border-2 border-blue-600 border-t-transparent rounded-full animate-spin" />
      </div>
    )
  }
  if (!isAuthenticated) return <Navigate to="/login" replace />
  const userRole = user?.role?.toLowerCase().replace(/\s+/g, '_') || 'sales_user'
  if (roles && !roles.includes(userRole)) {
    return <Navigate to="/dashboard" replace />
  }
  return <>{children}</>
}

export default function App() {
  const { isAuthenticated } = useAuth()

  return (
    <AnimatePresence mode="wait">
      <Routes>
        <Route
          path="/login"
          element={
            isAuthenticated ? <Navigate to="/dashboard" replace /> : (
              <motion.div
                key="login"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
              >
                <Login />
              </motion.div>
            )
          }
        />
        <Route
          path="/register"
          element={
            isAuthenticated ? <Navigate to="/dashboard" replace /> : (
              <motion.div
                key="register"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
              >
                <Register />
              </motion.div>
            )
          }
        />
        <Route
          path="/"
          element={
            <ProtectedRoute>
              <MainLayout />
            </ProtectedRoute>
          }
        >
          <Route
            path="dashboard"
            element={
              <ProtectedRoute roles={['admin', 'pricing_manager', 'sales_user', 'executive', 'finance_controller']}>
                <PageWrapper><Dashboard /></PageWrapper>
              </ProtectedRoute>
            }
          />
          <Route
            path="pricing"
            element={
              <ProtectedRoute roles={['admin', 'pricing_manager', 'finance_controller']}>
                <PageWrapper><PricingDetail /></PageWrapper>
              </ProtectedRoute>
            }
          />
          <Route
            path="deal-approval"
            element={
              <ProtectedRoute roles={['admin', 'pricing_manager', 'sales_user']}>
                <PageWrapper><DealApproval /></PageWrapper>
              </ProtectedRoute>
            }
          />
          <Route
            path="market-intelligence"
            element={
              <ProtectedRoute roles={['admin', 'pricing_manager', 'sales_user', 'executive', 'finance_controller']}>
                <PageWrapper><MarketIntelligence /></PageWrapper>
              </ProtectedRoute>
            }
          />
          <Route
            path="recommendations"
            element={
              <ProtectedRoute roles={['admin', 'pricing_manager', 'finance_controller']}>
                <PageWrapper><Recommendations /></PageWrapper>
              </ProtectedRoute>
            }
          />
          <Route
            path="forecasts"
            element={
              <ProtectedRoute roles={['admin', 'pricing_manager', 'finance_controller']}>
                <PageWrapper><Forecasts /></PageWrapper>
              </ProtectedRoute>
            }
          />
          <Route
            path="pricing-recommendations"
            element={
              <ProtectedRoute roles={['admin', 'pricing_manager']}>
                <PageWrapper><PricingRecommendations /></PageWrapper>
              </ProtectedRoute>
            }
          />
          <Route
            path="realised-impact"
            element={
              <ProtectedRoute roles={['admin', 'pricing_manager', 'finance_controller']}>
                <PageWrapper><RealisedImpact /></PageWrapper>
              </ProtectedRoute>
            }
          />
          <Route
            path="reports"
            element={
              <ProtectedRoute roles={['admin', 'pricing_manager', 'sales_user', 'executive', 'finance_controller']}>
                <PageWrapper><Reports /></PageWrapper>
              </ProtectedRoute>
            }
          />
          <Route
            path="notifications"
            element={
              <ProtectedRoute roles={['admin', 'pricing_manager', 'sales_user', 'executive', 'finance_controller']}>
                <PageWrapper><Notifications /></PageWrapper>
              </ProtectedRoute>
            }
          />
          <Route
            path="users"
            element={
              <ProtectedRoute roles={['admin']}>
                <PageWrapper><UserManagement /></PageWrapper>
              </ProtectedRoute>
            }
          />
          <Route
            path="audit-logs"
            element={
              <ProtectedRoute roles={['admin']}>
                <PageWrapper><AuditLogs /></PageWrapper>
              </ProtectedRoute>
            }
          />
          <Route index element={<Navigate to="/dashboard" replace />} />
        </Route>
        <Route path="*" element={<Navigate to="/dashboard" replace />} />
      </Routes>
    </AnimatePresence>
  )
}

function PageWrapper({ children }: { children: React.ReactNode }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -8 }}
      transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
      className="max-w-7xl mx-auto w-full"
    >
      {children}
    </motion.div>
  )
}
