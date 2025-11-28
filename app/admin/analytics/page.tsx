'use client';

export const dynamic = 'force-dynamic';

import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Activity,
  Clock,
  CheckCircle,
  XCircle,
  Users,
  TrendingUp,
  BarChart3,
  Calendar,
  Download,
  RefreshCw,
  Target,
  Award,
  PieChart,
  ArrowLeft,
} from 'lucide-react';
import KPICard from '@/components/analytics/KPICard';
import EnhancedLineChart from '@/components/analytics/EnhancedLineChart';
import EnhancedPieChart from '@/components/analytics/EnhancedPieChart';
import EnhancedBarChart from '@/components/analytics/EnhancedBarChart';
import DateRangePicker from '@/components/analytics/DateRangePicker';
import analyticsService from '@/lib/api/analytics';
import {
  OverviewResponse,
  DateRangePreset,
  AnalyticsQuery,
} from '@/types/analytics';
import Link from 'next/link';

export default function AnalyticsDashboard() {
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [data, setData] = useState<OverviewResponse | null>(null);
  const [query, setQuery] = useState<AnalyticsQuery>({
    preset: DateRangePreset.LAST_7_DAYS,
  });
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchAnalytics();
  }, [query]);

  const fetchAnalytics = async (isRefresh = false) => {
    try {
      if (isRefresh) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }
      setError(null);

      const response = await analyticsService.getOverview(query);

      setData(response);
    } catch (err: any) {
      let errorMsg = err.response?.data?.message || err.message || 'Failed to load analytics data';

      if (err.code === 'ECONNREFUSED' || err.code === 'ERR_NETWORK') {
        errorMsg = 'Cannot connect to backend server. Please ensure it is running on http://localhost:4000';
      } else if (err.response?.status === 401) {
        errorMsg = 'Authentication failed. Please login again.';
      } else if (err.response?.status === 403) {
        errorMsg = 'Access denied. You do not have permission to view analytics.';
      }

      setError(errorMsg);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const formatChartData = () => {
    if (!data?.recentTrends) return [];

    return data.recentTrends.map((trend) => {
      const date = new Date(trend.timestamp);
      return {
        time: date.toLocaleDateString('en-US', {
          month: 'short',
          day: 'numeric',
          hour: '2-digit',
        }),
        'Wait Time': Math.round(trend.averageWaitTime * 10) / 10,
        'Tokens': trend.tokenCount,
      };
    });
  };

  const formatStatusDistribution = () => {
    if (!data?.statusDistribution) return [];

    const statusColors: { [key: string]: string } = {
      COMPLETED: '#10b981',
      ACTIVE: '#3b82f6',
      CALLED: '#8b5cf6',
      IN_SERVICE: '#f59e0b',
      CANCELLED: '#ef4444',
      NO_SHOW: '#dc2626',
      EXPIRED: '#6b7280',
    };

    return data.statusDistribution.map((status) => ({
      name: status.status.replace('_', ' '),
      value: status.count,
      percentage: status.percentage,
      fill: statusColors[status.status] || '#6b7280',
    }));
  };

  const formatServiceData = () => {
    if (!data?.topServices) return [];

    return data.topServices.map((service) => ({
      name: service.serviceName.substring(0, 20) + (service.serviceName.length > 20 ? '...' : ''),
      'Tokens': service.totalTokens,
      'Completed': service.completedTokens,
      'No-Shows': service.noShowTokens,
    }));
  };

  if (loading && !data) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900 flex items-center justify-center">
        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          className="text-center"
        >
          <motion.div
            animate={{ rotate: 360 }}
            transition={{ duration: 1, repeat: Infinity, ease: 'linear' }}
            className="w-20 h-20 border-4 border-blue-500 border-t-transparent rounded-full mx-auto mb-6"
          />
          <p className="text-white text-lg font-semibold">Loading Analytics...</p>
          <p className="text-gray-400 text-sm mt-2">Preparing your enterprise dashboard</p>
        </motion.div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900 p-8">
        <div className="max-w-7xl mx-auto">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-red-500/20 backdrop-blur-md border border-red-500/30 rounded-2xl p-8 text-center"
          >
            <XCircle className="w-16 h-16 text-red-400 mx-auto mb-4" />
            <p className="text-red-200 font-medium text-lg mb-4">{error}</p>
            <button
              onClick={() => fetchAnalytics()}
              className="px-6 py-3 bg-red-600 hover:bg-red-700 text-white rounded-xl transition-colors font-semibold"
            >
              Retry Loading
            </button>
          </motion.div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900">
      {/* Animated Background */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none">
        <div className="absolute -top-40 -right-40 w-80 h-80 bg-purple-500 rounded-full mix-blend-multiply filter blur-3xl opacity-10 animate-pulse" />
        <div className="absolute top-40 -left-40 w-80 h-80 bg-blue-500 rounded-full mix-blend-multiply filter blur-3xl opacity-10 animate-pulse" style={{ animationDelay: '2s' }} />
        <div className="absolute -bottom-40 right-40 w-80 h-80 bg-pink-500 rounded-full mix-blend-multiply filter blur-3xl opacity-10 animate-pulse" style={{ animationDelay: '4s' }} />
      </div>

      <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
        {/* Elite Header */}
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-6"
        >
          <div>
            <button
              onClick={() => window.location.href = '/admin'}
              className="mb-4 flex items-center gap-2 text-gray-400 hover:text-white transition-colors"
            >
              <ArrowLeft className="w-4 h-4" />
              Back to Admin
            </button>
            <div className="flex items-center gap-3 mb-3">
              <div className="w-12 h-12 bg-gradient-to-br from-blue-500 to-purple-600 rounded-xl flex items-center justify-center shadow-2xl">
                <PieChart className="w-6 h-6 text-white" />
              </div>
              <div>
                <h1 className="text-4xl font-bold bg-gradient-to-r from-blue-400 via-purple-400 to-pink-400 bg-clip-text text-transparent">
                  Analytics Dashboard
                </h1>
                <p className="text-gray-400 text-sm mt-1">Enterprise-grade insights powered by AI</p>
              </div>
            </div>
          </div>

          <div className="flex gap-3">
            <motion.button
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              onClick={() => fetchAnalytics(true)}
              disabled={refreshing}
              className="px-4 py-2 bg-white/10 hover:bg-white/20 backdrop-blur-md border border-white/20 text-white rounded-xl transition-colors flex items-center gap-2 disabled:opacity-50"
            >
              <RefreshCw className={`w-4 h-4 ${refreshing ? 'animate-spin' : ''}`} />
              {refreshing ? 'Refreshing...' : 'Refresh'}
            </motion.button>
            <motion.button
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              className="px-4 py-2 bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 text-white rounded-xl transition-all flex items-center gap-2 shadow-lg"
            >
              <Download className="w-4 h-4" />
              Export Report
            </motion.button>
          </div>
        </motion.div>

        {/* Date Range Filter with Glass Effect */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
        >
          <div className="bg-white/5 backdrop-blur-md border border-white/10 rounded-2xl p-1">
            <DateRangePicker value={query} onChange={setQuery} />
          </div>
        </motion.div>

        {/* Quick Links - Elite Style */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          {[
            { href: '/admin/analytics/trends', icon: TrendingUp, title: 'Trends', desc: 'Historical analysis', gradient: 'from-blue-500 to-cyan-500' },
            { href: '/admin/analytics/peak-hours', icon: Clock, title: 'Peak Hours', desc: 'Busy periods', gradient: 'from-purple-500 to-pink-500' },
            { href: '/admin/analytics/performance', icon: Award, title: 'Performance', desc: 'Service metrics', gradient: 'from-green-500 to-emerald-500' },
            { href: '/admin/analytics/behavior', icon: Users, title: 'Behavior', desc: 'User patterns', gradient: 'from-yellow-500 to-orange-500' },
          ].map((link, index) => (
            <Link key={index} href={link.href}>
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.2 + index * 0.05 }}
                whileHover={{ scale: 1.05, y: -5 }}
                className={`relative overflow-hidden p-6 bg-gradient-to-br ${link.gradient} rounded-2xl cursor-pointer group shadow-2xl`}
              >
                <div className="absolute inset-0 bg-black/20 group-hover:bg-black/10 transition-colors" />
                <div className="relative z-10">
                  <link.icon className="w-10 h-10 text-white mb-3" />
                  <h3 className="text-white font-bold text-lg mb-1">{link.title}</h3>
                  <p className="text-white/80 text-sm">{link.desc}</p>
                </div>
              </motion.div>
            </Link>
          ))}
        </div>

        {/* KPI Cards - Enhanced */}
        {data?.metrics && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            <KPICard metric={data.metrics.activeQueueDepth} icon={Activity} colorScheme="blue" />
            <KPICard metric={data.metrics.averageWaitTime} icon={Clock} colorScheme="purple" />
            <KPICard metric={data.metrics.serviceLevel} icon={Target} colorScheme="green" />
            <KPICard metric={data.metrics.completionRate} icon={CheckCircle} colorScheme="green" />
            <KPICard metric={data.metrics.noShowRate} icon={XCircle} colorScheme="red" />
            <KPICard metric={data.metrics.averageServiceTime} icon={Clock} colorScheme="yellow" />
            <KPICard metric={data.metrics.tokensToday} icon={BarChart3} colorScheme="blue" />
            <KPICard metric={data.metrics.totalUsers} icon={Users} colorScheme="purple" />
          </div>
        )}

        {/* Charts Grid - Elite Glass Morphism */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Wait Time Trend */}
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 0.3 }}
            className="bg-white/5 backdrop-blur-md border border-white/10 rounded-2xl p-6 shadow-2xl"
          >
            <div className="flex items-center justify-between mb-6">
              <div>
                <h2 className="text-xl font-bold text-white flex items-center gap-2">
                  <Activity className="w-5 h-5 text-yellow-400" />
                  Wait Time Analysis
                </h2>
                <p className="text-gray-400 text-sm mt-1">Last 24 hours performance</p>
              </div>
            </div>
            <EnhancedLineChart
              data={formatChartData()}
              xKey="time"
              yKeys={[
                { key: 'Wait Time', color: '#3b82f6', name: 'Avg Wait Time (min)', gradient: true },
              ]}
              height={320}
              showGradient={true}
            />
          </motion.div>

          {/* Status Distribution */}
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 0.4 }}
            className="bg-white/5 backdrop-blur-md border border-white/10 rounded-2xl p-6 shadow-2xl"
          >
            <div className="flex items-center justify-between mb-6">
              <div>
                <h2 className="text-xl font-bold text-white flex items-center gap-2">
                  <BarChart3 className="w-5 h-5 text-purple-400" />
                  Token Distribution
                </h2>
                <p className="text-gray-400 text-sm mt-1">Status breakdown</p>
              </div>
            </div>
            <EnhancedPieChart
              data={formatStatusDistribution()}
              dataKey="value"
              nameKey="name"
              colors={formatStatusDistribution().map((d) => d.fill)}
              height={320}
              innerRadius={80}
              animate={true}
            />
          </motion.div>

          {/* Service Comparison */}
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 0.5 }}
            className="bg-white/5 backdrop-blur-md border border-white/10 rounded-2xl p-6 shadow-2xl lg:col-span-2"
          >
            <div className="flex items-center justify-between mb-6">
              <div>
                <h2 className="text-xl font-bold text-white flex items-center gap-2">
                  <Award className="w-5 h-5 text-green-400" />
                  Service Performance Comparison
                </h2>
                <p className="text-gray-400 text-sm mt-1">Top services by volume</p>
              </div>
            </div>
            <EnhancedBarChart
              data={formatServiceData()}
              xKey="name"
              yKeys={[
                { key: 'Tokens', color: '#3b82f6', name: 'Total Tokens' },
                { key: 'Completed', color: '#10b981', name: 'Completed' },
                { key: 'No-Shows', color: '#ef4444', name: 'No-Shows' },
              ]}
              height={350}
              showValues={false}
              stackedBars={false}
            />
          </motion.div>
        </div>

        {/* Footer */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.6 }}
          className="text-center text-sm text-gray-400 pt-8 border-t border-white/10"
        >
          <div className="flex items-center justify-center gap-2">
            <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse" />
            <span>Last updated: {data?.timestamp ? new Date(data.timestamp).toLocaleString() : 'N/A'}</span>
          </div>
          <p className="mt-2 text-xs">Enterprise Analytics Platform v1.0 - Powered by AI</p>
        </motion.div>
      </div>
    </div>
  );
}
