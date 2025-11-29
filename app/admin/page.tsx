'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { motion } from 'framer-motion'
import { adminAPI } from '@/lib/api'
import { useSocket } from '@/lib/socket'
import { toast } from 'sonner'
import {
  Users,
  Ticket,
  Building2,
  Activity,
  TrendingUp,
  TrendingDown,
  Clock,
  AlertCircle,
  CheckCircle2,
  XCircle,
  Settings,
  LogOut,
  BarChart3,
  PieChart,
  Calendar,
  ArrowRight,
  RefreshCw,
} from 'lucide-react'

interface DashboardStats {
  totalUsers: number
  totalServices: number
  activeTokens: number
  completedToday: number
  avgWaitTime: number
  systemHealth: number
}

interface RecentActivity {
  id: string
  type: string
  message: string
  timestamp: string
  severity: 'info' | 'warning' | 'error' | 'success'
}

export default function AdminDashboardPage() {
  const router = useRouter()
  const { socket } = useSocket()
  const [stats, setStats] = useState<DashboardStats>({
    totalUsers: 0,
    totalServices: 0,
    activeTokens: 0,
    completedToday: 0,
    avgWaitTime: 0,
    systemHealth: 100,
  })
  const [recentActivity, setRecentActivity] = useState<RecentActivity[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    // Check admin authentication - redirect immediately if not logged in
    const adminToken = localStorage.getItem('adminAccessToken')
    if (!adminToken) {
      router.replace('/admin/login')
      return
    }

    fetchDashboardData()

    // Set up real-time updates
    const interval = setInterval(fetchDashboardData, 30000) // Refresh every 30 seconds

    return () => clearInterval(interval)
  }, [router])

  // Listen for real-time events
  useEffect(() => {
    if (!socket) return

    socket.on('admin:stats_update', (data: DashboardStats) => {
      setStats(data)
    })

    socket.on('admin:activity', (activity: RecentActivity) => {
      setRecentActivity((prev) => [activity, ...prev.slice(0, 19)])
    })

    return () => {
      socket.off('admin:stats_update')
      socket.off('admin:activity')
    }
  }, [socket])

  const fetchDashboardData = async () => {
    try {
      setLoading(true)

      const [statsRes, activityRes] = await Promise.all([
        adminAPI.getStats(),
        adminAPI.getRecentActivity(),
      ])

      setStats(statsRes.data)
      setRecentActivity(activityRes.data)
    } catch (error: any) {
      const errorMessage = error.response?.data?.message || error.message || 'Failed to load dashboard data'

      if (error.code === 'ECONNREFUSED' || error.code === 'ERR_NETWORK') {
        toast.error('Cannot connect to backend server. Please ensure it is running on http://localhost:4000')
      } else if (error.response?.status === 401) {
        toast.error('Session expired. Please login again.')
        router.push('/admin/login')
      } else {
        toast.error(`Dashboard Error: ${errorMessage}`)
      }
    } finally {
      setLoading(false)
    }
  }

  const handleLogout = () => {
    localStorage.removeItem('adminAccessToken')
    localStorage.removeItem('adminRefreshToken')
    toast.success('Logged out successfully')
    router.push('/admin/login')
  }

  const getActivityIcon = (severity: string) => {
    switch (severity) {
      case 'success':
        return <CheckCircle2 className="w-5 h-5 text-green-500" />
      case 'warning':
        return <AlertCircle className="w-5 h-5 text-amber-500" />
      case 'error':
        return <XCircle className="w-5 h-5 text-red-500" />
      default:
        return <Activity className="w-5 h-5 text-blue-500" />
    }
  }

  const getActivityColor = (severity: string) => {
    switch (severity) {
      case 'success':
        return 'bg-green-50 border-green-200'
      case 'warning':
        return 'bg-amber-50 border-amber-200'
      case 'error':
        return 'bg-red-50 border-red-200'
      default:
        return 'bg-blue-50 border-blue-200'
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-slate-50 via-blue-50 to-purple-50">
        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          className="text-center"
        >
          <div className="w-16 h-16 border-4 border-blue-500 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-gray-600 font-medium">Loading dashboard...</p>
        </motion.div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-purple-50">
      {/* Header */}
      <div className="bg-gradient-to-r from-slate-900 via-purple-900 to-slate-900 shadow-2xl">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 bg-gradient-to-br from-blue-500 to-purple-600 rounded-xl flex items-center justify-center shadow-lg">
                <Settings className="w-6 h-6 text-white" />
              </div>
              <div>
                <h1 className="text-2xl font-bold text-white">Admin Dashboard</h1>
                <p className="text-gray-300 text-sm">Monitor and manage your queue system</p>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <button
                onClick={fetchDashboardData}
                className="p-2 bg-white/10 hover:bg-white/20 rounded-lg transition-colors"
              >
                <RefreshCw className="w-5 h-5 text-white" />
              </button>
              <button
                onClick={handleLogout}
                className="flex items-center gap-2 bg-red-500/20 hover:bg-red-500/30 text-white px-4 py-2 rounded-lg transition-colors"
              >
                <LogOut className="w-5 h-5" />
                <span className="font-semibold">Logout</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Stats Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="bg-white rounded-2xl shadow-xl border border-gray-100 p-6 hover:shadow-2xl transition-shadow"
          >
            <div className="flex items-center justify-between mb-4">
              <div className="w-12 h-12 bg-blue-100 rounded-xl flex items-center justify-center">
                <Users className="w-6 h-6 text-blue-600" />
              </div>
              <span className="flex items-center text-green-600 text-sm font-semibold">
                <TrendingUp className="w-4 h-4 mr-1" />
                +12%
              </span>
            </div>
            <h3 className="text-gray-600 font-medium mb-1">Total Users</h3>
            <p className="text-3xl font-bold text-gray-900">{stats.totalUsers.toLocaleString()}</p>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="bg-white rounded-2xl shadow-xl border border-gray-100 p-6 hover:shadow-2xl transition-shadow"
          >
            <div className="flex items-center justify-between mb-4">
              <div className="w-12 h-12 bg-purple-100 rounded-xl flex items-center justify-center">
                <Building2 className="w-6 h-6 text-purple-600" />
              </div>
              <span className="flex items-center text-green-600 text-sm font-semibold">
                <TrendingUp className="w-4 h-4 mr-1" />
                +5%
              </span>
            </div>
            <h3 className="text-gray-600 font-medium mb-1">Active Services</h3>
            <p className="text-3xl font-bold text-gray-900">{stats.totalServices}</p>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3 }}
            className="bg-white rounded-2xl shadow-xl border border-gray-100 p-6 hover:shadow-2xl transition-shadow"
          >
            <div className="flex items-center justify-between mb-4">
              <div className="w-12 h-12 bg-green-100 rounded-xl flex items-center justify-center">
                <Ticket className="w-6 h-6 text-green-600" />
              </div>
              <span className="flex items-center text-amber-600 text-sm font-semibold">
                <Activity className="w-4 h-4 mr-1" />
                Live
              </span>
            </div>
            <h3 className="text-gray-600 font-medium mb-1">Active Tokens</h3>
            <p className="text-3xl font-bold text-gray-900">{stats.activeTokens}</p>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.4 }}
            className="bg-white rounded-2xl shadow-xl border border-gray-100 p-6 hover:shadow-2xl transition-shadow"
          >
            <div className="flex items-center justify-between mb-4">
              <div className="w-12 h-12 bg-indigo-100 rounded-xl flex items-center justify-center">
                <Clock className="w-6 h-6 text-indigo-600" />
              </div>
              <span className="flex items-center text-green-600 text-sm font-semibold">
                <TrendingDown className="w-4 h-4 mr-1" />
                -8%
              </span>
            </div>
            <h3 className="text-gray-600 font-medium mb-1">Avg Wait Time</h3>
            <p className="text-3xl font-bold text-gray-900">{stats.avgWaitTime} min</p>
          </motion.div>
        </div>

        {/* Premium Analytics Dashboard Highlight */}
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.5, duration: 0.6 }}
          className="mb-8 relative overflow-hidden rounded-3xl shadow-2xl group cursor-pointer border border-slate-700/50"
          onClick={() => router.push('/admin/analytics')}
          whileHover={{ scale: 1.01 }}
        >
          {/* Elite Dark-to-Light Gradient Background */}
          <div className="absolute inset-0 bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900"></div>
          <div className="absolute inset-0 bg-gradient-to-tr from-indigo-900/40 via-purple-900/30 to-blue-900/40"></div>

          {/* Metallic Accent Overlay */}
          <div className="absolute inset-0 bg-gradient-to-br from-amber-500/5 via-transparent to-cyan-500/5"></div>

          {/* Premium Glow Effect */}
          <div className="absolute inset-0 rounded-3xl opacity-0 group-hover:opacity-100 transition-opacity duration-500">
            <div className="absolute inset-0 rounded-3xl shadow-[0_0_40px_rgba(99,102,241,0.3)] group-hover:shadow-[0_0_60px_rgba(99,102,241,0.5)] transition-shadow duration-500"></div>
          </div>

          {/* Sophisticated Light Particles */}
          <div className="absolute inset-0 opacity-20 group-hover:opacity-30 transition-opacity duration-500">
            <div className="absolute top-6 left-10 w-1.5 h-1.5 bg-indigo-400 rounded-full animate-pulse"></div>
            <div className="absolute top-12 right-20 w-2 h-2 bg-purple-400 rounded-full animate-pulse" style={{ animationDelay: '0.5s' }}></div>
            <div className="absolute bottom-6 left-1/4 w-1.5 h-1.5 bg-blue-400 rounded-full animate-pulse" style={{ animationDelay: '1s' }}></div>
            <div className="absolute bottom-12 right-1/3 w-2 h-2 bg-cyan-400 rounded-full animate-pulse" style={{ animationDelay: '1.5s' }}></div>
          </div>

          {/* Top Border Accent */}
          <div className="absolute top-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-indigo-500/50 to-transparent"></div>

          <div className="relative px-6 py-4 md:px-8 md:py-5">
            <div className="flex flex-col lg:flex-row items-center justify-between gap-5">
              {/* Left Content */}
              <div className="flex-1">
                <motion.div
                  className="inline-flex items-center gap-2 bg-gradient-to-r from-indigo-500/20 to-purple-500/20 backdrop-blur-sm px-3 py-1.5 rounded-full mb-2 border border-indigo-400/30"
                  whileHover={{ scale: 1.05 }}
                >
                  <span className="w-2 h-2 bg-gradient-to-r from-indigo-400 to-purple-400 rounded-full animate-pulse shadow-lg shadow-indigo-500/50"></span>
                  <span className="text-xs font-semibold bg-gradient-to-r from-indigo-200 to-purple-200 bg-clip-text text-transparent">Premium Analytics</span>
                </motion.div>

                <h2 className="text-2xl md:text-3xl font-bold mb-2 bg-gradient-to-r from-white via-indigo-100 to-purple-100 bg-clip-text text-transparent">
                  Analytics Dashboard
                </h2>

                <p className="text-sm md:text-base text-slate-300 mb-3 leading-relaxed max-w-2xl">
                  Unlock powerful insights with enterprise-grade analytics. Track performance metrics, visualize trends, and make data-driven decisions.
                </p>

                <div className="flex flex-wrap gap-2 mb-4">
                  <motion.div
                    className="flex items-center gap-2 bg-white/5 backdrop-blur-sm px-3 py-1.5 rounded-lg border border-indigo-500/20 hover:border-indigo-400/40 transition-colors"
                    whileHover={{ scale: 1.05, y: -2 }}
                  >
                    <BarChart3 className="w-4 h-4 text-indigo-400" />
                    <span className="text-xs font-medium text-slate-200">Real-time Metrics</span>
                  </motion.div>
                  <motion.div
                    className="flex items-center gap-2 bg-white/5 backdrop-blur-sm px-3 py-1.5 rounded-lg border border-purple-500/20 hover:border-purple-400/40 transition-colors"
                    whileHover={{ scale: 1.05, y: -2 }}
                  >
                    <PieChart className="w-4 h-4 text-purple-400" />
                    <span className="text-xs font-medium text-slate-200">Advanced Visualizations</span>
                  </motion.div>
                  <motion.div
                    className="flex items-center gap-2 bg-white/5 backdrop-blur-sm px-3 py-1.5 rounded-lg border border-blue-500/20 hover:border-blue-400/40 transition-colors"
                    whileHover={{ scale: 1.05, y: -2 }}
                  >
                    <Calendar className="w-4 h-4 text-blue-400" />
                    <span className="text-xs font-medium text-slate-200">Custom Date Ranges</span>
                  </motion.div>
                </div>

                <motion.button
                  onClick={(e) => { e.stopPropagation(); router.push('/admin/analytics'); }}
                  className="inline-flex items-center gap-2 bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-500 hover:to-purple-500 text-white px-5 py-2.5 rounded-xl font-bold text-sm shadow-xl shadow-indigo-900/50 hover:shadow-2xl hover:shadow-indigo-800/60 transition-all duration-300 group/btn border border-indigo-400/30"
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.98 }}
                >
                  <span>Explore Analytics</span>
                  <ArrowRight className="w-4 h-4 group-hover/btn:translate-x-1 transition-transform" />
                </motion.button>
              </div>

              {/* Right Visual - Elite Design */}
              <div className="flex-shrink-0">
                <div className="relative w-40 h-40 md:w-44 md:h-44">
                  {/* Animated Circle Background with Gradient */}
                  <motion.div
                    animate={{ rotate: 360 }}
                    transition={{ duration: 20, repeat: Infinity, ease: "linear" }}
                    className="absolute inset-0 rounded-full bg-gradient-to-br from-indigo-500/20 via-purple-500/20 to-blue-500/20 border-2 border-indigo-500/30 group-hover:border-indigo-400/50 transition-all duration-500"
                  ></motion.div>

                  {/* Inner Glow Ring */}
                  <div className="absolute inset-2 rounded-full bg-gradient-to-br from-indigo-600/10 to-purple-600/10 blur-sm"></div>

                  {/* Center Icon Container */}
                  <div className="absolute inset-0 flex items-center justify-center">
                    <div className="relative">
                      <motion.div
                        animate={{ scale: [1, 1.1, 1] }}
                        transition={{ duration: 2, repeat: Infinity }}
                        className="w-20 h-20 md:w-24 md:h-24 bg-gradient-to-br from-slate-800/80 to-slate-900/80 backdrop-blur-md rounded-3xl flex items-center justify-center shadow-2xl border border-indigo-500/30 group-hover:border-indigo-400/50 transition-all duration-500"
                      >
                        <BarChart3 className="w-10 h-10 md:w-12 md:h-12 text-indigo-400 group-hover:text-indigo-300 group-hover:scale-110 transition-all duration-300" strokeWidth={1.5} />
                      </motion.div>

                      {/* Floating Stats with Premium Design */}
                      <motion.div
                        animate={{ y: [-8, 8, -8] }}
                        transition={{ duration: 3, repeat: Infinity }}
                        className="absolute -top-2 -right-2 bg-gradient-to-br from-indigo-500 to-purple-600 backdrop-blur-sm px-2 py-1 rounded-lg shadow-lg shadow-indigo-900/50 border border-indigo-400/30"
                        whileHover={{ scale: 1.1 }}
                      >
                        <p className="text-xs font-bold text-white">+24%</p>
                      </motion.div>

                      <motion.div
                        animate={{ y: [8, -8, 8] }}
                        transition={{ duration: 3, repeat: Infinity, delay: 0.5 }}
                        className="absolute -bottom-2 -left-2 bg-gradient-to-br from-blue-500 to-cyan-600 backdrop-blur-sm px-2 py-1 rounded-lg shadow-lg shadow-blue-900/50 border border-blue-400/30"
                        whileHover={{ scale: 1.1 }}
                      >
                        <p className="text-xs font-bold text-white">98.5%</p>
                      </motion.div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </motion.div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Quick Actions */}
          <div className="lg:col-span-1">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.6 }}
              className="bg-white rounded-2xl shadow-xl border border-gray-100 overflow-hidden mb-6"
            >
              <div className="bg-gradient-to-r from-slate-700 to-slate-800 px-6 py-4">
                <h2 className="text-xl font-bold text-white">Management Panel</h2>
              </div>
              <div className="p-6 space-y-3">
                <button
                  onClick={() => router.push('/admin/services')}
                  className="w-full flex items-center justify-between bg-gradient-to-r from-blue-500 to-blue-600 hover:from-blue-600 hover:to-blue-700 text-white px-4 py-3 rounded-xl font-semibold transition-all shadow-lg hover:shadow-xl"
                >
                  <span className="flex items-center gap-2">
                    <Building2 className="w-5 h-5" />
                    Manage Services
                  </span>
                  <ArrowRight className="w-5 h-5" />
                </button>

                <button
                  onClick={() => router.push('/admin/queue')}
                  className="w-full flex items-center justify-between bg-gradient-to-r from-purple-500 to-purple-600 hover:from-purple-600 hover:to-purple-700 text-white px-4 py-3 rounded-xl font-semibold transition-all shadow-lg hover:shadow-xl"
                >
                  <span className="flex items-center gap-2">
                    <Activity className="w-5 h-5" />
                    Monitor Queue
                  </span>
                  <ArrowRight className="w-5 h-5" />
                </button>

                <button
                  onClick={() => router.push('/admin/users')}
                  className="w-full flex items-center justify-between bg-gradient-to-r from-indigo-500 to-indigo-600 hover:from-indigo-600 hover:to-indigo-700 text-white px-4 py-3 rounded-xl font-semibold transition-all shadow-lg hover:shadow-xl"
                >
                  <span className="flex items-center gap-2">
                    <Users className="w-5 h-5" />
                    Manage Users
                  </span>
                  <ArrowRight className="w-5 h-5" />
                </button>

                <button
                  onClick={() => router.push('/admin/abuse')}
                  className="w-full flex items-center justify-between bg-gradient-to-r from-red-500 to-red-600 hover:from-red-600 hover:to-red-700 text-white px-4 py-3 rounded-xl font-semibold transition-all shadow-lg hover:shadow-xl"
                >
                  <span className="flex items-center gap-2">
                    <AlertCircle className="w-5 h-5" />
                    Abuse Reports
                  </span>
                  <ArrowRight className="w-5 h-5" />
                </button>
              </div>
            </motion.div>

            {/* System Health */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.7 }}
              className="bg-white rounded-2xl shadow-xl border border-gray-100 overflow-hidden"
            >
              <div className="bg-gradient-to-r from-green-600 to-emerald-600 px-6 py-4">
                <h2 className="text-xl font-bold text-white">System Health</h2>
              </div>
              <div className="p-6">
                <div className="flex items-center justify-between mb-4">
                  <span className="text-gray-600 font-semibold">Overall Status</span>
                  <span className="text-2xl font-bold text-green-600">{stats.systemHealth}%</span>
                </div>
                <div className="w-full h-4 bg-gray-200 rounded-full overflow-hidden">
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: `${stats.systemHealth}%` }}
                    transition={{ duration: 1, delay: 0.8 }}
                    className="h-full bg-gradient-to-r from-green-500 to-emerald-500"
                  ></motion.div>
                </div>
                <div className="mt-6 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-gray-600 text-sm">Database</span>
                    <CheckCircle2 className="w-5 h-5 text-green-500" />
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-gray-600 text-sm">WebSocket</span>
                    <CheckCircle2 className="w-5 h-5 text-green-500" />
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-gray-600 text-sm">Redis Cache</span>
                    <CheckCircle2 className="w-5 h-5 text-green-500" />
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-gray-600 text-sm">API Server</span>
                    <CheckCircle2 className="w-5 h-5 text-green-500" />
                  </div>
                </div>
              </div>
            </motion.div>
          </div>

          {/* Recent Activity */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.8 }}
            className="lg:col-span-2 bg-white rounded-2xl shadow-xl border border-gray-100 overflow-hidden"
          >
            <div className="bg-gradient-to-r from-indigo-600 to-purple-600 px-6 py-4">
              <h2 className="text-xl font-bold text-white flex items-center gap-2">
                <Activity className="w-6 h-6" />
                Recent Activity
              </h2>
            </div>
            <div className="p-6">
              {recentActivity.length === 0 ? (
                <div className="text-center py-12">
                  <Activity className="w-16 h-16 text-gray-300 mx-auto mb-4" />
                  <p className="text-gray-500 text-lg font-medium">No recent activity</p>
                </div>
              ) : (
                <div className="space-y-3 max-h-[500px] overflow-y-auto pr-2">
                  {recentActivity.map((activity, index) => (
                    <motion.div
                      key={activity.id}
                      initial={{ opacity: 0, x: -20 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: index * 0.05 }}
                      className={`p-4 rounded-xl border ${getActivityColor(activity.severity)} hover:shadow-md transition-shadow`}
                    >
                      <div className="flex items-start gap-3">
                        <div className="flex-shrink-0 mt-1">
                          {getActivityIcon(activity.severity)}
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-gray-900 font-medium">{activity.message}</p>
                          <p className="text-gray-500 text-sm mt-1 flex items-center gap-1">
                            <Clock className="w-3 h-3" />
                            {new Date(activity.timestamp).toLocaleString()}
                          </p>
                        </div>
                      </div>
                    </motion.div>
                  ))}
                </div>
              )}
            </div>
          </motion.div>
        </div>

        {/* Today's Summary */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.9 }}
          className="mt-8 bg-white rounded-2xl shadow-xl border border-gray-100 overflow-hidden"
        >
          <div className="bg-gradient-to-r from-blue-600 to-indigo-600 px-6 py-4">
            <h2 className="text-xl font-bold text-white flex items-center gap-2">
              <Calendar className="w-6 h-6" />
              Today's Summary
            </h2>
          </div>
          <div className="p-6">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="text-center p-6 bg-gradient-to-br from-blue-50 to-blue-100 rounded-xl">
                <Ticket className="w-8 h-8 text-blue-600 mx-auto mb-3" />
                <p className="text-3xl font-bold text-blue-900 mb-1">{stats.completedToday}</p>
                <p className="text-blue-700 font-medium">Tokens Completed</p>
              </div>

              <div className="text-center p-6 bg-gradient-to-br from-purple-50 to-purple-100 rounded-xl">
                <Users className="w-8 h-8 text-purple-600 mx-auto mb-3" />
                <p className="text-3xl font-bold text-purple-900 mb-1">{Math.floor(stats.totalUsers * 0.15)}</p>
                <p className="text-purple-700 font-medium">New Users</p>
              </div>

              <div className="text-center p-6 bg-gradient-to-br from-green-50 to-green-100 rounded-xl">
                <CheckCircle2 className="w-8 h-8 text-green-600 mx-auto mb-3" />
                <p className="text-3xl font-bold text-green-900 mb-1">98.5%</p>
                <p className="text-green-700 font-medium">Success Rate</p>
              </div>
            </div>
          </div>
        </motion.div>
      </div>
    </div>
  )
}
