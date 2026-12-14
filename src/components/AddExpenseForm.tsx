import { useState } from 'react';
import type { ChangeEvent, FormEvent } from 'react';
import { CATEGORIES } from '../lib/categories';
import { formatMoney, parseAmountToCents, todayISO } from '../lib/money';
import { compressImage } from '../lib/receipt';
import { expenseShares, splitAmount } from '../lib/settle';
import type { Expense, Member, SplitMode } from '../types';

type Props = {
  members: Member[];
  currency: string;
  initial?: Expense;
  onSubmit: (expense: Omit<Expense, 'id'>) => void;
  onCancel: () => void;
};

const MODES: { value: SplitMode; label: string; hint: string }[] = [
  { value: 'equal', label: 'Equal', hint: 'Everyone on the trip pays the same part.' },
  {
    value: 'participants',
    label: 'Select people',
    hint: 'Pick the travelers below, then split evenly between them.',
  },
  { value: 'exact', label: 'Exact amounts', hint: 'Type the exact amount for each traveler.' },
  {
    value: 'percent',
    label: 'Percentages',
    hint: 'Give each traveler a percentage. The total must be 100%.',
  },
  {
    value: 'shares',
    label: 'Shares',
    hint: 'Give each traveler a number of shares. More shares means a bigger part.',
  },
];

export default function AddExpenseForm({ members, currency, initial, onSubmit, onCancel }: Props) {
  const [description, setDescription] = useState(initial?.description ?? '');
  const [amount, setAmount] = useState(initial ? (initial.amount / 100).toFixed(2) : '');
  const [paidBy, setPaidBy] = useState(initial?.paidBy ?? members[0]?.id ?? '');
  const [category, setCategory] = useState(initial?.category ?? 'food');
  const [note, setNote] = useState(initial?.note ?? '');
  const [receipt, setReceipt] = useState<string | undefined>(initial?.receipt);
  const [splitMode, setSplitMode] = useState<SplitMode>(initial?.split?.mode ?? 'participants');
  const [participantIds, setParticipantIds] = useState<string[]>(
    initial ? initial.participantIds : members.map((member) => member.id),
  );
  const [values, setValues] = useState<Record<string, string>>(() => initialValues(initial));
  const [date, setDate] = useState(toDateInput(initial?.date));
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const allIds = members.map((member) => member.id);
  const splitIds = splitMode === 'equal' ? allIds : participantIds;

  function toggleParticipant(memberId: string) {
    setParticipantIds((previous) =>
      previous.includes(memberId)
        ? previous.filter((id) => id !== memberId)
        : [...previous, memberId],
    );
  }

  function changeMode(mode: SplitMode) {
    setSplitMode(mode);
    setError('');
    if (mode === 'equal' || mode === 'participants') return;

    const cents = parseAmountToCents(amount);
    if (cents === null) return;
    const ids = participantIds.length ? participantIds : allIds;
    const next: Record<string, string> = {};

    if (mode === 'exact') {
      const parts = splitAmount(cents, ids.length);
      ids.forEach((id, index) => {
        next[id] = ((parts[index] ?? 0) / 100).toFixed(2);
      });
    } else if (mode === 'percent') {
      const parts = splitAmount(10000, ids.length);
      ids.forEach((id, index) => {
        next[id] = String((parts[index] ?? 0) / 100);
      });
    } else {
      ids.forEach((id) => {
        next[id] = '1';
      });
    }
    setValues(next);
  }

  function setValue(memberId: string, input: string) {
    setValues((previous) => ({ ...previous, [memberId]: input }));
  }

  async function pickReceipt(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setError('Choose an image file.');
      return;
    }
    if (file.size > 20_000_000) {
      setError('That photo is too large. Choose one under 20 MB.');
      return;
    }
    setBusy(true);
    try {
      setReceipt(await compressImage(file));
      setError('');
    } catch {
      setError('Could not read that photo. Try another one.');
    } finally {
      setBusy(false);
    }
  }

  function submit(event: FormEvent) {
    event.preventDefault();
    const cents = parseAmountToCents(amount);
    if (!description.trim()) return setError('Add a description.');
    if (cents === null) return setError('Enter an amount greater than zero, like 24.50.');
    if (!paidBy) return setError('Choose who paid.');
    if (splitIds.length === 0) return setError('Choose at least one person to split between.');

    const splitValues: Record<string, number> = {};

    if (splitMode === 'exact') {
      let sum = 0;
      for (const id of splitIds) {
        const part = parseUnitsInput(values[id] ?? '');
        if (part === null) return setError('Exact amounts must be numbers, like 12.50.');
        splitValues[id] = part;
        sum += part;
      }
      if (sum !== cents) {
        return setError(
          `Exact amounts add up to ${formatMoney(sum, currency)}. They must add up to ${formatMoney(cents, currency)}.`,
        );
      }
    }

    if (splitMode === 'percent') {
      let sum = 0;
      for (const id of splitIds) {
        const part = parseUnitsInput(values[id] ?? '');
        if (part === null) return setError('Percentages must be numbers, like 25 or 12.5.');
        splitValues[id] = part;
        sum += part;
      }
      if (sum !== 10000) {
        return setError(`Percentages add up to ${sum / 100}%. They must add up to 100%.`);
      }
    }

    if (splitMode === 'shares') {
      let sum = 0;
      for (const id of splitIds) {
        const part = parseSharesInput(values[id] ?? '');
        if (part === null) return setError('Shares must be whole numbers.');
        splitValues[id] = part;
        sum += part;
      }
      if (sum <= 0) return setError('Give at least one share to someone.');
    }

    onSubmit({
      description: description.trim(),
      amount: cents,
      paidBy,
      participantIds: splitIds,
      date: new Date(`${date}T12:00:00`).toISOString(),
      category,
      note: note.trim() || undefined,
      receipt,
      split: { mode: splitMode, values: splitValues },
    });
  }

  const preview = buildPreview();

  function buildPreview() {
    const cents = parseAmountToCents(amount);
    if (cents === null || splitIds.length === 0) return null;
    const previewValues: Record<string, number> = {};
    for (const id of splitIds) {
      const raw = values[id] ?? '';
      const parsed =
        splitMode === 'shares' ? parseSharesInput(raw) : parseUnitsInput(raw);
      previewValues[id] = parsed ?? 0;
    }
    const draft: Expense = {
      id: 'preview',
      description: '',
      amount: cents,
      paidBy,
      participantIds: splitIds,
      date: '',
      split: { mode: splitMode, values: previewValues },
    };
    return { ids: splitIds, shares: expenseShares(draft) };
  }

  return (
    <form className="card" onSubmit={submit}>
      <h2>{initial ? 'Edit expense' : 'Add expense'}</h2>

      <label>
        What was it?
        <input
          value={description}
          onChange={(event) => setDescription(event.target.value)}
          placeholder="Dinner, taxi, museum tickets"
          autoFocus
        />
      </label>

      <div className="grid-2">
        <label>
          Amount ({currency})
          <input
            value={amount}
            onChange={(event) => setAmount(event.target.value)}
            inputMode="decimal"
            placeholder="24.50"
          />
        </label>
        <label>
          Date
          <input type="date" value={date} onChange={(event) => setDate(event.target.value)} />
        </label>
      </div>

      <div className="grid-2">
        <label>
          Category
          <select value={category} onChange={(event) => setCategory(event.target.value)}>
            {CATEGORIES.map((item) => (
              <option key={item.value} value={item.value}>
                {item.emoji} {item.label}
              </option>
            ))}
          </select>
        </label>
        <label>
          Paid by
          <select value={paidBy} onChange={(event) => setPaidBy(event.target.value)}>
            {members.map((member) => (
              <option key={member.id} value={member.id}>
                {member.name}
              </option>
            ))}
          </select>
        </label>
      </div>

      <label>
        Note (optional)
        <input
          value={note}
          onChange={(event) => setNote(event.target.value)}
          placeholder="Split the wine 50/50, tip included"
        />
      </label>

      <label>
        Receipt photo (optional)
        <input type="file" accept="image/*" onChange={pickReceipt} />
      </label>
      {busy && <p className="muted small">Saving photo…</p>}
      {receipt && (
        <div className="receipt-edit">
          <img src={receipt} alt="Receipt" />
          <button type="button" className="ghost" onClick={() => setReceipt(undefined)}>
            Remove photo
          </button>
        </div>
      )}

      <fieldset className="members-field">
        <legend>How to split</legend>
        <div className="chips">
          {MODES.map((mode) => (
            <button
              type="button"
              key={mode.value}
              className={splitMode === mode.value ? 'chip active' : 'chip'}
              aria-pressed={splitMode === mode.value}
              onClick={() => changeMode(mode.value)}
            >
              {mode.label}
            </button>
          ))}
        </div>
        <p className="muted small">{MODES.find((mode) => mode.value === splitMode)?.hint}</p>

        {splitMode !== 'equal' && (
          <div className="chips">
            {members.map((member) => {
              const active = participantIds.includes(member.id);
              return (
                <button
                  type="button"
                  key={member.id}
                  className={active ? 'chip active' : 'chip'}
                  aria-pressed={active}
                  onClick={() => toggleParticipant(member.id)}
                >
                  {member.name}
                </button>
              );
            })}
          </div>
        )}
      </fieldset>

      {(splitMode === 'exact' || splitMode === 'percent' || splitMode === 'shares') &&
        splitIds.length > 0 && (
          <div className="split-values">
            {splitIds.map((id) => {
              const member = members.find((item) => item.id === id);
              if (!member) return null;
              return (
                <label className="value-row" key={id}>
                  <span>{member.name}</span>
                  <input
                    value={values[id] ?? ''}
                    onChange={(event) => setValue(id, event.target.value)}
                    inputMode={splitMode === 'shares' ? 'numeric' : 'decimal'}
                    placeholder={splitMode === 'percent' ? '50' : splitMode === 'shares' ? '1' : '12.50'}
                  />
                  <span className="value-unit">
                    {splitMode === 'percent' ? '%' : splitMode === 'shares' ? 'shares' : currency}
                  </span>
                </label>
              );
            })}
          </div>
        )}

      {preview && (
        <div className="split-preview">
          <p className="muted small">Each person's part</p>
          <ul>
            {preview.ids.map((id) => (
              <li key={id}>
                <span>{members.find((member) => member.id === id)?.name ?? 'Traveler'}</span>
                <span className="amount">{formatMoney(preview.shares[id] ?? 0, currency)}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {error && <p className="error">{error}</p>}

      <div className="actions">
        <button type="button" className="ghost" onClick={onCancel}>
          Cancel
        </button>
        <button type="submit" className="primary" disabled={busy}>
          {initial ? 'Save changes' : 'Save expense'}
        </button>
      </div>
    </form>
  );
}

function parseUnitsInput(input: string): number | null {
  const value = input.trim().replace(',', '.');
  if (value === '') return 0;
  if (!/^\d+(\.\d{0,2})?$/.test(value)) return null;
  const [whole, fraction = ''] = value.split('.');
  return Number(whole) * 100 + Number((fraction + '00').slice(0, 2));
}

function parseSharesInput(input: string): number | null {
  const value = input.trim();
  if (value === '') return 0;
  if (!/^\d{1,4}$/.test(value)) return null;
  return Number(value);
}

function initialValues(expense?: Expense): Record<string, string> {
  const result: Record<string, string> = {};
  if (!expense?.split) return result;
  for (const [id, value] of Object.entries(expense.split.values)) {
    if (expense.split.mode === 'exact') result[id] = (value / 100).toFixed(2);
    else if (expense.split.mode === 'percent') result[id] = String(value / 100);
    else if (expense.split.mode === 'shares') result[id] = String(value);
  }
  return result;
}

function toDateInput(iso?: string): string {
  if (!iso) return todayISO();
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return todayISO();
  const offset = date.getTimezoneOffset() * 60000;
  return new Date(date.getTime() - offset).toISOString().slice(0, 10);
}
