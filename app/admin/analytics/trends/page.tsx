'use client';

import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { ArrowLeft, TrendingUp, TrendingDown } from 'lucide-react';
import Link from 'next/link';
import LineChart from '@/components/analytics/LineChart';
import AreaChart from '@/components/analytics/AreaChart';
import DateRangePicker from '@/components/analytics/DateRangePicker';
import analyticsService from '@/lib/api/analytics';
import {
  TrendsResponse,
  DateRangePreset,
  AnalyticsQuery,
} from '@/types/analytics';

export default function TrendsPage() {
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState<TrendsResponse | null>(null);
  const [query, setQuery] = useState<AnalyticsQuery>({
    preset: DateRangePreset.LAST_30_DAYS,
  });

  useEffect(() => {
    fetchTrends();
  }, [query]);

  const fetchTrends = async () => {
    try {
      setLoading(true);
      const response = await analyticsService.getTrends(query);
      setData(response);
    } catch (err) {
    } finally {
      setLoading(false);
    }
  };

  const formatWaitTimeTrends = () => {
    if (!data?.waitTimeTrends) return [];

    return data.waitTimeTrends.map((trend) => ({
      time: new Date(trend.timestamp).toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
      }),
      'Wait Time': Math.round(trend.averageWaitTime * 10) / 10,
      'Tokens': trend.tokenCount,
    }));
  };

  const formatQueueDepthTrends = () => {
    if (!data?.queueDepthTrends) return [];

    return data.queueDepthTrends.map((trend) => ({
      time: new Date(trend.timestamp).toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
      }),
      'Active Tokens': trend.activeTokens,
    }));
  };

  const formatServiceTimeTrends = () => {
    if (!data?.serviceTimeTrends) return [];

    return data.serviceTimeTrends.map((trend) => ({
      time: new Date(trend.timestamp).toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
      }),
      'Service Time': Math.round(trend.averageServiceTime * 10) / 10,
    }));
  };

  const formatCompletionRateTrends = () => {
    if (!data?.completionRateTrends) return [];

    return data.completionRateTrends.map((trend) => ({
      date: new Date(trend.date).toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
      }),
      'Completion Rate': Math.round(trend.completionRate * 10) / 10,
    }));
  };

  if (loading && !data) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100 dark:from-gray-900 dark:to-gray-800 p-8">
        <div className="max-w-7xl mx-auto">
          <div className="animate-pulse space-y-8">
            <div className="h-12 bg-gray-200 dark:bg-gray-700 rounded-lg w-1/3"></div>
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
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
          className="flex items-center justify-between"
        >
          <div>
            <Link
              href="/admin/analytics"
              className="inline-flex items-center gap-2 text-blue-600 hover:text-blue-700 mb-4"
            >
              <ArrowLeft className="w-4 h-4" />
              Back to Dashboard
            </Link>
            <h1 className="text-4xl font-bold text-gray-900 dark:text-white mb-2">
              Queue Trends Analysis
            </h1>
            <p className="text-gray-600 dark:text-gray-400">
              Historical performance and trend analysis
            </p>
          </div>
        </motion.div>

        {/* Date Range Filter */}
        <DateRangePicker value={query} onChange={setQuery} />

        {/* Trend Analysis Cards */}
        {data?.analysis && data.analysis.length > 0 && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {data.analysis.map((analysis, index) => (
              <motion.div
                key={index}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.1 }}
                className="bg-white dark:bg-gray-800 rounded-xl p-6 border border-gray-200 dark:border-gray-700"
              >
                <h3 className="text-sm font-medium text-gray-600 dark:text-gray-400 mb-2">
                  {analysis.metric}
                </h3>
                <div className="flex items-baseline gap-3">
                  <span className="text-3xl font-bold text-gray-900 dark:text-white">
                    {Math.round(analysis.currentValue * 10) / 10}
                  </span>
                  <div
                    className={`flex items-center gap-1 ${
                      analysis.trend === 'up'
                        ? 'text-green-600'
                        : analysis.trend === 'down'
                        ? 'text-red-600'
                        : 'text-gray-600'
                    }`}
                  >
                    {analysis.trend === 'up' ? (
                      <TrendingUp className="w-4 h-4" />
                    ) : analysis.trend === 'down' ? (
                      <TrendingDown className="w-4 h-4" />
                    ) : null}
                    <span className="text-sm font-medium">
                      {Math.abs(Math.round(analysis.changePercentage * 10) / 10)}%
                    </span>
                  </div>
                </div>
                <p className="text-xs text-gray-500 mt-2">
                  Previous: {Math.round(analysis.previousValue * 10) / 10}
                </p>
              </motion.div>
            ))}
          </div>
        )}

        {/* Charts Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Wait Time Trend */}
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-white dark:bg-gray-800 rounded-xl p-6 border border-gray-200 dark:border-gray-700"
          >
            <h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
              Average Wait Time Trend
            </h2>
            <AreaChart
              data={formatWaitTimeTrends()}
              xKey="time"
              yKeys={[
                { key: 'Wait Time', color: '#3b82f6', name: 'Wait Time (min)' },
              ]}
              height={350}
              yAxisLabel="Minutes"
            />
          </motion.div>

          {/* Queue Depth Trend */}
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-white dark:bg-gray-800 rounded-xl p-6 border border-gray-200 dark:border-gray-700"
          >
            <h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
              Queue Depth Over Time
            </h2>
            <AreaChart
              data={formatQueueDepthTrends()}
              xKey="time"
              yKeys={[
                { key: 'Active Tokens', color: '#10b981', name: 'Active Tokens' },
              ]}
              height={350}
              yAxisLabel="Tokens"
            />
          </motion.div>

          {/* Service Time Trend */}
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-white dark:bg-gray-800 rounded-xl p-6 border border-gray-200 dark:border-gray-700"
          >
            <h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
              Average Service Time Trend
            </h2>
            <LineChart
              data={formatServiceTimeTrends()}
              xKey="time"
              yKeys={[
                { key: 'Service Time', color: '#f59e0b', name: 'Service Time (min)' },
              ]}
              height={350}
              yAxisLabel="Minutes"
            />
          </motion.div>

          {/* Completion Rate Trend */}
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-white dark:bg-gray-800 rounded-xl p-6 border border-gray-200 dark:border-gray-700"
          >
            <h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
              Completion Rate Trend
            </h2>
            <LineChart
              data={formatCompletionRateTrends()}
              xKey="date"
              yKeys={[
                { key: 'Completion Rate', color: '#8b5cf6', name: 'Completion Rate (%)' },
              ]}
              height={350}
              yAxisLabel="Percentage"
            />
          </motion.div>
        </div>

        {/* Insights */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-gradient-to-r from-blue-50 to-purple-50 dark:from-blue-900/20 dark:to-purple-900/20 rounded-xl p-6 border border-blue-200 dark:border-blue-800"
        >
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-3">
            Key Insights
          </h3>
          <ul className="space-y-2 text-gray-700 dark:text-gray-300">
            <li className="flex items-start gap-2">
              <span className="text-blue-500 mt-1">•</span>
              <span>Monitor wait time trends to identify patterns and optimize staffing</span>
            </li>
            <li className="flex items-start gap-2">
              <span className="text-purple-500 mt-1">•</span>
              <span>Queue depth indicates demand levels throughout the day</span>
            </li>
            <li className="flex items-start gap-2">
              <span className="text-green-500 mt-1">•</span>
              <span>Higher completion rates indicate better service quality</span>
            </li>
          </ul>
        </motion.div>
      </div>
    </div>
  );
}
