import { useEffect, useState } from 'react';
import Home from './components/Home';
import GroupView from './components/GroupView';
import { loadData, saveData, uid } from './lib/storage';
import type { AppData, Expense, Group, Settlement } from './types';

export default function App() {
  const [data, setData] = useState<AppData>(() => loadData());
  const [activeGroupId, setActiveGroupId] = useState<string | null>(null);

  useEffect(() => {
    saveData(data);
  }, [data]);

  const activeGroup = data.groups.find((group) => group.id === activeGroupId) ?? null;

  function updateGroup(groupId: string, update: (group: Group) => Group) {
    setData((previous) => ({
      ...previous,
      groups: previous.groups.map((group) => (group.id === groupId ? update(group) : group)),
    }));
  }

  function createGroup(input: { name: string; currency: string; members: string[] }) {
    const group: Group = {
      id: uid(),
      name: input.name,
      currency: input.currency,
      members: input.members.map((name) => ({ id: uid(), name })),
      expenses: [],
      settlements: [],
      createdAt: new Date().toISOString(),
    };
    setData((previous) => ({ ...previous, groups: [group, ...previous.groups] }));
    setActiveGroupId(group.id);
  }

  function deleteGroup(groupId: string) {
    if (!window.confirm('Delete this trip and all its expenses? This cannot be undone.')) return;
    setData((previous) => ({
      ...previous,
      groups: previous.groups.filter((group) => group.id !== groupId),
    }));
    setActiveGroupId(null);
  }

  function addExpense(groupId: string, expense: Omit<Expense, 'id'>) {
    updateGroup(groupId, (group) => ({
      ...group,
      expenses: [{ ...expense, id: uid() }, ...group.expenses],
    }));
  }

  function deleteExpense(groupId: string, expenseId: string) {
    updateGroup(groupId, (group) => ({
      ...group,
      expenses: group.expenses.filter((expense) => expense.id !== expenseId),
    }));
  }

  function updateExpense(groupId: string, expenseId: string, changes: Omit<Expense, 'id'>) {
    updateGroup(groupId, (group) => ({
      ...group,
      expenses: group.expenses.map((expense) =>
        expense.id === expenseId ? { ...changes, id: expenseId } : expense,
      ),
    }));
  }

  function setMyMember(groupId: string, memberId: string | undefined) {
    updateGroup(groupId, (group) => ({ ...group, meId: memberId }));
  }

  function addSettlement(groupId: string, settlement: Omit<Settlement, 'id'>) {
    updateGroup(groupId, (group) => ({
      ...group,
      settlements: [{ ...settlement, id: uid() }, ...group.settlements],
    }));
  }

  function deleteSettlement(groupId: string, settlementId: string) {
    updateGroup(groupId, (group) => ({
      ...group,
      settlements: group.settlements.filter((settlement) => settlement.id !== settlementId),
    }));
  }

  function addMember(groupId: string, name: string) {
    updateGroup(groupId, (group) => ({
      ...group,
      members: [...group.members, { id: uid(), name }],
    }));
  }

  function removeMember(groupId: string, memberId: string) {
    updateGroup(groupId, (group) => {
      const used =
        group.expenses.some(
          (expense) => expense.paidBy === memberId || expense.participantIds.includes(memberId),
        ) || group.settlements.some((item) => item.fromId === memberId || item.toId === memberId);
      if (used) {
        window.alert('This traveler appears in expenses or payments. Remove those entries first.');
        return group;
      }
      return {
        ...group,
        meId: group.meId === memberId ? undefined : group.meId,
        members: group.members.filter((member) => member.id !== memberId),
      };
    });
  }

  if (activeGroup) {
    return (
      <GroupView
        group={activeGroup}
        onBack={() => setActiveGroupId(null)}
        onAddExpense={(expense) => addExpense(activeGroup.id, expense)}
        onDeleteExpense={(expenseId) => deleteExpense(activeGroup.id, expenseId)}
        onUpdateExpense={(expenseId, changes) => updateExpense(activeGroup.id, expenseId, changes)}
        onSetMyMember={(memberId) => setMyMember(activeGroup.id, memberId)}
        onAddSettlement={(settlement) => addSettlement(activeGroup.id, settlement)}
        onDeleteSettlement={(settlementId) => deleteSettlement(activeGroup.id, settlementId)}
        onAddMember={(name) => addMember(activeGroup.id, name)}
        onRemoveMember={(memberId) => removeMember(activeGroup.id, memberId)}
        onDeleteGroup={() => deleteGroup(activeGroup.id)}
      />
    );
  }

  return (
    <Home
      groups={data.groups}
      onOpen={(groupId) => setActiveGroupId(groupId)}
      onCreate={createGroup}
      onDelete={deleteGroup}
    />
  );
}
