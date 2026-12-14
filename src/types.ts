export type Member = {
  id: string;
  name: string;
};

export type SplitMode = 'equal' | 'participants' | 'exact' | 'percent' | 'shares';

/**
 * values holds the per-traveler input for the chosen mode:
 * - exact: cents
 * - percent: basis points (10000 = 100%)
 * - shares: share count
 * It is empty for equal and participants modes.
 */
export type Split = {
  mode: SplitMode;
  values: Record<string, number>;
};

export type Expense = {
  id: string;
  description: string;
  amount: number;
  paidBy: string;
  participantIds: string[];
  date: string;
  category?: string;
  note?: string;
  /** Compressed photo as a data URL, saved on this device. */
  receipt?: string;
  split?: Split;
};

export type Settlement = {
  id: string;
  fromId: string;
  toId: string;
  amount: number;
  date: string;
};

export type Group = {
  id: string;
  name: string;
  currency: string;
  meId?: string;
  members: Member[];
  expenses: Expense[];
  settlements: Settlement[];
  createdAt: string;
};

export type AppData = {
  version: 1;
  groups: Group[];
};

export type Transfer = {
  fromId: string;
  toId: string;
  amount: number;
};
