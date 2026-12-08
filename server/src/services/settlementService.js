/**
 * Settlement Engines:
 * 1. computeMinCashFlowPlan: Simplifies all group net balances into minimal transfers.
 * 2. computeDirectDebtsPlan: Computes exact pairwise who-owes-whom debts directly from bills.
 */

function distributePaise(totalPaise, weightedItems) {
  if (totalPaise <= 0 || weightedItems.length === 0) return [];
  const totalWeight = weightedItems.reduce((sum, item) => sum + item.weight, 0);
  if (totalWeight <= 0) return [];

  const floored = weightedItems.map((item, idx) => {
    const exact = (totalPaise * item.weight) / totalWeight;
    const base = Math.floor(exact);
    return {
      idx,
      id: item.id,
      amountPaise: base,
      fraction: exact - base,
    };
  });

  const currentSum = floored.reduce((acc, r) => acc + r.amountPaise, 0);
  const remainder = totalPaise - currentSum;

  const sorted = [...floored].sort((a, b) => {
    if (Math.abs(b.fraction - a.fraction) > 1e-9) return b.fraction - a.fraction;
    return a.idx - b.idx;
  });

  for (let i = 0; i < remainder; i += 1) {
    sorted[i % sorted.length].amountPaise += 1;
  }

  return floored.filter((r) => r.amountPaise > 0);
}

/**
 * Greedy Min-Cash-Flow algorithm: minimizes total number of transfers.
 */
export function computeMinCashFlowPlan(participantBalances = []) {
  const creditors = [];
  const debtors = [];

  for (const p of participantBalances) {
    if (p.netBalancePaise > 0) {
      creditors.push({
        participantId: p.participantId,
        name: p.name,
        upiId: p.upiId || '',
        avatarColor: p.avatarColor || '#4F46E5',
        remaining: p.netBalancePaise,
      });
    } else if (p.netBalancePaise < 0) {
      debtors.push({
        participantId: p.participantId,
        name: p.name,
        avatarColor: p.avatarColor || '#4F46E5',
        remaining: Math.abs(p.netBalancePaise),
      });
    }
  }

  const transfers = [];

  while (creditors.length > 0 && debtors.length > 0) {
    creditors.sort((a, b) => b.remaining - a.remaining || a.name.localeCompare(b.name));
    debtors.sort((a, b) => b.remaining - a.remaining || a.name.localeCompare(b.name));

    const creditor = creditors[0];
    const debtor = debtors[0];
    const transferAmount = Math.min(creditor.remaining, debtor.remaining);

    if (transferAmount <= 0) break;

    transfers.push({
      fromParticipantId: debtor.participantId,
      fromName: debtor.name,
      fromAvatarColor: debtor.avatarColor,
      toParticipantId: creditor.participantId,
      toName: creditor.name,
      toUpiId: creditor.upiId,
      toAvatarColor: creditor.avatarColor,
      amountPaise: transferAmount,
    });

    creditor.remaining -= transferAmount;
    debtor.remaining -= transferAmount;

    if (creditor.remaining === 0) creditors.shift();
    if (debtor.remaining === 0) debtors.shift();
  }

  return transfers;
}

/**
 * Computes exact pairwise who-owes-whom directly from each expense's payers & splits,
 * nets mutual A<->B debts, and subtracts recorded paid/confirmed settlements.
 */
export function computeDirectDebtsPlan({
  participants = [],
  expenses = [],
  splits = [],
  settlements = [],
}) {
  const pMap = new Map(participants.map((p) => [String(p._id || p.id), p]));

  const splitsByExpense = new Map();
  for (const s of splits) {
    const eid = String(s.expenseId);
    if (!splitsByExpense.has(eid)) splitsByExpense.set(eid, []);
    splitsByExpense.get(eid).push(s);
  }

  // Directed ledger: key "fromId->toId" => { amountPaise, items: [{ title, amountPaise }] }
  const edges = new Map();
  const addEdge = (fromId, toId, amountPaise, title) => {
    if (fromId === toId || amountPaise <= 0) return;
    const key = `${fromId}->${toId}`;
    if (!edges.has(key)) {
      edges.set(key, { amountPaise: 0, items: [] });
    }
    const entry = edges.get(key);
    entry.amountPaise += amountPaise;
    if (title) {
      entry.items.push({ title, amountPaise });
    }
  };

  for (const exp of expenses) {
    const eid = String(exp._id || exp.id);
    const expSplits = splitsByExpense.get(eid) || [];
    const netInExp = new Map();

    for (const payer of exp.payers || []) {
      const pid = String(payer.participantId?._id || payer.participantId);
      netInExp.set(pid, (netInExp.get(pid) || 0) + payer.amountPaise);
    }
    for (const sp of expSplits) {
      const pid = String(sp.participantId?._id || sp.participantId);
      netInExp.set(pid, (netInExp.get(pid) || 0) - sp.sharePaise);
    }

    const expCreditors = [];
    const expDebtors = [];
    for (const [pid, net] of netInExp.entries()) {
      if (net > 0) expCreditors.push({ id: pid, weight: net });
      else if (net < 0) expDebtors.push({ id: pid, debt: Math.abs(net) });
    }

    for (const debtor of expDebtors) {
      const slices = distributePaise(debtor.debt, expCreditors);
      for (const slice of slices) {
        addEdge(debtor.id, slice.id, slice.amountPaise, exp.title);
      }
    }
  }

  // Recorded paid/confirmed settlements offset A->B debt (equivalent to adding B->A credit)
  for (const st of settlements) {
    if (!['paid', 'confirmed'].includes(st.status)) continue;
    const fromId = String(st.fromParticipantId?._id || st.fromParticipantId);
    const toId = String(st.toParticipantId?._id || st.toParticipantId);
    addEdge(toId, fromId, st.amountPaise, null);
  }

  // Net mutual pairs {A, B}
  const processedPairs = new Set();
  const directTransfers = [];

  for (const key of edges.keys()) {
    const [a, b] = key.split('->');
    const pairKey = a < b ? `${a}|${b}` : `${b}|${a}`;
    if (processedPairs.has(pairKey)) continue;
    processedPairs.add(pairKey);

    const ab = edges.get(`${a}->${b}`) || { amountPaise: 0, items: [] };
    const ba = edges.get(`${b}->${a}`) || { amountPaise: 0, items: [] };
    const diff = ab.amountPaise - ba.amountPaise;

    if (diff === 0) continue;

    const fromId = diff > 0 ? a : b;
    const toId = diff > 0 ? b : a;
    const fromP = pMap.get(fromId);
    const toP = pMap.get(toId);
    const mainItems = diff > 0 ? ab.items : ba.items;
    const offsetItems = diff > 0 ? ba.items : ab.items;

    directTransfers.push({
      fromParticipantId: fromId,
      fromName: fromP?.name || 'Removed Member',
      fromAvatarColor: fromP?.avatarColor || '#4F46E5',
      toParticipantId: toId,
      toName: toP?.name || 'Removed Member',
      toUpiId: toP?.upiId || '',
      toAvatarColor: toP?.avatarColor || '#4F46E5',
      amountPaise: Math.abs(diff),
      breakdown: mainItems,
      offsetTotalPaise: offsetItems.reduce((sum, i) => sum + i.amountPaise, 0),
    });
  }

  directTransfers.sort((x, y) => y.amountPaise - x.amountPaise || x.fromName.localeCompare(y.fromName));
  return directTransfers;
}
