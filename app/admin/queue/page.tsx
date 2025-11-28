'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { motion, AnimatePresence } from 'framer-motion'
import { adminAPI, tokensAPI } from '@/lib/api'
import { useSocket } from '@/lib/socket'
import { Token, Service } from '@/types'
import { formatDateTime, formatDuration, getStatusColor, getStatusBadge } from '@/lib/utils'
import { toast } from 'sonner'
import {
  Activity,
  ArrowLeft,
  RefreshCw,
  Users,
  Clock,
  CheckCircle2,
  XCircle,
  PlayCircle,
  PauseCircle,
  SkipForward,
  Bell,
  AlertTriangle,
  Filter,
  Search,
  Eye,
  Edit2,
  Trash2,
  MessageSquare,
  MapPin,
  Ticket,
} from 'lucide-react'

export default function AdminQueuePage() {
  const router = useRouter()
  const { socket } = useSocket()
  const [services, setServices] = useState<Service[]>([])
  const [selectedService, setSelectedService] = useState<string>('all')
  const [tokens, setTokens] = useState<Token[]>([])
  const [loading, setLoading] = useState(true)
  const [viewMode, setViewMode] = useState<'active' | 'completed' | 'no-show'>('active')
  const [searchQuery, setSearchQuery] = useState('')
  const [autoRefresh, setAutoRefresh] = useState(true)

  useEffect(() => {
    const adminToken = localStorage.getItem('adminAccessToken')
    if (!adminToken) {
      router.push('/admin/login')
      return
    }

    fetchData(true)

    // Auto-refresh every 10 seconds
    const interval = autoRefresh ? setInterval(fetchData, 10000) : null

    return () => {
      if (interval) clearInterval(interval)
    }
  }, [autoRefresh, selectedService, viewMode])

  // Listen for real-time updates
  useEffect(() => {
    if (!socket) return

    socket.on('queue:update', () => {
      fetchData()
    })

    socket.on('token:update', (data: any) => {
      setTokens((prev) =>
        prev.map((t) => (t.id === data.token.id ? data.token : t))
      )
    })

    return () => {
      socket.off('queue:update')
      socket.off('token:update')
    }
  }, [socket])

  const fetchData = async (isInitialLoad = false) => {
    try {
      if (isInitialLoad) setLoading(true)
      const [servicesRes, tokensRes] = await Promise.all([
        adminAPI.getServices(),
        adminAPI.getTokens({
          serviceId: selectedService !== 'all' ? selectedService : undefined,
          group: viewMode
        }),
      ])

      setServices(servicesRes.data)
      setTokens(tokensRes.data)
    } catch (error: any) {
      toast.error('Failed to load queue data')
      if (error.response?.status === 401) {
        router.push('/admin/login')
      }
    } finally {
      setLoading(false)
    }
  }

  const handleCallNext = async (serviceId: string) => {
    try {
      await adminAPI.callNextToken(serviceId)
      toast.success('Next token called')
      fetchData()
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Failed to call next token')
    }
  }

  const handleServeToken = async (tokenId: string) => {
    try {
      await adminAPI.serveToken(tokenId)
      toast.success('Token marked as served')
      fetchData()
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Failed to serve token')
    }
  }

  const handleCompleteToken = async (tokenId: string) => {
    try {
      await adminAPI.completeToken(tokenId)
      toast.success('Token completed')
      fetchData()
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Failed to complete token')
    }
  }

  const handleCancelToken = async (tokenId: string, tokenNumber: string) => {
    const reason = prompt(`Cancel token ${tokenNumber}. Enter reason:`)
    if (!reason) return

    try {
      await adminAPI.cancelToken(tokenId, reason)
      toast.success('Token cancelled by admin')
      fetchData()
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Failed to cancel token')
    }
  }

  const handleNotifyUser = async (tokenId: string, tokenNumber: string) => {
    const message = prompt(`Send notification to ${tokenNumber}:`)
    if (!message) return

    try {
      await adminAPI.notifyUser(tokenId, message)
      toast.success('Notification sent successfully')
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Failed to send notification')
    }
  }

  const filteredTokens = tokens.filter((token) => {
    const matchesSearch =
      token.tokenNumber.toLowerCase().includes(searchQuery.toLowerCase()) ||
      token.user?.email?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      token.user?.phone?.toLowerCase().includes(searchQuery.toLowerCase())

    // Status filtering is now handled by server via viewMode
    // We only filter by search query locally
    return matchesSearch
  })

  const activeTokens = tokens.filter((t) => t.status === 'ACTIVE').length
  const calledTokens = tokens.filter((t) => t.status === 'CALLED').length
  const inServiceTokens = tokens.filter((t) => t.status === 'IN_SERVICE').length

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-slate-50 via-blue-50 to-purple-50">
        <motion.div initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} className="text-center">
          <div className="w-16 h-16 border-4 border-blue-500 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-gray-600 font-medium">Loading queue monitor...</p>
        </motion.div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-purple-50">
      {/* Header */}
      <div className="bg-gradient-to-r from-purple-600 via-indigo-600 to-blue-600 shadow-xl">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <button
                onClick={() => router.push('/admin')}
                className="w-10 h-10 rounded-lg bg-white/20 hover:bg-white/30 flex items-center justify-center transition-colors backdrop-blur-lg"
              >
                <ArrowLeft className="w-5 h-5 text-white" />
              </button>
              <div>
                <h1 className="text-2xl font-bold text-white flex items-center gap-2">
                  <Activity className="w-7 h-7" />
                  Live Queue Monitor
                </h1>
                <p className="text-blue-100 text-sm">Real-time queue tracking and control</p>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <button
                onClick={() => setAutoRefresh(!autoRefresh)}
                className={`flex items-center gap-2 px-4 py-2 rounded-xl font-semibold transition-all backdrop-blur-lg ${autoRefresh
                  ? 'bg-green-500/20 text-white border border-green-300/30'
                  : 'bg-white/20 text-white border border-white/30'
                  }`}
              >
                {autoRefresh ? <PlayCircle className="w-5 h-5" /> : <PauseCircle className="w-5 h-5" />}
                <span className="hidden sm:inline">{autoRefresh ? 'Live' : 'Paused'}</span>
              </button>

              <button
                onClick={() => fetchData()}
                className="p-2 bg-white/20 hover:bg-white/30 rounded-lg transition-colors backdrop-blur-lg"
              >
                <RefreshCw className={`w-5 h-5 text-white ${loading ? 'animate-spin' : ''}`} />
              </button>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-white rounded-2xl shadow-xl border border-gray-100 p-6"
          >
            <div className="flex items-center justify-between">
              <div>
                <p className="text-gray-600 font-medium mb-1">Active in Queue</p>
                <p className="text-4xl font-bold text-green-600">{activeTokens}</p>
              </div>
              <div className="w-16 h-16 bg-green-100 rounded-xl flex items-center justify-center">
                <Users className="w-8 h-8 text-green-600" />
              </div>
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="bg-white rounded-2xl shadow-xl border border-gray-100 p-6"
          >
            <div className="flex items-center justify-between">
              <div>
                <p className="text-gray-600 font-medium mb-1">Called</p>
                <p className="text-4xl font-bold text-amber-600">{calledTokens}</p>
              </div>
              <div className="w-16 h-16 bg-amber-100 rounded-xl flex items-center justify-center">
                <Bell className="w-8 h-8 text-amber-600 animate-pulse" />
              </div>
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="bg-white rounded-2xl shadow-xl border border-gray-100 p-6"
          >
            <div className="flex items-center justify-between">
              <div>
                <p className="text-gray-600 font-medium mb-1">In Service</p>
                <p className="text-4xl font-bold text-blue-600">{inServiceTokens}</p>
              </div>
              <div className="w-16 h-16 bg-blue-100 rounded-xl flex items-center justify-center">
                <Activity className="w-8 h-8 text-blue-600" />
              </div>
            </div>
          </motion.div>
        </div>

        {/* View Mode Folders (Tabs) */}
        <div className="flex items-center gap-4 mb-6">
          <button
            onClick={() => setViewMode('active')}
            className={`flex items-center gap-2 px-6 py-3 rounded-xl font-bold transition-all ${viewMode === 'active'
              ? 'bg-blue-600 text-white shadow-lg scale-105'
              : 'bg-white text-gray-600 hover:bg-gray-50'
              }`}
          >
            <Activity className="w-5 h-5" />
            Active Queue
          </button>
          <button
            onClick={() => setViewMode('completed')}
            className={`flex items-center gap-2 px-6 py-3 rounded-xl font-bold transition-all ${viewMode === 'completed'
              ? 'bg-green-600 text-white shadow-lg scale-105'
              : 'bg-white text-gray-600 hover:bg-gray-50'
              }`}
          >
            <CheckCircle2 className="w-5 h-5" />
            Completed
          </button>
          <button
            onClick={() => setViewMode('no-show')}
            className={`flex items-center gap-2 px-6 py-3 rounded-xl font-bold transition-all ${viewMode === 'no-show'
              ? 'bg-red-600 text-white shadow-lg scale-105'
              : 'bg-white text-gray-600 hover:bg-gray-50'
              }`}
          >
            <XCircle className="w-5 h-5" />
            No Show / Cancelled
          </button>
        </div>

        {/* Filters and Search */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
          className="bg-white rounded-2xl shadow-xl border border-gray-100 p-6 mb-8"
        >
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">Service</label>
              <select
                value={selectedService}
                onChange={(e) => setSelectedService(e.target.value)}
                className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-purple-500 focus:border-transparent transition-all"
              >
                <option value="all">All Services</option>
                {services.map((service) => (
                  <option key={service.id} value={service.id}>
                    {service.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">Search</label>
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                <input
                  type="text"
                  placeholder="Token number or user..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-10 pr-4 py-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-purple-500 focus:border-transparent transition-all"
                />
              </div>
            </div>
          </div>
        </motion.div>

        {/* Tokens List */}
        <div className="space-y-4">
          <AnimatePresence>
            {filteredTokens.length === 0 ? (
              <motion.div
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                className="bg-white rounded-2xl shadow-xl border border-gray-100 p-12 text-center"
              >
                <Ticket className="w-16 h-16 text-gray-300 mx-auto mb-4" />
                <h3 className="text-xl font-bold text-gray-900 mb-2">No tokens found</h3>
                <p className="text-gray-500">Try adjusting your filters</p>
              </motion.div>
            ) : (
              filteredTokens.map((token, index) => (
                <motion.div
                  key={token.id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.9 }}
                  transition={{ delay: index * 0.03 }}
                  className={`bg-white rounded-2xl shadow-lg border-l-4 ${token.status === 'CALLED' ? 'border-amber-500 animate-pulse' : 'border-blue-500'
                    } overflow-hidden hover:shadow-xl transition-all`}
                >
                  <div className="p-6">
                    <div className="flex items-start justify-between mb-4">
                      <div className="flex items-start gap-4 flex-1">
                        <div className="w-16 h-16 bg-gradient-to-br from-blue-500 to-purple-500 rounded-xl flex items-center justify-center text-white font-bold text-xl shadow-lg">
                          {token.tokenNumber.slice(0, 3)}
                        </div>

                        <div className="flex-1">
                          <div className="flex items-center gap-3 mb-2">
                            <h3 className="text-2xl font-bold text-gray-900">{token.tokenNumber}</h3>
                            <span className={`px-3 py-1 rounded-full text-xs font-bold ${getStatusColor(token.status)}`}>
                              {token.status}
                            </span>
                          </div>

                          <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-sm">
                            <div>
                              <p className="text-gray-500 font-medium">Service</p>
                              <p className="text-gray-900 font-semibold">{token.service?.name}</p>
                            </div>
                            <div>
                              <p className="text-gray-500 font-medium">Position</p>
                              <p className="text-gray-900 font-semibold">#{token.queuePosition}</p>
                            </div>
                            <div>
                              <p className="text-gray-500 font-medium">Wait Time</p>
                              <p className="text-purple-600 font-semibold">
                                {token.estimatedWaitTime ? formatDuration(token.estimatedWaitTime * 60) : 'N/A'}
                              </p>
                            </div>
                            <div>
                              <p className="text-gray-500 font-medium">Created</p>
                              <p className="text-gray-900 font-semibold">{formatDateTime(token.createdAt).split(',')[1]}</p>
                            </div>
                          </div>

                          {token.user && (
                            <div className="mt-3 flex items-center gap-2 text-sm text-gray-600">
                              <Users className="w-4 h-4" />
                              <span>{token.user.email || token.user.phone}</span>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Action Buttons */}
                    <div className="flex flex-wrap gap-2 pt-4 border-t border-gray-100">
                      {token.status === 'ACTIVE' && (
                        <button
                          onClick={() => handleCallNext(token.serviceId)}
                          className="flex items-center gap-2 bg-amber-500 hover:bg-amber-600 text-white px-4 py-2 rounded-lg font-semibold transition-colors"
                        >
                          <Bell className="w-4 h-4" />
                          Call
                        </button>
                      )}

                      {token.status === 'CALLED' && (
                        <button
                          onClick={() => handleServeToken(token.id)}
                          className="flex items-center gap-2 bg-blue-500 hover:bg-blue-600 text-white px-4 py-2 rounded-lg font-semibold transition-colors"
                        >
                          <PlayCircle className="w-4 h-4" />
                          Start Service
                        </button>
                      )}

                      {token.status === 'IN_SERVICE' && (
                        <button
                          onClick={() => handleCompleteToken(token.id)}
                          className="flex items-center gap-2 bg-green-500 hover:bg-green-600 text-white px-4 py-2 rounded-lg font-semibold transition-colors"
                        >
                          <CheckCircle2 className="w-4 h-4" />
                          Complete
                        </button>
                      )}

                      {['ACTIVE', 'CALLED', 'IN_SERVICE'].includes(token.status) && (
                        <>
                          <button
                            onClick={() => handleNotifyUser(token.id, token.tokenNumber)}
                            className="flex items-center gap-2 bg-purple-500 hover:bg-purple-600 text-white px-4 py-2 rounded-lg font-semibold transition-colors"
                          >
                            <MessageSquare className="w-4 h-4" />
                            Notify
                          </button>

                          <button
                            onClick={() => handleCancelToken(token.id, token.tokenNumber)}
                            className="flex items-center gap-2 bg-red-500 hover:bg-red-600 text-white px-4 py-2 rounded-lg font-semibold transition-colors"
                          >
                            <XCircle className="w-4 h-4" />
                            Cancel
                          </button>
                        </>
                      )}

                      <button
                        onClick={() => router.push(`/token/${token.id}`)}
                        className="flex items-center gap-2 bg-gray-500 hover:bg-gray-600 text-white px-4 py-2 rounded-lg font-semibold transition-colors ml-auto"
                      >
                        <Eye className="w-4 h-4" />
                        View
                      </button>
                    </div>
                  </div>
                </motion.div>
              ))
            )}
          </AnimatePresence>
        </div>
      </div>
    </div>
  )
}
