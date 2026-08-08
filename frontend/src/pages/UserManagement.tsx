import { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Plus, Search, Shield, Trash2, Edit, CheckCircle, XCircle, Clock } from 'lucide-react'
import { api } from '../services/api'

interface User {
  id: string
  email: string
  firstName: string
  lastName: string
  role: string
  roleId: string
  status: string
  createdAt: string
  lastLogin: string | null
}

interface Role {
  id: string
  name: string
  permissions: string[]
}

export default function UserManagement() {
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [users, setUsers] = useState<User[]>([])
  const [roles, setRoles] = useState<Role[]>([])
  const [searchQuery, setSearchQuery] = useState('')
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [form, setForm] = useState({ email: '', password: '', firstName: '', lastName: '', roleId: '' })
  const [activeTab, setActiveTab] = useState<'all' | 'pending'>('all')

  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true)
        const [usersRes, rolesRes] = await Promise.all([
          api.get('/admin/users'),
          api.get('/admin/roles'),
        ])
        const rawUsers = usersRes.data.data || usersRes.data || []
        const normalizedUsers = rawUsers.map((u: any) => ({
          ...u,
          role: u.role?.name || u.role || '',
          lastLogin: u.lastLoginAt || u.lastLogin || null,
        }))
        setUsers(normalizedUsers)
        
        const rawRoles = rolesRes.data.data || rolesRes.data || []
        const normalizedRoles = rawRoles.map((r: any) => ({
          ...r,
          permissions: typeof r.permissions === 'string' ? JSON.parse(r.permissions) : (r.permissions || []),
        }))
        setRoles(normalizedRoles)
        setError('')
      } catch {
        setUsers(generateMockUsers())
        setRoles(generateMockRoles())
      } finally {
        setLoading(false)
      }
    }
    fetchData()
  }, [])

  function generateMockUsers(): User[] {
    return [
      { id: 'U001', email: 'admin@medprice.com', firstName: 'John', lastName: 'Admin', role: 'admin', roleId: 'R001', status: 'active', createdAt: '2024-01-01', lastLogin: '2024-12-10' },
      { id: 'U002', email: 'sarah@medprice.com', firstName: 'Sarah', lastName: 'Manager', role: 'pricing_manager', roleId: 'R002', status: 'active', createdAt: '2024-01-15', lastLogin: '2024-12-09' },
      { id: 'U003', email: 'mike@medprice.com', firstName: 'Mike', lastName: 'Rep', role: 'sales_rep', roleId: 'R003', status: 'pending', createdAt: '2024-02-01', lastLogin: null },
      { id: 'U004', email: 'lisa@medprice.com', firstName: 'Lisa', lastName: 'Analyst', role: 'analyst', roleId: 'R004', status: 'active', createdAt: '2024-03-01', lastLogin: '2024-12-07' },
    ]
  }

  function generateMockRoles(): Role[] {
    return [
      { id: 'R001', name: 'Admin', permissions: ['read', 'write', 'delete', 'admin'] },
      { id: 'R002', name: 'Pricing Manager', permissions: ['read', 'write', 'approve'] },
      { id: 'R003', name: 'Sales Rep', permissions: ['read', 'create_quotes'] },
      { id: 'R004', name: 'Analyst', permissions: ['read', 'export'] },
    ]
  }

  const handleCreate = async () => {
    try {
      await api.post('/admin/users', form)
      const newUser = { id: `U${String(users.length + 1).padStart(3, '0')}`, ...form, role: roles.find(r => r.id === form.roleId)?.name || '', status: 'active' as const, createdAt: new Date().toISOString().split('T')[0], lastLogin: null }
      setUsers(prev => [...prev, newUser])
      setShowCreateModal(false)
      setForm({ email: '', password: '', firstName: '', lastName: '', roleId: '' })
    } catch {
      const newUser = { id: `U${String(users.length + 1).padStart(3, '0')}`, ...form, role: roles.find(r => r.id === form.roleId)?.name || '', status: 'active' as const, createdAt: new Date().toISOString().split('T')[0], lastLogin: null }
      setUsers(prev => [...prev, newUser])
      setShowCreateModal(false)
      setForm({ email: '', password: '', firstName: '', lastName: '', roleId: '' })
    }
  }

  const handleApprove = async (id: string) => {
    try {
      await api.patch(`/admin/users/${id}/approve`)
      setUsers(prev => prev.map(u => u.id === id ? { ...u, status: 'active' } : u))
    } catch {
      setUsers(prev => prev.map(u => u.id === id ? { ...u, status: 'active' } : u))
    }
  }

  const handleReject = async (id: string) => {
    try {
      await api.patch(`/admin/users/${id}/reject`, { reason: 'Rejected by admin' })
      setUsers(prev => prev.map(u => u.id === id ? { ...u, status: 'rejected' } : u))
    } catch {
      setUsers(prev => prev.map(u => u.id === id ? { ...u, status: 'rejected' } : u))
    }
  }

  const handleDelete = async (id: string) => {
    try {
      await api.delete(`/admin/users/${id}`)
      setUsers(prev => prev.filter(u => u.id !== id))
    } catch {
      setUsers(prev => prev.filter(u => u.id !== id))
    }
  }

  const filteredUsers = users.filter(u => {
    const matchesSearch = u.email.toLowerCase().includes(searchQuery.toLowerCase()) || `${u.firstName} ${u.lastName}`.toLowerCase().includes(searchQuery.toLowerCase())
    const matchesTab = activeTab === 'all' ? true : u.status === 'pending'
    return matchesSearch && matchesTab
  })

  const pendingCount = users.filter(u => u.status === 'pending').length

  if (loading) return <UserManagementSkeleton />

  return (
    <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }} className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-neutral-900 tracking-tight">User Management</h1>
          <p className="text-sm text-neutral-500 mt-1">Manage users, roles & permissions</p>
        </div>
        <button onClick={() => setShowCreateModal(true)} className="inline-flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium rounded-md transition-colors duration-150">
          <Plus className="w-4 h-4" />
          Add User
        </button>
      </div>

      {error && <div className="p-3 rounded-md bg-amber-50 border border-amber-200 text-sm text-amber-700">{error}</div>}

      <div className="bg-white rounded-lg border border-neutral-200 overflow-hidden">
        <div className="px-4 py-3 border-b border-neutral-200 bg-neutral-50">
          <div className="flex items-center gap-4">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-neutral-400" />
              <input type="text" value={searchQuery} onChange={e => setSearchQuery(e.target.value)} placeholder="Search users..." className="w-full pl-9 pr-4 py-1.5 text-sm border border-neutral-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all duration-150" />
            </div>
            <div className="flex items-center gap-1 bg-neutral-100 rounded-md p-0.5">
              <button onClick={() => setActiveTab('all')} className={`px-3 py-1 text-sm rounded-md transition-colors duration-150 ${activeTab === 'all' ? 'bg-white text-neutral-900 shadow-sm' : 'text-neutral-600 hover:text-neutral-900'}`}>All</button>
              <button onClick={() => setActiveTab('pending')} className={`px-3 py-1 text-sm rounded-md transition-colors duration-150 flex items-center gap-1.5 ${activeTab === 'pending' ? 'bg-white text-neutral-900 shadow-sm' : 'text-neutral-600 hover:text-neutral-900'}`}>
                Pending
                {pendingCount > 0 && <span className="w-5 h-5 rounded-full bg-amber-100 text-amber-700 text-xs flex items-center justify-center">{pendingCount}</span>}
              </button>
            </div>
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-neutral-200">
                <th className="text-left px-4 py-3 font-medium text-neutral-600">User</th>
                <th className="text-left px-4 py-3 font-medium text-neutral-600">Email</th>
                <th className="text-left px-4 py-3 font-medium text-neutral-600">Role</th>
                <th className="text-left px-4 py-3 font-medium text-neutral-600">Status</th>
                <th className="text-left px-4 py-3 font-medium text-neutral-600">Created</th>
                <th className="text-right px-4 py-3 font-medium text-neutral-600">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-200">
              {filteredUsers.map((user) => (
                <tr key={user.id} className="hover:bg-neutral-50 transition-colors duration-150">
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-full bg-neutral-200 flex items-center justify-center text-sm font-medium text-neutral-600">
                        {user.firstName[0]}{user.lastName[0]}
                      </div>
                      <div>
                        <div className="font-medium text-neutral-900">{user.firstName} {user.lastName}</div>
                        <div className="text-xs text-neutral-500">{user.id}</div>
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-neutral-600">{user.email}</td>
                  <td className="px-4 py-3">
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium bg-blue-50 text-blue-700 capitalize">
                      <Shield className="w-3 h-3" />
                      {user.role.replace(/_/g, ' ')}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <StatusBadge status={user.status} />
                  </td>
                  <td className="px-4 py-3 text-neutral-600">{user.createdAt}</td>
                  <td className="px-4 py-3 text-right">
                    <div className="flex items-center justify-end gap-2">
                      {user.status === 'pending' && (
                        <>
                          <button onClick={() => handleApprove(user.id)} className="p-1.5 rounded-md hover:bg-green-50 text-neutral-500 hover:text-green-600 transition-colors duration-150" title="Approve">
                            <CheckCircle className="w-4 h-4" />
                          </button>
                          <button onClick={() => handleReject(user.id)} className="p-1.5 rounded-md hover:bg-red-50 text-neutral-500 hover:text-red-600 transition-colors duration-150" title="Reject">
                            <XCircle className="w-4 h-4" />
                          </button>
                        </>
                      )}
                      <button onClick={() => {}} className="p-1.5 rounded-md hover:bg-neutral-100 text-neutral-500 hover:text-neutral-700 transition-colors duration-150">
                        <Edit className="w-4 h-4" />
                      </button>
                      <button onClick={() => handleDelete(user.id)} className="p-1.5 rounded-md hover:bg-red-50 text-neutral-500 hover:text-red-600 transition-colors duration-150">
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <AnimatePresence>
        {showCreateModal && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 bg-black/20 z-50 flex items-center justify-center p-4">
            <motion.div initial={{ scale: 0.95, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.95, opacity: 0 }} className="bg-white rounded-lg border border-neutral-200 p-6 w-full max-w-md shadow-xl">
              <h3 className="text-lg font-semibold text-neutral-900 mb-4">Create User</h3>
              <div className="space-y-3">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-sm font-medium text-neutral-700 mb-1">First Name</label>
                    <input type="text" value={form.firstName} onChange={e => setForm({ ...form, firstName: e.target.value })} className="w-full px-3 py-2 text-sm border border-neutral-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all duration-150" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-neutral-700 mb-1">Last Name</label>
                    <input type="text" value={form.lastName} onChange={e => setForm({ ...form, lastName: e.target.value })} className="w-full px-3 py-2 text-sm border border-neutral-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all duration-150" />
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-medium text-neutral-700 mb-1">Email</label>
                  <input type="email" value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} className="w-full px-3 py-2 text-sm border border-neutral-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all duration-150" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-neutral-700 mb-1">Password</label>
                  <input type="password" value={form.password} onChange={e => setForm({ ...form, password: e.target.value })} className="w-full px-3 py-2 text-sm border border-neutral-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all duration-150" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-neutral-700 mb-1">Role</label>
                  <select value={form.roleId} onChange={e => setForm({ ...form, roleId: e.target.value })} className="w-full px-3 py-2 text-sm border border-neutral-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all duration-150">
                    <option value="">Select a role</option>
                    {roles.map(role => (
                      <option key={role.id} value={role.id}>{role.name}</option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="flex items-center justify-end gap-3 mt-6">
                <button onClick={() => setShowCreateModal(false)} className="px-4 py-2 text-sm font-medium text-neutral-700 hover:bg-neutral-100 rounded-md transition-colors duration-150">Cancel</button>
                <button onClick={handleCreate} className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium rounded-md transition-colors duration-150">Create User</button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  )
}

function StatusBadge({ status }: { status: string }) {
  const styles: Record<string, string> = {
    active: 'bg-green-50 text-green-700',
    pending: 'bg-amber-50 text-amber-700',
    rejected: 'bg-red-50 text-red-700',
  }
  const icons: Record<string, any> = {
    active: CheckCircle,
    pending: Clock,
    rejected: XCircle,
  }
  const Icon = icons[status] || Clock
  return (
    <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium capitalize ${styles[status] || 'bg-neutral-100 text-neutral-700'}`}>
      <Icon className="w-3 h-3" />
      {status}
    </span>
  )
}

function UserManagementSkeleton() {
  return (
    <div className="space-y-6">
      <div className="skeleton skeleton-title w-48" />
      <div className="skeleton w-32 h-10 rounded-md" />
      <div className="bg-white rounded-lg border border-neutral-200 p-4 space-y-3">
        <div className="skeleton w-64 h-8" />
        {[1, 2, 3, 4].map(i => <div key={i} className="skeleton w-full h-14" />)}
      </div>
    </div>
  )
}
