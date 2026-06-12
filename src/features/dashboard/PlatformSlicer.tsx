/**
 * "Slicer Platform" control card (prototype ~565-626). An "All" button plus one
 * button per platform, each badged with the publish-post count for the active
 * period. Selecting a button drives `filterStore.platform` (by platform NAME),
 * which filters every visualization on the page.
 */
import { Layers } from 'lucide-react';
import { getPlatformStyle } from '@/lib/platform-style';
import { useFilterStore } from '@/stores/filterStore';
import type { PlatformLike } from './metrics';

interface PlatformSlicerProps {
  platforms: PlatformLike[];
  /** Publish-post counts per platform name, plus an 'All' total. */
  counts: Record<string, number>;
}

export function PlatformSlicer({ platforms, counts }: PlatformSlicerProps) {
  const platform = useFilterStore((s) => s.platform);
  const setPlatform = useFilterStore((s) => s.setPlatform);

  return (
    <div className="bg-white p-5 rounded-[24px] shadow-sm border border-[#E5E5EA]/60">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <Layers size={16} className="text-[#0B4A7B]" />
          <span className="text-[12px] font-semibold text-[#0B4A7B] uppercase tracking-wider">
            Slicer Platform
          </span>
        </div>
        <span className="text-[11px] font-medium text-[#8E8E93]">
          Pilih untuk memfilter seluruh visualisasi data
        </span>
      </div>

      <div className="flex flex-wrap gap-2.5">
        {/* All */}
        <button
          onClick={() => setPlatform('All')}
          aria-pressed={platform === 'All'}
          className={`flex items-center gap-2.5 px-4 py-3 rounded-xl text-[13px] font-semibold transition-all duration-300 border ${
            platform === 'All'
              ? 'bg-[#0B4A7B] text-white border-transparent shadow-md shadow-[#0B4A7B]/10 scale-[1.02]'
              : 'bg-[#F4F7F9] text-[#1C1C1E] border-[#E5E5EA] hover:bg-[#E5E5EA]/60 hover:border-[#D1D1D6]'
          }`}
        >
          <Layers
            size={15}
            className={platform === 'All' ? 'text-white' : 'text-[#0B4A7B]'}
          />
          <span>Semua Platform</span>
          <span
            className={`text-[11px] font-medium px-2 py-0.5 rounded-full ${
              platform === 'All'
                ? 'bg-white/20 text-white'
                : 'bg-[#E5E5EA] text-[#1C1C1E]'
            }`}
          >
            {counts.All ?? 0} posts
          </span>
        </button>

        {/* Per platform */}
        {platforms.map((plat) => {
          const isSelected = platform === plat.name;
          const style = getPlatformStyle(plat.name);
          const Icon = style.icon;

          return (
            <button
              key={plat.id}
              onClick={() => setPlatform(plat.name)}
              aria-pressed={isSelected}
              style={{
                backgroundColor: isSelected ? style.color : undefined,
                borderColor: isSelected ? 'transparent' : undefined,
                color: isSelected ? '#FFFFFF' : undefined,
              }}
              className={`flex items-center gap-2.5 px-4 py-3 rounded-xl text-[13px] font-semibold transition-all duration-300 border ${
                isSelected
                  ? 'text-white shadow-md scale-[1.02]'
                  : 'bg-[#F4F7F9] text-[#1C1C1E] border-[#E5E5EA] hover:bg-[#E5E5EA]/60 hover:border-[#D1D1D6]'
              }`}
            >
              <Icon
                size={15}
                style={{ color: isSelected ? '#FFFFFF' : style.color }}
              />
              <span>{plat.name}</span>
              <span
                className={`text-[11px] font-medium px-2 py-0.5 rounded-full transition-colors ${
                  isSelected
                    ? 'bg-white/25 text-white'
                    : 'bg-[#E5E5EA] text-[#1C1C1E]'
                }`}
              >
                {counts[plat.name] ?? 0} posts
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
