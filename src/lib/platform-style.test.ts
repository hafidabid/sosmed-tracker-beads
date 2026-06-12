import { describe, it, expect } from 'vitest';
import {
  Facebook,
  Instagram,
  Twitter,
  Youtube,
  Linkedin,
  Layers,
} from 'lucide-react';

import { getPlatformStyle } from './platform-style';

describe('getPlatformStyle', () => {
  it('maps Facebook to its brand color + icon', () => {
    const s = getPlatformStyle('Facebook');
    expect(s.color).toBe('#1877F2');
    expect(s.icon).toBe(Facebook);
  });

  it('maps Instagram to its brand color + icon', () => {
    const s = getPlatformStyle('Instagram');
    expect(s.color).toBe('#E1306C');
    expect(s.icon).toBe(Instagram);
  });

  it('maps X and Twitter to the X color + Twitter icon', () => {
    expect(getPlatformStyle('X').color).toBe('#0F1419');
    expect(getPlatformStyle('X').icon).toBe(Twitter);
    expect(getPlatformStyle('Twitter').icon).toBe(Twitter);
  });

  it('maps YouTube to its brand color + icon', () => {
    const s = getPlatformStyle('YouTube');
    expect(s.color).toBe('#FF0000');
    expect(s.icon).toBe(Youtube);
  });

  it('maps LinkedIn to its brand color + icon', () => {
    const s = getPlatformStyle('LinkedIn');
    expect(s.color).toBe('#0A66C2');
    expect(s.icon).toBe(Linkedin);
  });

  it('falls back to grey + Layers for unknown / empty / nullish', () => {
    expect(getPlatformStyle('Threads').color).toBe('#8E8E93');
    expect(getPlatformStyle('Threads').icon).toBe(Layers);
    expect(getPlatformStyle('').icon).toBe(Layers);
    expect(getPlatformStyle(null).icon).toBe(Layers);
    expect(getPlatformStyle(undefined).icon).toBe(Layers);
  });

  it('is case-insensitive', () => {
    expect(getPlatformStyle('INSTAGRAM').icon).toBe(Instagram);
    expect(getPlatformStyle('youtube').color).toBe('#FF0000');
  });
});
