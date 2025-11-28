'use client';

import React, { useState } from 'react';
import { Calendar } from 'lucide-react';
import { DateRangePreset } from '@/types/analytics';

interface DateRangePickerProps {
  value: {
    preset?: DateRangePreset;
    startDate?: string;
    endDate?: string;
  };
  onChange: (value: {
    preset?: DateRangePreset;
    startDate?: string;
    endDate?: string;
  }) => void;
}

const presets = [
  { label: 'Today', value: DateRangePreset.TODAY },
  { label: 'Yesterday', value: DateRangePreset.YESTERDAY },
  { label: 'Last 7 Days', value: DateRangePreset.LAST_7_DAYS },
  { label: 'Last 30 Days', value: DateRangePreset.LAST_30_DAYS },
  { label: 'Last 90 Days', value: DateRangePreset.LAST_90_DAYS },
  { label: 'This Week', value: DateRangePreset.THIS_WEEK },
  { label: 'This Month', value: DateRangePreset.THIS_MONTH },
  { label: 'Custom', value: DateRangePreset.CUSTOM },
];

export default function DateRangePicker({ value, onChange }: DateRangePickerProps) {
  const [showCustom, setShowCustom] = useState(value.preset === DateRangePreset.CUSTOM);

  const handlePresetChange = (preset: DateRangePreset) => {
    if (preset === DateRangePreset.CUSTOM) {
      setShowCustom(true);
      onChange({ preset, startDate: '', endDate: '' });
    } else {
      setShowCustom(false);
      onChange({ preset });
    }
  };

  const handleCustomDateChange = (field: 'startDate' | 'endDate', dateValue: string) => {
    onChange({
      preset: DateRangePreset.CUSTOM,
      ...value,
      [field]: dateValue,
    });
  };

  return (
    <div className="flex flex-col gap-4 p-4 bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700">
      <div className="flex items-center gap-2">
        <Calendar className="w-5 h-5 text-gray-500" />
        <h3 className="font-semibold text-gray-700 dark:text-gray-300">Date Range</h3>
      </div>

      <div className="flex flex-wrap gap-2">
        {presets.map((preset) => (
          <button
            key={preset.value}
            onClick={() => handlePresetChange(preset.value)}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
              value.preset === preset.value
                ? 'bg-blue-500 text-white'
                : 'bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-600'
            }`}
          >
            {preset.label}
          </button>
        ))}
      </div>

      {showCustom && (
        <div className="flex flex-col sm:flex-row gap-4 pt-4 border-t border-gray-200 dark:border-gray-700">
          <div className="flex-1">
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Start Date
            </label>
            <input
              type="date"
              value={value.startDate || ''}
              onChange={(e) => handleCustomDateChange('startDate', e.target.value)}
              className="w-full px-4 py-2 rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
          </div>
          <div className="flex-1">
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              End Date
            </label>
            <input
              type="date"
              value={value.endDate || ''}
              onChange={(e) => handleCustomDateChange('endDate', e.target.value)}
              className="w-full px-4 py-2 rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
          </div>
        </div>
      )}
    </div>
  );
}
