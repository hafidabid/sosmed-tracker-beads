/** Number formatters ported verbatim from the prototype (docs/prototype.html ~67-80). */

/**
 * Compact abbreviation with trailing `.0` stripped (e.g. 1500 -> "1.5K", 2_000_000 -> "2M").
 * Mirrors prototype `abbreviateNum`.
 */
export const abbreviateNum = (num: number | null | undefined): string => {
  if (!num || num === 0) return '0';
  if (num >= 1000000000)
    return (num / 1000000000).toFixed(1).replace(/\.0$/, '') + 'B';
  if (num >= 1000000) return (num / 1000000).toFixed(1).replace(/\.0$/, '') + 'M';
  if (num >= 1000) return (num / 1000).toFixed(1).replace(/\.0$/, '') + 'K';
  return num.toString();
};

/**
 * Compact format keeping one decimal place (e.g. 1500 -> "1.5K", 2_000_000 -> "2.0M").
 * Mirrors prototype `formatNum`.
 */
export const formatNum = (num: number | null | undefined): string => {
  if (!num || num === 0) return '0';
  if (num >= 1000000) return (num / 1000000).toFixed(1) + 'M';
  if (num >= 1000) return (num / 1000).toFixed(1) + 'K';
  return num.toLocaleString();
};
