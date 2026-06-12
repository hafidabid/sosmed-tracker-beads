import { useState } from 'react';
import { Settings } from 'lucide-react';
import { YEARS } from '@/lib/constants';
import { PlatformList } from './PlatformList';
import { FollowersTrackerTable } from './FollowersTrackerTable';

const BRAND_PRIMARY = '#0B4A7B';
const BRAND_PRIMARY_LIGHT = '#EBF3FA';

/**
 * Settings module. Reproduces the prototype `Setup` component
 * (docs/prototype.html ~1739-1891): a platforms-configuration card, a
 * year-scoped followers tracker table, and a storage-info card. The selected
 * year drives the followers tracker only.
 */
export function SettingsPage() {
  const [year, setYear] = useState<string>('2026');

  return (
    <div className="max-w-7xl mx-auto pb-10 space-y-8 relative">
      {/* PLATFORMS CONFIGURATION */}
      <PlatformList />

      {/* MONTHLY FOLLOWERS TRACKER TABLE */}
      <div>
        <div className="px-4 mb-3 flex items-center justify-between">
          <span className="text-[12px] font-medium text-[#8E8E93] uppercase tracking-wider">
            Followers Tracker {year}
          </span>
          <select
            value={year}
            onChange={(e) => setYear(e.target.value)}
            aria-label="Tracker year"
            className="bg-white border border-[#E5E5EA] shadow-sm rounded-lg px-3 py-1.5 text-[12px] font-medium text-[#0B4A7B] outline-none cursor-pointer"
          >
            {YEARS.map((y) => (
              <option key={y} value={y}>
                {y}
              </option>
            ))}
          </select>
        </div>
        <FollowersTrackerTable year={year} />
      </div>

      {/* DATA SYNC & STORAGE */}
      <div className="max-w-2xl">
        <div className="px-4 mb-2 text-[12px] font-medium text-[#8E8E93] uppercase tracking-wider">
          Data Sync &amp; Storage
        </div>
        <div className="bg-white rounded-[20px] overflow-hidden shadow-sm border border-[#E5E5EA]">
          <div className="flex gap-4 p-5 items-start">
            <div
              className="mt-0.5 w-10 h-10 rounded-full flex items-center justify-center shrink-0"
              style={{
                color: BRAND_PRIMARY,
                backgroundColor: BRAND_PRIMARY_LIGHT,
              }}
            >
              <Settings size={20} />
            </div>
            <div>
              <p className="text-[16px] text-[#1C1C1E] font-medium leading-tight mb-1.5">
                Cloud Sync Active
              </p>
              <p className="text-[14px] text-[#8E8E93] leading-snug font-medium">
                This tracker securely saves your data to your workspace. Changes
                sync in real time across everyone with access.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default SettingsPage;
