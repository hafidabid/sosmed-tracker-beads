import {
  Facebook,
  Instagram,
  Twitter,
  Youtube,
  Linkedin,
  Layers,
  type LucideIcon,
} from 'lucide-react';

export interface PlatformStyle {
  bg: string;
  text: string;
  icon: LucideIcon;
  color: string;
}

/**
 * Maps a platform name to its brand chip styling + lucide icon.
 * Case-insensitive substring match. Ported from prototype `getPlatformStyle` (~104-112).
 */
export const getPlatformStyle = (
  platform: string | null | undefined
): PlatformStyle => {
  const p = String(platform || '').toLowerCase();
  if (p.includes('facebook'))
    return { bg: 'bg-[#E8F1FD]', text: 'text-[#1877F2]', icon: Facebook, color: '#1877F2' };
  if (p.includes('instagram'))
    return { bg: 'bg-[#FCECF3]', text: 'text-[#E1306C]', icon: Instagram, color: '#E1306C' };
  if (p.includes('x') || p.includes('twitter'))
    return { bg: 'bg-[#EAECEE]', text: 'text-[#0F1419]', icon: Twitter, color: '#0F1419' };
  if (p.includes('youtube'))
    return { bg: 'bg-[#FDECEB]', text: 'text-[#FF0000]', icon: Youtube, color: '#FF0000' };
  if (p.includes('linkedin'))
    return { bg: 'bg-[#E8F0F9]', text: 'text-[#0A66C2]', icon: Linkedin, color: '#0A66C2' };
  return { bg: 'bg-[#E5E5EA]', text: 'text-[#8E8E93]', icon: Layers, color: '#8E8E93' };
};
