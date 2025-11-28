'use client';

import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { ArrowLeft, Users, UserX, AlertCircle } from 'lucide-react';
import Link from 'next/link';
import PieChart from '@/components/analytics/PieChart';
import BarChart from '@/components/analytics/BarChart';
import LineChart from '@/components/analytics/LineChart';
import DateRangePicker from '@/components/analytics/DateRangePicker';
import analyticsService from '@/lib/api/analytics';
import {
  UserBehaviorResponse,
  DateRangePreset,
  AnalyticsQuery,
} from '@/types/analytics';

export default function UserBehaviorPage() {
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState<UserBehaviorResponse | null>(null);
  const [query, setQuery] = useState<AnalyticsQuery>({
    preset: DateRangePreset.LAST_30_DAYS,
  });

  useEffect(() => {
    fetchBehavior();
  }, [query]);

  const fetchBehavior = async () => {
    try {
      setLoading(true);
      const response = await analyticsService.getUserBehavior(query);
      setData(response);
    } catch (err) {
    } finally {
      setLoading(false);
    }
  };

  const formatSegmentationData = () => {
    if (!data?.metrics.userSegmentation) return [];

    const { userSegmentation } = data.metrics;
    return [
      { name: 'One-time Users', value: userSegmentation.oneTime, fill: '#3b82f6' },
      { name: 'Occasional Users', value: userSegmentation.occasional, fill: '#10b981' },
      { name: 'Regular Users', value: userSegmentation.regular, fill: '#f59e0b' },
      { name: 'Frequent Users', value: userSegmentation.frequent, fill: '#8b5cf6' },
    ];
  };

  const formatNoShowTrend = () => {
    if (!data?.noShowTrend) return [];

    return data.noShowTrend.map((trend) => ({
      date: new Date(trend.date).toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
      }),
      'No-Shows': trend.noShowCount,
      'Rate (%)': Math.round(trend.noShowRate * 10) / 10,
    }));
  };

  const formatCancellationReasons = () => {
    if (!data?.cancellationReasons) return [];

    return data.cancellationReasons.map((reason) => ({
      reason: reason.reason,
      count: reason.count,
    }));
  };

  if (loading && !data) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100 dark:from-gray-900 dark:to-gray-800 p-8">
        <div className="max-w-7xl mx-auto">
          <div className="animate-pulse space-y-8">
            <div className="h-12 bg-gray-200 dark:bg-gray-700 rounded-lg w-1/3"></div>
            <div className="grid grid-cols-1 gap-6">
              {[...Array(4)].map((_, i) => (
                <div key={i} className="h-96 bg-gray-200 dark:bg-gray-700 rounded-xl"></div>
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100 dark:from-gray-900 dark:to-gray-800 p-8">
      <div className="max-w-7xl mx-auto space-y-8">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
        >
          <Link
            href="/admin/analytics"
            className="inline-flex items-center gap-2 text-blue-600 hover:text-blue-700 mb-4"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to Dashboard
          </Link>
          <h1 className="text-4xl font-bold text-gray-900 dark:text-white mb-2">
            User Behavior Analytics
          </h1>
          <p className="text-gray-600 dark:text-gray-400">
            Understand user patterns and engagement metrics
          </p>
        </motion.div>

        {/* Date Range Filter */}
        <DateRangePicker value={query} onChange={setQuery} />

        {/* User Metrics Summary */}
        {data?.metrics && (
          <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="bg-gradient-to-br from-blue-500/10 to-blue-600/5 border border-blue-500/20 rounded-xl p-6"
            >
              <Users className="w-8 h-8 text-blue-500 mb-3" />
              <p className="text-sm text-gray-600 dark:text-gray-400 mb-1">Total Users</p>
              <p className="text-3xl font-bold text-gray-900 dark:text-white">
                {data.metrics.totalUsers}
              </p>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1 }}
              className="bg-gradient-to-br from-green-500/10 to-green-600/5 border border-green-500/20 rounded-xl p-6"
            >
              <Users className="w-8 h-8 text-green-500 mb-3" />
              <p className="text-sm text-gray-600 dark:text-gray-400 mb-1">Active Users</p>
              <p className="text-3xl font-bold text-gray-900 dark:text-white">
                {data.metrics.activeUsers}
              </p>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2 }}
              className="bg-gradient-to-br from-purple-500/10 to-purple-600/5 border border-purple-500/20 rounded-xl p-6"
            >
              <Users className="w-8 h-8 text-purple-500 mb-3" />
              <p className="text-sm text-gray-600 dark:text-gray-400 mb-1">Repeat Users</p>
              <p className="text-3xl font-bold text-gray-900 dark:text-white">
                {data.metrics.repeatUsers}
              </p>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.3 }}
              className="bg-gradient-to-br from-yellow-500/10 to-yellow-600/5 border border-yellow-500/20 rounded-xl p-6"
            >
              <UserX className="w-8 h-8 text-yellow-500 mb-3" />
              <p className="text-sm text-gray-600 dark:text-gray-400 mb-1">Avg Tokens/User</p>
              <p className="text-3xl font-bold text-gray-900 dark:text-white">
                {data.metrics.averageTokensPerUser}
              </p>
            </motion.div>
          </div>
        )}

        {/* Charts */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* User Segmentation */}
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-white dark:bg-gray-800 rounded-xl p-6 border border-gray-200 dark:border-gray-700"
          >
            <h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
              User Segmentation
            </h2>
            <PieChart
              data={formatSegmentationData()}
              dataKey="value"
              nameKey="name"
              colors={formatSegmentationData().map((d) => d.fill)}
              height={350}
              innerRadius={70}
            />
            <div className="mt-4 grid grid-cols-2 gap-3 text-sm">
              {formatSegmentationData().map((segment) => (
                <div key={segment.name} className="flex items-center gap-2">
                  <div
                    className="w-3 h-3 rounded-full"
                    style={{ backgroundColor: segment.fill }}
                  />
                  <span className="text-gray-700 dark:text-gray-300">
                    {segment.name}: {segment.value}
                  </span>
                </div>
              ))}
            </div>
          </motion.div>

          {/* Cancellation Reasons */}
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-white dark:bg-gray-800 rounded-xl p-6 border border-gray-200 dark:border-gray-700"
          >
            <h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
              Top Cancellation Reasons
            </h2>
            <BarChart
              data={formatCancellationReasons()}
              xKey="reason"
              yKeys={[
                { key: 'count', color: '#ef4444', name: 'Cancellations' },
              ]}
              height={350}
              layout="horizontal"
            />
          </motion.div>

          {/* No-Show Trend */}
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-white dark:bg-gray-800 rounded-xl p-6 border border-gray-200 dark:border-gray-700 lg:col-span-2"
          >
            <h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
              No-Show Trend
            </h2>
            <LineChart
              data={formatNoShowTrend()}
              xKey="date"
              yKeys={[
                { key: 'No-Shows', color: '#ef4444', name: 'No-Show Count' },
                { key: 'Rate (%)', color: '#f59e0b', name: 'No-Show Rate (%)' },
              ]}
              height={350}
            />
          </motion.div>
        </div>

        {/* Top No-Show Users */}
        {data?.metrics.topNoShowUsers && data.metrics.topNoShowUsers.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-white dark:bg-gray-800 rounded-xl p-6 border border-gray-200 dark:border-gray-700"
          >
            <div className="flex items-center gap-3 mb-4">
              <AlertCircle className="w-6 h-6 text-red-500" />
              <h2 className="text-lg font-semibold text-gray-900 dark:text-white">
                Users with High No-Show Rates
              </h2>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gray-50 dark:bg-gray-700">
                  <tr>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                      User ID
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                      Total Tokens
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                      No-Shows
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                      No-Show Rate
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                      Status
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200 dark:divide-gray-700">
                  {data.metrics.topNoShowUsers.map((user, index) => (
                    <tr key={index} className="hover:bg-gray-50 dark:hover:bg-gray-700">
                      <td className="px-4 py-3 text-sm font-mono text-gray-900 dark:text-white">
                        {user.userId.substring(0, 8)}...
                      </td>
                      <td className="px-4 py-3 text-sm text-gray-600 dark:text-gray-400">
                        {user.tokenCount}
                      </td>
                      <td className="px-4 py-3 text-sm text-red-600 font-medium">
                        {user.noShowCount}
                      </td>
                      <td className="px-4 py-3 text-sm">
                        <span
                          className={`px-2 py-1 rounded-full text-xs font-medium ${
                            user.noShowRate <= 10
                              ? 'bg-yellow-100 text-yellow-800'
                              : user.noShowRate <= 25
                              ? 'bg-orange-100 text-orange-800'
                              : 'bg-red-100 text-red-800'
                          }`}
                        >
                          {Math.round(user.noShowRate * 10) / 10}%
                        </span>
                      </td>
                      <td className="px-4 py-3 text-sm">
                        <span
                          className={`px-2 py-1 rounded-full text-xs font-medium ${
                            user.noShowRate > 50
                              ? 'bg-red-100 text-red-800'
                              : 'bg-yellow-100 text-yellow-800'
                          }`}
                        >
                          {user.noShowRate > 50 ? 'Critical' : 'Monitor'}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </motion.div>
        )}

        {/* Abuse Events */}
        {data?.abuseEvents && data.abuseEvents.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-white dark:bg-gray-800 rounded-xl p-6 border border-gray-200 dark:border-gray-700"
          >
            <h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
              Recent Abuse Events
            </h2>
            <div className="space-y-3">
              {data.abuseEvents.map((event, index) => (
                <div
                  key={index}
                  className="flex items-center justify-between p-4 bg-gray-50 dark:bg-gray-700 rounded-lg"
                >
                  <div className="flex items-center gap-3">
                    <div
                      className={`w-2 h-2 rounded-full ${
                        event.severity >= 7
                          ? 'bg-red-500'
                          : event.severity >= 4
                          ? 'bg-yellow-500'
                          : 'bg-blue-500'
                      }`}
                    />
                    <div>
                      <p className="font-medium text-gray-900 dark:text-white">
                        {event.eventType.replace('_', ' ')}
                      </p>
                      <p className="text-xs text-gray-500">
                        {new Date(event.date).toLocaleDateString('en-US', {
                          month: 'short',
                          day: 'numeric',
                          year: 'numeric',
                        })}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-4">
                    <span className="text-sm text-gray-600 dark:text-gray-400">
                      Count: <span className="font-bold">{event.count}</span>
                    </span>
                    <span
                      className={`px-3 py-1 rounded-full text-xs font-medium ${
                        event.severity >= 7
                          ? 'bg-red-100 text-red-800'
                          : event.severity >= 4
                          ? 'bg-yellow-100 text-yellow-800'
                          : 'bg-blue-100 text-blue-800'
                      }`}
                    >
                      Severity: {event.severity}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </motion.div>
        )}

        {/* Insights */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-gradient-to-r from-blue-50 to-purple-50 dark:from-blue-900/20 dark:to-purple-900/20 rounded-xl p-6 border border-blue-200 dark:border-blue-800"
        >
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-3">
            Actionable Insights
          </h3>
          <ul className="space-y-2 text-gray-700 dark:text-gray-300">
            <li className="flex items-start gap-2">
              <span className="text-blue-500 mt-1">•</span>
              <span>Users with high no-show rates may benefit from reminder notifications</span>
            </li>
            <li className="flex items-start gap-2">
              <span className="text-purple-500 mt-1">•</span>
              <span>Track cancellation reasons to improve service quality</span>
            </li>
            <li className="flex items-start gap-2">
              <span className="text-green-500 mt-1">•</span>
              <span>Engage one-time users with incentives to increase retention</span>
            </li>
          </ul>
        </motion.div>
      </div>
    </div>
  );
}
