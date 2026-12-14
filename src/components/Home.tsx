import { useState } from 'react';
import type { FormEvent } from 'react';
import { CURRENCIES, formatMoney } from '../lib/money';
import { computeBalances } from '../lib/settle';
import { APP_RELEASED, APP_VERSION } from '../lib/version';
import type { Group } from '../types';

type Props = {
  groups: Group[];
  onOpen: (groupId: string) => void;
  onCreate: (input: { name: string; currency: string; members: string[] }) => void;
  onDelete: (groupId: string) => void;
};

export default function Home({ groups, onOpen, onCreate, onDelete }: Props) {
  const [creating, setCreating] = useState(groups.length === 0);
  const [name, setName] = useState('');
  const [currency, setCurrency] = useState('EUR');
  const [members, setMembers] = useState<string[]>(['', '']);
  const [error, setError] = useState('');

  function updateMember(index: number, value: string) {
    setMembers((previous) => previous.map((member, i) => (i === index ? value : member)));
  }

  function submit(event: FormEvent) {
    event.preventDefault();
    const tripName = name.trim();
    const cleanMembers = members.map((member) => member.trim()).filter(Boolean);
    const unique = new Set(cleanMembers.map((member) => member.toLowerCase()));

    if (!tripName) return setError('Add a trip name.');
    if (cleanMembers.length < 2) return setError('Add at least two travelers.');
    if (unique.size !== cleanMembers.length) return setError('Traveler names must be different.');

    onCreate({ name: tripName, currency, members: cleanMembers });
    setName('');
    setMembers(['', '']);
    setError('');
    setCreating(false);
  }

  return (
    <div className="page">
      <span className="version-badge" title={`GoDutch ${APP_VERSION} · released ${APP_RELEASED}`}>
        v{APP_VERSION}
      </span>

      <header className="hero">
        <div className="brand">
          <img src={`${import.meta.env.BASE_URL}icon.svg`} alt="" width="36" height="36" />
          <span>GoDutch</span>
        </div>
        <h1>Split the trip. Keep the friends.</h1>
        <p>Log shared costs, see who owes whom, and settle up in the fewest payments. Works offline.</p>
      </header>

      {creating ? (
        <form className="card" onSubmit={submit}>
          <h2>New trip</h2>
          <label>
            Trip name
            <input
              value={name}
              onChange={(event) => setName(event.target.value)}
              placeholder="Lisbon, May"
              autoFocus
            />
          </label>

          <label>
            Currency
            <select value={currency} onChange={(event) => setCurrency(event.target.value)}>
              {CURRENCIES.map((item) => (
                <option key={item.code} value={item.code}>
                  {item.label}
                </option>
              ))}
            </select>
          </label>

          <fieldset className="members-field">
            <legend>Travelers</legend>
            {members.map((member, index) => (
              <div className="member-row" key={index}>
                <input
                  value={member}
                  onChange={(event) => updateMember(index, event.target.value)}
                  placeholder={`Traveler ${index + 1}`}
                />
                {members.length > 2 && (
                  <button
                    type="button"
                    className="icon-button"
                    aria-label={`Remove traveler ${index + 1}`}
                    onClick={() => setMembers((previous) => previous.filter((_, i) => i !== index))}
                  >
                    ×
                  </button>
                )}
              </div>
            ))}
            <button
              type="button"
              className="ghost"
              onClick={() => setMembers((previous) => [...previous, ''])}
            >
              + Add traveler
            </button>
          </fieldset>

          {error && <p className="error">{error}</p>}

          <div className="actions">
            {groups.length > 0 && (
              <button type="button" className="ghost" onClick={() => setCreating(false)}>
                Cancel
              </button>
            )}
            <button type="submit" className="primary">
              Start trip
            </button>
          </div>
        </form>
      ) : (
        <button className="primary wide" onClick={() => setCreating(true)}>
          + New trip
        </button>
      )}

      {groups.length > 0 && (
        <section className="trip-list">
          <h2>Your trips</h2>
          {groups.map((group) => {
            const balances = computeBalances(group);
            const total = group.expenses.reduce((sum, expense) => sum + expense.amount, 0);
            const settled = Object.values(balances).every((value) => value === 0);

            return (
              <article className="trip-card" key={group.id}>
                <button className="trip-open" onClick={() => onOpen(group.id)}>
                  <div className="trip-title">
                    <h3>{group.name}</h3>
                    <span className={settled ? 'badge settled' : 'badge open'}>
                      {settled ? 'Settled' : 'Open balance'}
                    </span>
                  </div>
                  <p className="muted">
                    {group.members.length} travelers · {group.expenses.length}{' '}
                    {group.expenses.length === 1 ? 'expense' : 'expenses'}
                  </p>
                  <p className="amount">{formatMoney(total, group.currency)}</p>
                </button>
                <button
                  className="icon-button danger"
                  aria-label={`Delete ${group.name}`}
                  onClick={() => onDelete(group.id)}
                >
                  ×
                </button>
              </article>
            );
          })}
        </section>
      )}

      <footer className="footer">
        <p>All data stays on this device. Add GoDutch to your home screen for offline use.</p>
      </footer>
    </div>
  );
}
