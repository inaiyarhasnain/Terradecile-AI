export const number = (value) => Number(value || 0).toLocaleString('en-US');

export const percent = (value, digits = 1) => `${Number(value || 0).toFixed(digits)}%`;

export const signedPercent = (value) => `${value >= 0 ? '+' : ''}${Number(value || 0).toFixed(1)}%`;

export function initials(name) {
  return (name || '?')
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join('');
}

/** One colour per territory, assigned by position in the sorted territory list. */
export const TERRITORY_COLORS = ['#38bdf8', '#10b981', '#f59e0b', '#a78bfa', '#f43f5e', '#2dd4bf', '#fb923c'];

export const DRUG_COLORS = ['#38bdf8', '#10b981', '#f59e0b', '#a78bfa', '#f43f5e'];

export const STATUS_LABELS = {
  OVERLOAD: 'Critical Overload',
  UNDERLOAD: 'Critical Underload',
  BALANCED: 'Balanced',
};

export const STATUS_TONES = {
  OVERLOAD: 'rose',
  UNDERLOAD: 'amber',
  BALANCED: 'emerald',
};

export function imbalanceTone(label) {
  if (label === 'Severe') return 'rose';
  if (label === 'Moderate') return 'amber';
  return 'emerald';
}
