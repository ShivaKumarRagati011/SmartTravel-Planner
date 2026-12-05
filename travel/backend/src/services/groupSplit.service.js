export function calculateSplit(members, expenses) {
  if (!members || !members.length) return { totalExpense: 0, perPerson: 0, balances: [], settlements: [], error: 'No members' };
  const totalExpense = expenses.reduce((s, e) => s + (Number(e.amount) || 0), 0);
  const perPerson = Math.round(totalExpense / members.length);
  const paid = {};
  members.forEach(m => paid[m] = 0);
  expenses.forEach(e => { const who = e.paidBy; if (who && paid[who] !== undefined) paid[who] += Number(e.amount) || 0; });
  const balances = members.map(m => {
    const balance = (paid[m] || 0) - perPerson;
    return { member: m, paid: paid[m] || 0, owes: perPerson, balance,
      status: balance > 0 ? 'receives' : balance < 0 ? 'owes' : 'settled' };
  });
  const debtors   = balances.filter(b => b.balance < -1).map(b => ({ member: b.member, amount: -b.balance })).sort((a,b) => b.amount - a.amount);
  const creditors = balances.filter(b => b.balance > 1).map(b => ({ member: b.member, amount: b.balance })).sort((a,b) => b.amount - a.amount);
  const settlements = [];
  let i = 0, j = 0;
  while (i < debtors.length && j < creditors.length) {
    const d = debtors[i], c = creditors[j];
    const amt = Math.min(d.amount, c.amount);
    if (amt > 1) settlements.push({ from: d.member, to: c.member, amount: Math.round(amt) });
    d.amount -= amt; c.amount -= amt;
    if (d.amount < 1) i++;
    if (c.amount < 1) j++;
  }
  return { totalExpense, perPerson, memberCount: members.length, balances, settlements };
}
