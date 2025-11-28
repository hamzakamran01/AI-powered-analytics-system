'use client';

import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { ArrowLeft, Award, TrendingDown } from 'lucide-react';
import Link from 'next/link';
import BarChart from '@/components/analytics/BarChart';
import DateRangePicker from '@/components/analytics/DateRangePicker';
import analyticsService from '@/lib/api/analytics';
import {
  ServicePerformanceResponse,
  DateRangePreset,
  AnalyticsQuery,
} from '@/types/analytics';

export default function ServicePerformancePage() {
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState<ServicePerformanceResponse | null>(null);
  const [query, setQuery] = useState<AnalyticsQuery>({
    preset: DateRangePreset.LAST_30_DAYS,
  });

  useEffect(() => {
    fetchPerformance();
  }, [query]);

  const fetchPerformance = async () => {
    try {
      setLoading(true);
      const response = await analyticsService.getServicePerformance(query);
      setData(response);
    } catch (err) {
    } finally {
      setLoading(false);
    }
  };

  const formatComparisonData = () => {
    if (!data?.services) return [];

    return data.services.map((service) => ({
      name: service.serviceName.substring(0, 20),
      'Efficiency Score': service.efficiencyScore,
      'Completion Rate': service.completionRate,
      'Wait Time': Math.round(service.averageWaitTime * 10) / 10,
    }));
  };

  const formatVolumeData = () => {
    if (!data?.services) return [];

    return data.services.map((service) => ({
      name: service.serviceName.substring(0, 20),
      'Total': service.totalTokens,
      'Completed': service.completedTokens,
      'No-Shows': service.noShowTokens,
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
            Service Performance
          </h1>
          <p className="text-gray-600 dark:text-gray-400">
            Compare and analyze service-level metrics
          </p>
        </motion.div>

        {/* Date Range Filter */}
        <DateRangePicker value={query} onChange={setQuery} />

        {/* Best/Worst Performers */}
        {data?.comparison && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="bg-gradient-to-br from-green-500/10 to-green-600/5 border border-green-500/20 rounded-xl p-6"
            >
              <div className="flex items-center gap-3 mb-4">
                <Award className="w-8 h-8 text-green-500" />
                <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
                  Best Performing Service
                </h3>
              </div>
              <div className="space-y-3">
                <h4 className="text-2xl font-bold text-green-600">
                  {data.comparison.bestPerforming.serviceName}
                </h4>
                <div className="grid grid-cols-2 gap-4 text-sm">
                  <div>
                    <p className="text-gray-600 dark:text-gray-400">Efficiency Score</p>
                    <p className="text-xl font-bold text-gray-900 dark:text-white">
                      {data.comparison.bestPerforming.efficiencyScore}/100
                    </p>
                  </div>
                  <div>
                    <p className="text-gray-600 dark:text-gray-400">Completion Rate</p>
                    <p className="text-xl font-bold text-gray-900 dark:text-white">
                      {data.comparison.bestPerforming.completionRate}%
                    </p>
                  </div>
                </div>
              </div>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1 }}
              className="bg-gradient-to-br from-red-500/10 to-red-600/5 border border-red-500/20 rounded-xl p-6"
            >
              <div className="flex items-center gap-3 mb-4">
                <TrendingDown className="w-8 h-8 text-red-500" />
                <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
                  Needs Improvement
                </h3>
              </div>
              <div className="space-y-3">
                <h4 className="text-2xl font-bold text-red-600">
                  {data.comparison.worstPerforming.serviceName}
                </h4>
                <div className="grid grid-cols-2 gap-4 text-sm">
                  <div>
                    <p className="text-gray-600 dark:text-gray-400">Efficiency Score</p>
                    <p className="text-xl font-bold text-gray-900 dark:text-white">
                      {data.comparison.worstPerforming.efficiencyScore}/100
                    </p>
                  </div>
                  <div>
                    <p className="text-gray-600 dark:text-gray-400">No-Show Rate</p>
                    <p className="text-xl font-bold text-gray-900 dark:text-white">
                      {data.comparison.worstPerforming.noShowRate}%
                    </p>
                  </div>
                </div>
              </div>
            </motion.div>
          </div>
        )}

        {/* Average Metrics */}
        {data?.averages && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-white dark:bg-gray-800 rounded-xl p-6 border border-gray-200 dark:border-gray-700"
          >
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
              System-Wide Averages
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div>
                <p className="text-sm text-gray-600 dark:text-gray-400 mb-1">Avg Wait Time</p>
                <p className="text-3xl font-bold text-gray-900 dark:text-white">
                  {Math.round(data.averages.averageWaitTime * 10) / 10}
                  <span className="text-lg text-gray-500 ml-1">min</span>
                </p>
              </div>
              <div>
                <p className="text-sm text-gray-600 dark:text-gray-400 mb-1">Avg Service Time</p>
                <p className="text-3xl font-bold text-gray-900 dark:text-white">
                  {Math.round(data.averages.averageServiceTime * 10) / 10}
                  <span className="text-lg text-gray-500 ml-1">min</span>
                </p>
              </div>
              <div>
                <p className="text-sm text-gray-600 dark:text-gray-400 mb-1">Avg Completion Rate</p>
                <p className="text-3xl font-bold text-gray-900 dark:text-white">
                  {Math.round(data.averages.averageCompletionRate * 10) / 10}
                  <span className="text-lg text-gray-500 ml-1">%</span>
                </p>
              </div>
            </div>
          </motion.div>
        )}

        {/* Charts */}
        <div className="space-y-6">
          {/* Efficiency Comparison */}
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-white dark:bg-gray-800 rounded-xl p-6 border border-gray-200 dark:border-gray-700"
          >
            <h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
              Service Efficiency Comparison
            </h2>
            <BarChart
              data={formatComparisonData()}
              xKey="name"
              yKeys={[
                { key: 'Efficiency Score', color: '#3b82f6', name: 'Efficiency Score' },
              ]}
              height={400}
              layout="horizontal"
              yAxisLabel="Score (0-100)"
            />
          </motion.div>

          {/* Volume Breakdown */}
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-white dark:bg-gray-800 rounded-xl p-6 border border-gray-200 dark:border-gray-700"
          >
            <h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
              Token Volume Breakdown
            </h2>
            <BarChart
              data={formatVolumeData()}
              xKey="name"
              yKeys={[
                { key: 'Total', color: '#3b82f6', name: 'Total Tokens' },
                { key: 'Completed', color: '#10b981', name: 'Completed' },
                { key: 'No-Shows', color: '#ef4444', name: 'No-Shows' },
              ]}
              height={400}
              yAxisLabel="Token Count"
            />
          </motion.div>

          {/* Detailed Service Table */}
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-white dark:bg-gray-800 rounded-xl p-6 border border-gray-200 dark:border-gray-700"
          >
            <h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
              Detailed Service Metrics
            </h2>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gray-50 dark:bg-gray-700">
                  <tr>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                      Service
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                      Tokens
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                      Completion
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                      No-Show
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                      Avg Wait
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                      Efficiency
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200 dark:divide-gray-700">
                  {data?.services.map((service, index) => (
                    <tr key={index} className="hover:bg-gray-50 dark:hover:bg-gray-700">
                      <td className="px-4 py-3 text-sm font-medium text-gray-900 dark:text-white">
                        {service.serviceName}
                      </td>
                      <td className="px-4 py-3 text-sm text-gray-600 dark:text-gray-400">
                        {service.totalTokens}
                      </td>
                      <td className="px-4 py-3 text-sm">
                        <span
                          className={`px-2 py-1 rounded-full text-xs font-medium ${
                            service.completionRate >= 90
                              ? 'bg-green-100 text-green-800'
                              : service.completionRate >= 70
                              ? 'bg-yellow-100 text-yellow-800'
                              : 'bg-red-100 text-red-800'
                          }`}
                        >
                          {service.completionRate}%
                        </span>
                      </td>
                      <td className="px-4 py-3 text-sm">
                        <span
                          className={`px-2 py-1 rounded-full text-xs font-medium ${
                            service.noShowRate <= 5
                              ? 'bg-green-100 text-green-800'
                              : service.noShowRate <= 10
                              ? 'bg-yellow-100 text-yellow-800'
                              : 'bg-red-100 text-red-800'
                          }`}
                        >
                          {service.noShowRate}%
                        </span>
                      </td>
                      <td className="px-4 py-3 text-sm text-gray-600 dark:text-gray-400">
                        {Math.round(service.averageWaitTime * 10) / 10} min
                      </td>
                      <td className="px-4 py-3 text-sm">
                        <div className="flex items-center gap-2">
                          <div className="flex-1 bg-gray-200 dark:bg-gray-700 rounded-full h-2">
                            <div
                              className="bg-blue-600 h-2 rounded-full"
                              style={{ width: `${service.efficiencyScore}%` }}
                            />
                          </div>
                          <span className="text-xs font-medium text-gray-700 dark:text-gray-300">
                            {service.efficiencyScore}
                          </span>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </motion.div>
        </div>
      </div>
    </div>
  );
}
