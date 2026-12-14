import { useState } from 'react';
import type { FormEvent } from 'react';
import AddExpenseForm from './AddExpenseForm';
import { categoryInfo, splitLabel } from '../lib/categories';
import { formatDate, formatMoney } from '../lib/money';
import { computeBalances, expenseShares, simplifyDebts } from '../lib/settle';
import { APP_RELEASED, APP_VERSION } from '../lib/version';
import type { Expense, Group, Settlement } from '../types';

type Props = {
  group: Group;
  onBack: () => void;
  onAddExpense: (expense: Omit<Expense, 'id'>) => void;
  onUpdateExpense: (expenseId: string, changes: Omit<Expense, 'id'>) => void;
  onDeleteExpense: (expenseId: string) => void;
  onAddSettlement: (settlement: Omit<Settlement, 'id'>) => void;
  onDeleteSettlement: (settlementId: string) => void;
  onAddMember: (name: string) => void;
  onRemoveMember: (memberId: string) => void;
  onSetMyMember: (memberId: string | undefined) => void;
  onDeleteGroup: () => void;
};

type Tab = 'expenses' | 'balances';
type FormState = { mode: 'add' } | { mode: 'edit'; expense: Expense };

export default function GroupView({
  group,
  onBack,
  onAddExpense,
  onUpdateExpense,
  onDeleteExpense,
  onAddSettlement,
  onDeleteSettlement,
  onAddMember,
  onRemoveMember,
  onSetMyMember,
  onDeleteGroup,
}: Props) {
  const [tab, setTab] = useState<Tab>('expenses');
  const [form, setForm] = useState<FormState | null>(null);
  const [newMember, setNewMember] = useState('');
  const [receiptPreview, setReceiptPreview] = useState<string | null>(null);

  const me = group.meId ? group.members.find((member) => member.id === group.meId) : undefined;
  const memberName = (memberId: string) =>
    group.members.find((member) => member.id === memberId)?.name ?? 'Removed traveler';

  const total = group.expenses.reduce((sum, expense) => sum + expense.amount, 0);
  const balances = computeBalances(group);
  const transfers = simplifyDebts(balances);
  const settled = Object.values(balances).every((value) => value === 0);

  function addMember(event: FormEvent) {
    event.preventDefault();
    const name = newMember.trim();
    if (!name) return;
    const exists = group.members.some((member) => member.name.toLowerCase() === name.toLowerCase());
    if (exists) {
      window.alert('That traveler is already on this trip.');
      return;
    }
    onAddMember(name);
    setNewMember('');
  }

  function markPaid(transfer: { fromId: string; toId: string; amount: number }) {
    onAddSettlement({
      fromId: transfer.fromId,
      toId: transfer.toId,
      amount: transfer.amount,
      date: new Date().toISOString(),
    });
  }

  return (
    <div className="page">
      <span className="version-badge" title={`GoDutch ${APP_VERSION} · released ${APP_RELEASED}`}>
        v{APP_VERSION}
      </span>

      <header className="group-header">
        <button className="link" onClick={onBack}>
          ← All trips
        </button>
        <div className="group-title-row">
          <div>
            <h1>{group.name}</h1>
            <p className="muted">
              {group.members.length} travelers · {group.currency}
            </p>
          </div>
          <button className="icon-button danger" aria-label="Delete trip" onClick={onDeleteGroup}>
            ×
          </button>
        </div>

        <label className="me-picker">
          You are
          <select
            value={group.meId ?? ''}
            onChange={(event) => onSetMyMember(event.target.value || undefined)}
          >
            <option value="">Choose a traveler</option>
            {group.members.map((member) => (
              <option key={member.id} value={member.id}>
                {member.name}
              </option>
            ))}
          </select>
        </label>
      </header>

      <section className="stats">
        <div className="stat">
          <span>Total spent</span>
          <strong>{formatMoney(total, group.currency)}</strong>
        </div>
        <div className="stat">
          <span>{me ? `${me.name}'s balance` : 'Per traveler'}</span>
          <strong>
            {me
              ? formatMoney(balances[me.id] ?? 0, group.currency)
              : formatMoney(
                  group.members.length ? Math.round(total / group.members.length) : 0,
                  group.currency,
                )}
          </strong>
        </div>
      </section>

      <nav className="tabs" role="tablist">
        <button
          role="tab"
          aria-selected={tab === 'expenses'}
          className={tab === 'expenses' ? 'tab active' : 'tab'}
          onClick={() => setTab('expenses')}
        >
          Expenses
        </button>
        <button
          role="tab"
          aria-selected={tab === 'balances'}
          className={tab === 'balances' ? 'tab active' : 'tab'}
          onClick={() => setTab('balances')}
        >
          Balances {settled ? '' : '•'}
        </button>
      </nav>

      {form ? (
        <AddExpenseForm
          key={form.mode === 'edit' ? form.expense.id : 'new-expense'}
          members={group.members}
          currency={group.currency}
          initial={form.mode === 'edit' ? form.expense : undefined}
          onSubmit={(expense) => {
            if (form.mode === 'edit') {
              onUpdateExpense(form.expense.id, expense);
            } else {
              onAddExpense(expense);
            }
            setForm(null);
          }}
          onCancel={() => setForm(null)}
        />
      ) : (
        tab === 'expenses' && (
          <button className="primary wide" onClick={() => setForm({ mode: 'add' })}>
            + Add expense
          </button>
        )
      )}

      {tab === 'expenses' && (
        <section className="stack">
          {group.expenses.length === 0 && !form && (
            <p className="empty">No expenses yet. Add the first one.</p>
          )}
          {group.expenses.map((expense) => {
            const yourShare = me ? expenseShares(expense)[me.id] ?? 0 : 0;
            const includesYou = me ? expense.participantIds.includes(me.id) : false;
            const category = categoryInfo(expense.category);
            return (
              <article className="expense" key={expense.id}>
                <div className="expense-main">
                  <p className="category-tag">
                    {category.emoji} {category.label}
                  </p>
                  <h3>{expense.description}</h3>
                  <p className="muted small">
                    {formatDate(expense.date)} ·{' '}
                    {me && expense.paidBy === me.id ? 'you' : memberName(expense.paidBy)} paid
                  </p>
                  <p className="muted small">
                    {expense.participantIds.length}{' '}
                    {expense.participantIds.length === 1 ? 'person' : 'people'},{' '}
                    {splitLabel(expense.split?.mode)}
                    {includesYou
                      ? ` · your share ${formatMoney(yourShare, group.currency)}`
                      : ''}
                  </p>
                  {expense.note && <p className="note">{expense.note}</p>}
                </div>
                <div className="expense-side">
                  <span className="amount">{formatMoney(expense.amount, group.currency)}</span>
                  {expense.receipt && (
                    <button
                      className="receipt-thumb"
                      aria-label={`View receipt for ${expense.description}`}
                      onClick={() => setReceiptPreview(expense.receipt ?? null)}
                    >
                      <img src={expense.receipt} alt="" />
                    </button>
                  )}
                  <div className="expense-actions">
                    <button
                      className="small-button"
                      aria-label={`Edit ${expense.description}`}
                      onClick={() => setForm({ mode: 'edit', expense })}
                    >
                      Edit
                    </button>
                    <button
                      className="icon-button danger"
                      aria-label={`Delete ${expense.description}`}
                      onClick={() => onDeleteExpense(expense.id)}
                    >
                      ×
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </section>
      )}

      {tab === 'balances' && (
        <section className="stack">
          <div className="card">
            <h2>Who owes whom</h2>
            {settled ? (
              <p className="settled-note">Everything is settled. Nice.</p>
            ) : transfers.length === 0 ? (
              <p className="muted">No balances to settle.</p>
            ) : (
              <ul className="transfer-list">
                {transfers.map((transfer) => (
                  <li key={`${transfer.fromId}-${transfer.toId}-${transfer.amount}`}>
                    <span>
                      <strong>{memberName(transfer.fromId)}</strong> pays{' '}
                      <strong>{memberName(transfer.toId)}</strong>
                    </span>
                    <span className="transfer-actions">
                      <span className="amount">{formatMoney(transfer.amount, group.currency)}</span>
                      <button className="small-button" onClick={() => markPaid(transfer)}>
                        Mark paid
                      </button>
                    </span>
                  </li>
                ))}
              </ul>
            )}
            <p className="muted small">Fewest payments worked out from every expense on this trip.</p>
          </div>

          <div className="card">
            <h2>Traveler balances</h2>
            <ul className="balance-list">
              {group.members.map((member) => {
                const balance = balances[member.id] ?? 0;
                return (
                  <li key={member.id}>
                    <span className="traveler">
                      <span className="avatar">{member.name.slice(0, 1).toUpperCase()}</span>
                      {member.name}
                      {member.id === group.meId && <span className="you-tag">you</span>}
                      <button
                        className="icon-button subtle"
                        aria-label={`Remove ${member.name}`}
                        onClick={() => onRemoveMember(member.id)}
                      >
                        ×
                      </button>
                    </span>
                    <span
                      className={
                        balance > 0 ? 'balance positive' : balance < 0 ? 'balance negative' : 'balance'
                      }
                    >
                      {balance === 0
                        ? formatMoney(0, group.currency)
                        : `${balance > 0 ? '+' : '−'}${formatMoney(Math.abs(balance), group.currency)}`}
                    </span>
                  </li>
                );
              })}
            </ul>
            <form className="member-add" onSubmit={addMember}>
              <input
                value={newMember}
                onChange={(event) => setNewMember(event.target.value)}
                placeholder="Add a traveler"
              />
              <button type="submit" className="ghost">
                Add
              </button>
            </form>
          </div>

          {group.settlements.length > 0 && (
            <div className="card">
              <h2>Recorded payments</h2>
              <ul className="settlement-list">
                {group.settlements.map((settlement) => (
                  <li key={settlement.id}>
                    <span>
                      {memberName(settlement.fromId)} → {memberName(settlement.toId)}
                      <span className="muted small"> · {formatDate(settlement.date)}</span>
                    </span>
                    <span className="transfer-actions">
                      <span className="amount">
                        {formatMoney(settlement.amount, group.currency)}
                      </span>
                      <button
                        className="icon-button danger"
                        aria-label="Delete payment"
                        onClick={() => onDeleteSettlement(settlement.id)}
                      >
                        ×
                      </button>
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </section>
      )}

      {receiptPreview && (
        <div
          className="receipt-modal"
          role="dialog"
          aria-label="Receipt photo"
          onClick={() => setReceiptPreview(null)}
        >
          <img src={receiptPreview} alt="Receipt" />
          <button
            className="ghost"
            onClick={(event) => {
              event.stopPropagation();
              setReceiptPreview(null);
            }}
          >
            Close
          </button>
        </div>
      )}

      <footer className="footer">
        <p>Saved on this device · works offline</p>
      </footer>
    </div>
  );
}
