'use client'

export const dynamic = 'force-dynamic';

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { motion, AnimatePresence } from 'framer-motion'
import { adminAPI } from '@/lib/api'
import { AbuseLog, AbuseEventType } from '@/types'
import { formatDateTime } from '@/lib/utils'
import { toast } from 'sonner'
import {
  AlertTriangle,
  ArrowLeft,
  RefreshCw,
  Search,
  Filter,
  Clock,
  User,
  Shield,
  Ban,
  CheckCircle2,
  XCircle,
  Eye,
  Calendar,
  Activity,
  AlertCircle,
  UserX,
  Download,
  TrendingUp,
} from 'lucide-react'

export default function AdminAbusePage() {
  const router = useRouter()
  const [abuseLogs, setAbuseLogs] = useState<AbuseLog[]>([])
  const [loading, setLoading] = useState(true)
  const [searchQuery, setSearchQuery] = useState('')
  const [typeFilter, setTypeFilter] = useState<string>('all')
  const [statusFilter, setStatusFilter] = useState<'all' | 'pending' | 'resolved'>('all')
  const [selectedLog, setSelectedLog] = useState<AbuseLog | null>(null)
  const [showDetailsModal, setShowDetailsModal] = useState(false)

  useEffect(() => {
    const adminToken = localStorage.getItem('adminAccessToken')
    if (!adminToken) {
      router.push('/admin/login')
      return
    }
    fetchAbuseLogs()
  }, [])

  const fetchAbuseLogs = async () => {
    try {
      setLoading(true)
      const response = await adminAPI.getAbuseLogs()
      setAbuseLogs(response.data)
    } catch (error: any) {
      toast.error('Failed to load abuse logs')
      if (error.response?.status === 401) {
        router.push('/admin/login')
      }
    } finally {
      setLoading(false)
    }
  }

  const handleResolve = async (logId: string) => {
    try {
      await adminAPI.resolveAbuseLog(logId)
      toast.success('Report resolved')
      fetchAbuseLogs()
    } catch (error: any) {
      toast.error('Failed to resolve report')
    }
  }

  const handleBanUser = async (userId: string, userName: string) => {
    const reason = prompt(`Ban user "${userName}"? Enter reason:`)
    if (!reason) return

    try {
      await adminAPI.banUser(userId, reason)
      toast.success('User banned successfully')
      fetchAbuseLogs()
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Failed to ban user')
    }
  }

  const handleViewDetails = (log: AbuseLog) => {
    setSelectedLog(log)
    setShowDetailsModal(true)
  }

  const handleExport = () => {
    const csv = [
      ['Date', 'Type', 'User', 'Description', 'Status'].join(','),
      ...filteredLogs.map((log) =>
        [
          formatDateTime(log.createdAt),
          log.eventType,
          log.user?.email || log.user?.phone || 'Unknown',
          log.description?.replace(/,/g, ';') || 'N/A',
          log.resolved ? 'Resolved' : 'Pending',
        ].join(',')
      ),
    ].join('\n')

    const blob = new Blob([csv], { type: 'text/csv' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `abuse-reports-${Date.now()}.csv`
    a.click()
    toast.success('Reports exported successfully')
  }

  const getEventIcon = (type: AbuseEventType) => {
    switch (type) {
      case AbuseEventType.NO_SHOW:
        return <UserX className="w-5 h-5 text-amber-500" />
      case AbuseEventType.PRESENCE_VIOLATION:
        return <AlertTriangle className="w-5 h-5 text-red-500" />
      case AbuseEventType.MULTIPLE_CANCELLATIONS:
        return <XCircle className="w-5 h-5 text-orange-500" />
      case AbuseEventType.SUSPICIOUS_ACTIVITY:
        return <AlertCircle className="w-5 h-5 text-purple-500" />
      case AbuseEventType.RATE_LIMIT_EXCEEDED:
        return <Activity className="w-5 h-5 text-blue-500" />
      default:
        return <Shield className="w-5 h-5 text-gray-500" />
    }
  }

  const getEventColor = (type: AbuseEventType) => {
    switch (type) {
      case AbuseEventType.NO_SHOW:
        return 'bg-amber-50 border-amber-200'
      case AbuseEventType.PRESENCE_VIOLATION:
        return 'bg-red-50 border-red-200'
      case AbuseEventType.MULTIPLE_CANCELLATIONS:
        return 'bg-orange-50 border-orange-200'
      case AbuseEventType.SUSPICIOUS_ACTIVITY:
        return 'bg-purple-50 border-purple-200'
      case AbuseEventType.RATE_LIMIT_EXCEEDED:
        return 'bg-blue-50 border-blue-200'
      default:
        return 'bg-gray-50 border-gray-200'
    }
  }

  const getSeverityBadge = (severity: number) => {
    if (severity >= 8) {
      return <span className="px-2 py-1 rounded-full bg-red-500 text-white text-xs font-bold">Critical</span>
    } else if (severity >= 5) {
      return <span className="px-2 py-1 rounded-full bg-amber-500 text-white text-xs font-bold">High</span>
    } else if (severity >= 3) {
      return <span className="px-2 py-1 rounded-full bg-yellow-500 text-white text-xs font-bold">Medium</span>
    } else {
      return <span className="px-2 py-1 rounded-full bg-blue-500 text-white text-xs font-bold">Low</span>
    }
  }

  const filteredLogs = abuseLogs.filter((log) => {
    const matchesSearch =
      log.user?.email?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      log.user?.phone?.includes(searchQuery) ||
      log.description?.toLowerCase().includes(searchQuery.toLowerCase())

    const matchesType = typeFilter === 'all' || log.eventType === typeFilter

    const matchesStatus =
      statusFilter === 'all' ||
      (statusFilter === 'pending' && !log.resolved) ||
      (statusFilter === 'resolved' && log.resolved)

    return matchesSearch && matchesType && matchesStatus
  })

  const totalReports = abuseLogs.length
  const pendingReports = abuseLogs.filter((l) => !l.resolved).length
  const resolvedReports = abuseLogs.filter((l) => l.resolved).length
  const criticalReports = abuseLogs.filter((l) => l.severity >= 8 && !l.resolved).length

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-slate-50 via-blue-50 to-purple-50">
        <motion.div initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} className="text-center">
          <div className="w-16 h-16 border-4 border-blue-500 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-gray-600 font-medium">Loading abuse reports...</p>
        </motion.div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-purple-50">
      {/* Header */}
      <div className="bg-gradient-to-r from-red-600 via-orange-600 to-amber-600 shadow-xl">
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
                  <AlertTriangle className="w-7 h-7" />
                  Abuse Reports
                </h1>
                <p className="text-red-100 text-sm">Monitor and manage security incidents</p>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <button
                onClick={handleExport}
                className="flex items-center gap-2 bg-white/20 hover:bg-white/30 text-white px-4 py-2 rounded-xl backdrop-blur-lg border border-white/30 transition-all font-semibold"
              >
                <Download className="w-5 h-5" />
                <span className="hidden sm:inline">Export</span>
              </button>

              <button
                onClick={fetchAbuseLogs}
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
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-white rounded-2xl shadow-xl border border-gray-100 p-6"
          >
            <div className="flex items-center justify-between">
              <div>
                <p className="text-gray-600 font-medium mb-1">Total Reports</p>
                <p className="text-4xl font-bold text-gray-900">{totalReports}</p>
              </div>
              <div className="w-16 h-16 bg-gray-100 rounded-xl flex items-center justify-center">
                <Shield className="w-8 h-8 text-gray-600" />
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
                <p className="text-gray-600 font-medium mb-1">Pending</p>
                <p className="text-4xl font-bold text-amber-600">{pendingReports}</p>
              </div>
              <div className="w-16 h-16 bg-amber-100 rounded-xl flex items-center justify-center">
                <Clock className="w-8 h-8 text-amber-600" />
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
                <p className="text-gray-600 font-medium mb-1">Resolved</p>
                <p className="text-4xl font-bold text-green-600">{resolvedReports}</p>
              </div>
              <div className="w-16 h-16 bg-green-100 rounded-xl flex items-center justify-center">
                <CheckCircle2 className="w-8 h-8 text-green-600" />
              </div>
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3 }}
            className="bg-white rounded-2xl shadow-xl border border-gray-100 p-6"
          >
            <div className="flex items-center justify-between">
              <div>
                <p className="text-gray-600 font-medium mb-1">Critical</p>
                <p className="text-4xl font-bold text-red-600">{criticalReports}</p>
              </div>
              <div className="w-16 h-16 bg-red-100 rounded-xl flex items-center justify-center">
                <AlertTriangle className="w-8 h-8 text-red-600 animate-pulse" />
              </div>
            </div>
          </motion.div>
        </div>

        {/* Filters */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4 }}
          className="bg-white rounded-2xl shadow-xl border border-gray-100 p-6 mb-8"
        >
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">Search</label>
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                <input
                  type="text"
                  placeholder="User or description..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-10 pr-4 py-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-red-500 focus:border-transparent transition-all"
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">Event Type</label>
              <select
                value={typeFilter}
                onChange={(e) => setTypeFilter(e.target.value)}
                className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-red-500 focus:border-transparent transition-all"
              >
                <option value="all">All Types</option>
                <option value={AbuseEventType.NO_SHOW}>No Show</option>
                <option value={AbuseEventType.PRESENCE_VIOLATION}>Presence Violation</option>
                <option value={AbuseEventType.MULTIPLE_CANCELLATIONS}>Multiple Cancellations</option>
                <option value={AbuseEventType.SUSPICIOUS_ACTIVITY}>Suspicious Activity</option>
                <option value={AbuseEventType.RATE_LIMIT_EXCEEDED}>Rate Limit Exceeded</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">Status</label>
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value as any)}
                className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-red-500 focus:border-transparent transition-all"
              >
                <option value="all">All Status</option>
                <option value="pending">Pending</option>
                <option value="resolved">Resolved</option>
              </select>
            </div>
          </div>
        </motion.div>

        {/* Reports List */}
        <div className="space-y-4">
          <AnimatePresence>
            {filteredLogs.length === 0 ? (
              <motion.div
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                className="bg-white rounded-2xl shadow-xl border border-gray-100 p-12 text-center"
              >
                <Shield className="w-16 h-16 text-gray-300 mx-auto mb-4" />
                <h3 className="text-xl font-bold text-gray-900 mb-2">No reports found</h3>
                <p className="text-gray-500">
                  {searchQuery || typeFilter !== 'all' || statusFilter !== 'all'
                    ? 'Try adjusting your filters'
                    : 'All clear! No abuse reports to review.'}
                </p>
              </motion.div>
            ) : (
              filteredLogs.map((log, index) => (
                <motion.div
                  key={log.id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.9 }}
                  transition={{ delay: index * 0.03 }}
                  className={`bg-white rounded-2xl shadow-lg border ${getEventColor(log.eventType)} overflow-hidden hover:shadow-xl transition-all ${
                    !log.resolved && log.severity >= 8 ? 'ring-2 ring-red-500 animate-pulse' : ''
                  }`}
                >
                  <div className="p-6">
                    <div className="flex items-start justify-between mb-4">
                      <div className="flex items-start gap-4 flex-1">
                        <div className="w-12 h-12 rounded-xl bg-white flex items-center justify-center shadow-lg">
                          {getEventIcon(log.eventType)}
                        </div>

                        <div className="flex-1">
                          <div className="flex items-center gap-3 mb-2">
                            <h3 className="text-lg font-bold text-gray-900">{log.eventType.replace(/_/g, ' ')}</h3>
                            {getSeverityBadge(log.severity)}
                            {log.resolved ? (
                              <span className="px-2 py-1 rounded-full bg-green-100 text-green-800 text-xs font-bold">
                                Resolved
                              </span>
                            ) : (
                              <span className="px-2 py-1 rounded-full bg-amber-100 text-amber-800 text-xs font-bold">
                                Pending
                              </span>
                            )}
                          </div>

                          <p className="text-gray-700 mb-3">{log.description || 'No description provided'}</p>

                          <div className="grid grid-cols-2 md:grid-cols-3 gap-3 text-sm">
                            <div>
                              <p className="text-gray-500 font-medium">User</p>
                              <p className="text-gray-900 font-semibold">
                                {log.user?.email || log.user?.phone || 'Unknown'}
                              </p>
                            </div>
                            <div>
                              <p className="text-gray-500 font-medium">Severity</p>
                              <p className="text-gray-900 font-semibold">{log.severity}/10</p>
                            </div>
                            <div>
                              <p className="text-gray-500 font-medium">Reported</p>
                              <p className="text-gray-900 font-semibold">{formatDateTime(log.createdAt).split(',')[0]}</p>
                            </div>
                          </div>

                          {log.metadata && (
                            <div className="mt-3 p-3 bg-gray-50 rounded-lg">
                              <p className="text-xs text-gray-600 font-mono">
                                {JSON.stringify(log.metadata).substring(0, 100)}...
                              </p>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Action Buttons */}
                    <div className="flex flex-wrap gap-2 pt-4 border-t border-gray-100">
                      {!log.resolved && (
                        <>
                          <button
                            onClick={() => handleResolve(log.id)}
                            className="flex items-center gap-2 bg-green-500 hover:bg-green-600 text-white px-4 py-2 rounded-lg font-semibold transition-colors"
                          >
                            <CheckCircle2 className="w-4 h-4" />
                            Resolve
                          </button>

                          {log.userId && (
                            <button
                              onClick={() => handleBanUser(log.userId!, log.user?.email || log.user?.phone || 'User')}
                              className="flex items-center gap-2 bg-red-500 hover:bg-red-600 text-white px-4 py-2 rounded-lg font-semibold transition-colors"
                            >
                              <Ban className="w-4 h-4" />
                              Ban User
                            </button>
                          )}
                        </>
                      )}

                      <button
                        onClick={() => handleViewDetails(log)}
                        className="flex items-center gap-2 bg-gray-500 hover:bg-gray-600 text-white px-4 py-2 rounded-lg font-semibold transition-colors ml-auto"
                      >
                        <Eye className="w-4 h-4" />
                        Details
                      </button>
                    </div>
                  </div>
                </motion.div>
              ))
            )}
          </AnimatePresence>
        </div>
      </div>

      {/* Details Modal */}
      <AnimatePresence>
        {showDetailsModal && selectedLog && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
            <motion.div
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.9 }}
              className="bg-white rounded-3xl shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-hidden"
            >
              <div className="bg-gradient-to-r from-red-600 to-orange-600 px-6 py-4 flex items-center justify-between">
                <h2 className="text-2xl font-bold text-white">Abuse Report Details</h2>
                <button
                  onClick={() => setShowDetailsModal(false)}
                  className="w-8 h-8 rounded-lg bg-white/20 hover:bg-white/30 flex items-center justify-center transition-colors"
                >
                  <XCircle className="w-5 h-5 text-white" />
                </button>
              </div>

              <div className="p-6 overflow-y-auto max-h-[calc(90vh-80px)]">
                <div className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <p className="text-sm text-gray-500 font-medium mb-1">Event Type</p>
                      <p className="text-gray-900 font-bold">{selectedLog.eventType.replace(/_/g, ' ')}</p>
                    </div>
                    <div>
                      <p className="text-sm text-gray-500 font-medium mb-1">Severity</p>
                      <div>{getSeverityBadge(selectedLog.severity)}</div>
                    </div>
                    <div>
                      <p className="text-sm text-gray-500 font-medium mb-1">User</p>
                      <p className="text-gray-900 font-semibold">
                        {selectedLog.user?.email || selectedLog.user?.phone || 'Unknown'}
                      </p>
                    </div>
                    <div>
                      <p className="text-sm text-gray-500 font-medium mb-1">Status</p>
                      <p className={`font-bold ${selectedLog.resolved ? 'text-green-600' : 'text-amber-600'}`}>
                        {selectedLog.resolved ? 'Resolved' : 'Pending'}
                      </p>
                    </div>
                    <div className="col-span-2">
                      <p className="text-sm text-gray-500 font-medium mb-1">Reported At</p>
                      <p className="text-gray-900 font-semibold">{formatDateTime(selectedLog.createdAt)}</p>
                    </div>
                  </div>

                  <div>
                    <p className="text-sm text-gray-500 font-medium mb-2">Description</p>
                    <p className="text-gray-900 bg-gray-50 p-4 rounded-lg">
                      {selectedLog.description || 'No description provided'}
                    </p>
                  </div>

                  {selectedLog.metadata && (
                    <div>
                      <p className="text-sm text-gray-500 font-medium mb-2">Metadata</p>
                      <pre className="text-xs bg-gray-900 text-green-400 p-4 rounded-lg overflow-x-auto">
                        {JSON.stringify(selectedLog.metadata, null, 2)}
                      </pre>
                    </div>
                  )}
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  )
}
