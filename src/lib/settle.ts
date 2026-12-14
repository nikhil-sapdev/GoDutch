import type { Expense, Group, Transfer } from '../types';

/** Split an amount in cents so the parts always add up to the original amount. */
export function splitAmount(amount: number, count: number): number[] {
  if (count <= 0) return [];
  const base = Math.floor(amount / count);
  const remainder = amount - base * count;
  return Array.from({ length: count }, (_, index) => base + (index < remainder ? 1 : 0));
}

/** Share the amount by weights (shares or percent). Largest remainder keeps the sum exact. */
function allocate(amount: number, ids: string[], weights: number[]): Record<string, number> {
  const total = weights.reduce((sum, weight) => sum + weight, 0);
  if (total <= 0) return allocate(amount, ids, ids.map(() => 1));

  const exact = weights.map((weight) => (amount * weight) / total);
  const parts = exact.map((value) => Math.floor(value));
  let left = amount - parts.reduce((sum, value) => sum + value, 0);

  const order = exact
    .map((value, index) => ({ index, fraction: value - Math.floor(value) }))
    .sort((a, b) => b.fraction - a.fraction);

  for (const entry of order) {
    if (left <= 0) break;
    parts[entry.index] += 1;
    left -= 1;
  }

  const result: Record<string, number> = {};
  ids.forEach((id, index) => {
    result[id] = parts[index] ?? 0;
  });
  return result;
}

/** What each participant owes for one expense, in cents. Old expenses count as an even split. */
export function expenseShares(expense: Expense): Record<string, number> {
  const ids = expense.participantIds;
  if (ids.length === 0) return {};

  const mode = expense.split?.mode ?? 'participants';
  const values = expense.split?.values ?? {};

  if (mode === 'exact') {
    const result: Record<string, number> = {};
    for (const id of ids) result[id] = Math.max(0, Math.round(values[id] ?? 0));
    return result;
  }

  if (mode === 'percent' || mode === 'shares') {
    const weights = ids.map((id) => Math.max(0, values[id] ?? 0));
    return allocate(expense.amount, ids, weights);
  }

  return allocate(expense.amount, ids, ids.map(() => 1));
}

export function shareOfExpense(expense: Expense, memberId: string): number {
  if (!expense.participantIds.includes(memberId)) return 0;
  return expenseShares(expense)[memberId] ?? 0;
}

/** Positive balance means the member is owed money. Negative means they owe. */
export function computeBalances(group: Group): Record<string, number> {
  const balances: Record<string, number> = {};
  for (const member of group.members) balances[member.id] = 0;

  for (const expense of group.expenses) {
    if (balances[expense.paidBy] !== undefined) balances[expense.paidBy] += expense.amount;
    const shares = expenseShares(expense);
    for (const [id, amount] of Object.entries(shares)) {
      if (balances[id] !== undefined) balances[id] -= amount;
    }
  }

  for (const settlement of group.settlements) {
    if (balances[settlement.fromId] !== undefined) balances[settlement.fromId] += settlement.amount;
    if (balances[settlement.toId] !== undefined) balances[settlement.toId] -= settlement.amount;
  }

  return balances;
}

/** Greedy match of the largest debtor with the largest creditor: fewest payments in practice. */
export function simplifyDebts(balances: Record<string, number>): Transfer[] {
  const creditors = Object.entries(balances)
    .filter(([, amount]) => amount > 0)
    .map(([id, amount]) => ({ id, amount }))
    .sort((a, b) => b.amount - a.amount);
  const debtors = Object.entries(balances)
    .filter(([, amount]) => amount < 0)
    .map(([id, amount]) => ({ id, amount: -amount }))
    .sort((a, b) => b.amount - a.amount);

  const transfers: Transfer[] = [];
  let debtorIndex = 0;
  let creditorIndex = 0;

  while (debtorIndex < debtors.length && creditorIndex < creditors.length) {
    const debtor = debtors[debtorIndex];
    const creditor = creditors[creditorIndex];
    const amount = Math.min(debtor.amount, creditor.amount);
    if (amount > 0) {
      transfers.push({ fromId: debtor.id, toId: creditor.id, amount });
    }
    debtor.amount -= amount;
    creditor.amount -= amount;
    if (debtor.amount === 0) debtorIndex += 1;
    if (creditor.amount === 0) creditorIndex += 1;
  }

  return transfers;
}
