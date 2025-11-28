'use client';

import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { ArrowLeft, Clock, AlertTriangle } from 'lucide-react';
import Link from 'next/link';
import BarChart from '@/components/analytics/BarChart';
import LineChart from '@/components/analytics/LineChart';
import DateRangePicker from '@/components/analytics/DateRangePicker';
import analyticsService from '@/lib/api/analytics';
import {
  PeakHoursResponse,
  DateRangePreset,
  AnalyticsQuery,
} from '@/types/analytics';

export default function PeakHoursPage() {
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState<PeakHoursResponse | null>(null);
  const [query, setQuery] = useState<AnalyticsQuery>({
    preset: DateRangePreset.LAST_30_DAYS,
  });

  useEffect(() => {
    fetchPeakHours();
  }, [query]);

  const fetchPeakHours = async () => {
    try {
      setLoading(true);
      const response = await analyticsService.getPeakHours(query);
      setData(response);
    } catch (err) {
    } finally {
      setLoading(false);
    }
  };

  const formatHourlyData = () => {
    if (!data?.hourlyDistribution) return [];

    return data.hourlyDistribution.map((hour) => ({
      hour: `${hour.hour}:00`,
      'Tokens': hour.tokenCount,
      'Avg Wait (min)': Math.round(hour.averageWaitTime * 10) / 10,
    }));
  };

  const formatDailyData = () => {
    if (!data?.dailyDistribution) return [];

    return data.dailyDistribution.map((day) => ({
      day: day.dayName.substring(0, 3),
      'Tokens': day.tokenCount,
      'Avg Wait (min)': Math.round(day.averageWaitTime * 10) / 10,
    }));
  };

  if (loading && !data) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100 dark:from-gray-900 dark:to-gray-800 p-8">
        <div className="max-w-7xl mx-auto">
          <div className="animate-pulse space-y-8">
            <div className="h-12 bg-gray-200 dark:bg-gray-700 rounded-lg w-1/3"></div>
            <div className="grid grid-cols-1 gap-6">
              {[...Array(3)].map((_, i) => (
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
            Peak Hours Analysis
          </h1>
          <p className="text-gray-600 dark:text-gray-400">
            Identify busy periods and optimize resource allocation
          </p>
        </motion.div>

        {/* Date Range Filter */}
        <DateRangePicker value={query} onChange={setQuery} />

        {/* Peak Hour Summary */}
        {data && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="bg-gradient-to-br from-purple-500/10 to-purple-600/5 border border-purple-500/20 rounded-xl p-6"
            >
              <div className="flex items-center gap-3 mb-3">
                <Clock className="w-8 h-8 text-purple-500" />
                <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
                  Peak Hour
                </h3>
              </div>
              <div className="flex items-baseline gap-2">
                <span className="text-4xl font-bold text-purple-600">
                  {data.peakHour}:00
                </span>
                <span className="text-gray-600 dark:text-gray-400">- {data.peakHour + 1}:00</span>
              </div>
              <p className="text-sm text-gray-600 dark:text-gray-400 mt-2">
                Highest token volume during this hour
              </p>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1 }}
              className="bg-gradient-to-br from-blue-500/10 to-blue-600/5 border border-blue-500/20 rounded-xl p-6"
            >
              <div className="flex items-center gap-3 mb-3">
                <Clock className="w-8 h-8 text-blue-500" />
                <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
                  Busiest Day
                </h3>
              </div>
              <div className="flex items-baseline gap-2">
                <span className="text-4xl font-bold text-blue-600">
                  {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][data.peakDay]}
                </span>
              </div>
              <p className="text-sm text-gray-600 dark:text-gray-400 mt-2">
                Highest traffic on this day of the week
              </p>
            </motion.div>
          </div>
        )}

        {/* Recommendations */}
        {data?.recommendations && data.recommendations.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-800 rounded-xl p-6"
          >
            <div className="flex items-center gap-3 mb-4">
              <AlertTriangle className="w-6 h-6 text-yellow-600" />
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
                Recommendations
              </h3>
            </div>
            <ul className="space-y-2">
              {data.recommendations.map((recommendation, index) => (
                <li
                  key={index}
                  className="flex items-start gap-2 text-gray-700 dark:text-gray-300"
                >
                  <span className="text-yellow-600 mt-1">•</span>
                  <span>{recommendation}</span>
                </li>
              ))}
            </ul>
          </motion.div>
        )}

        {/* Charts */}
        <div className="space-y-6">
          {/* Hourly Distribution */}
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-white dark:bg-gray-800 rounded-xl p-6 border border-gray-200 dark:border-gray-700"
          >
            <h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
              Hourly Token Distribution (24-Hour View)
            </h2>
            <BarChart
              data={formatHourlyData()}
              xKey="hour"
              yKeys={[
                { key: 'Tokens', color: '#3b82f6', name: 'Token Count' },
              ]}
              height={400}
              xAxisLabel="Hour of Day"
              yAxisLabel="Tokens"
            />
          </motion.div>

          {/* Hourly Wait Times */}
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-white dark:bg-gray-800 rounded-xl p-6 border border-gray-200 dark:border-gray-700"
          >
            <h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
              Average Wait Time by Hour
            </h2>
            <LineChart
              data={formatHourlyData()}
              xKey="hour"
              yKeys={[
                { key: 'Avg Wait (min)', color: '#f59e0b', name: 'Avg Wait Time' },
              ]}
              height={400}
              xAxisLabel="Hour of Day"
              yAxisLabel="Minutes"
            />
          </motion.div>

          {/* Daily Distribution */}
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-white dark:bg-gray-800 rounded-xl p-6 border border-gray-200 dark:border-gray-700"
          >
            <h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
              Day of Week Distribution
            </h2>
            <BarChart
              data={formatDailyData()}
              xKey="day"
              yKeys={[
                { key: 'Tokens', color: '#10b981', name: 'Token Count' },
              ]}
              height={350}
              xAxisLabel="Day of Week"
              yAxisLabel="Tokens"
            />
          </motion.div>
        </div>

        {/* Insights */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-gradient-to-r from-purple-50 to-blue-50 dark:from-purple-900/20 dark:to-blue-900/20 rounded-xl p-6 border border-purple-200 dark:border-purple-800"
        >
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-3">
            How to Use This Data
          </h3>
          <ul className="space-y-2 text-gray-700 dark:text-gray-300">
            <li className="flex items-start gap-2">
              <span className="text-purple-500 mt-1">•</span>
              <span>Schedule more staff during peak hours to reduce wait times</span>
            </li>
            <li className="flex items-start gap-2">
              <span className="text-blue-500 mt-1">•</span>
              <span>Consider adjusting service hours based on demand patterns</span>
            </li>
            <li className="flex items-start gap-2">
              <span className="text-green-500 mt-1">•</span>
              <span>Promote off-peak hours through incentives to balance load</span>
            </li>
          </ul>
        </motion.div>
      </div>
    </div>
  );
}
