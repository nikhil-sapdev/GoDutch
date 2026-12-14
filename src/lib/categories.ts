import type { SplitMode } from '../types';

export type Category = {
  value: string;
  label: string;
  emoji: string;
};

export const CATEGORIES: Category[] = [
  { value: 'food', label: 'Food & drink', emoji: '🍽️' },
  { value: 'transport', label: 'Transport', emoji: '🚕' },
  { value: 'stay', label: 'Stay', emoji: '🏨' },
  { value: 'activity', label: 'Activity', emoji: '🎟️' },
  { value: 'shopping', label: 'Shopping', emoji: '🛍️' },
  { value: 'other', label: 'Other', emoji: '🧾' },
];

export function categoryInfo(value?: string): Category {
  return CATEGORIES.find((item) => item.value === value) ?? CATEGORIES[CATEGORIES.length - 1];
}

export const SPLIT_LABELS: Record<SplitMode, string> = {
  equal: 'split evenly',
  participants: 'split evenly between chosen travelers',
  exact: 'split by exact amounts',
  percent: 'split by percentages',
  shares: 'split by shares',
};

export function splitLabel(mode?: SplitMode): string {
  return SPLIT_LABELS[mode ?? 'participants'];
}
