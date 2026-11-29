/**
 * Pure financial balance & analytics aggregator for a trip.
 * Operates exclusively in integer paise so sum(netBalancePaise) === 0 always holds.
 */

export function computeTripFinancials({
  participants = [],
  expenses = [],
  splits = [],
  settlements = [],
}) {
  const statsByParticipant = new Map();

  for (const p of participants) {
    const pid = String(p._id || p.id);
    statsByParticipant.set(pid, {
      participantId: pid,
      userId: p.userId ? String(p.userId) : null,
      name: p.name,
      email: p.email || '',
      phone: p.phone || '',
      upiId: p.upiId || '',
      avatarColor: p.avatarColor || '#4F46E5',
      role: p.role || 'member',
      isActive: p.isActive !== false,
      totalPaidPaise: 0,
      totalSharePaise: 0,
      expenseNetPaise: 0,
      settlementsPaidPaise: 0,
      settlementsReceivedPaise: 0,
      netBalancePaise: 0,
      owesPaise: 0,
      receivesPaise: 0,
    });
  }

  let totalExpensePaise = 0;
  const categoryTotals = new Map();
  const dailyTotals = new Map();

  for (const exp of expenses) {
    totalExpensePaise += exp.amountPaise;

    // Category aggregation
    const cat = exp.category || 'Miscellaneous';
    categoryTotals.set(cat, (categoryTotals.get(cat) || 0) + exp.amountPaise);

    // Daily timeline aggregation (YYYY-MM-DD)
    const dayKey = new Date(exp.expenseDate || exp.createdAt).toISOString().split('T')[0];
    dailyTotals.set(dayKey, (dailyTotals.get(dayKey) || 0) + exp.amountPaise);

    // Payers
    for (const payer of exp.payers || []) {
      const pid = String(payer.participantId?._id || payer.participantId);
      const entry = statsByParticipant.get(pid);
      if (entry) {
        entry.totalPaidPaise += payer.amountPaise;
      }
    }
  }

  for (const split of splits) {
    const pid = String(split.participantId?._id || split.participantId);
    const entry = statsByParticipant.get(pid);
    if (entry) {
      entry.totalSharePaise += split.sharePaise;
    }
  }

  // Only settlements marked 'paid' or 'confirmed' reduce outstanding debts.
  // Pending settlement records remain suggested/unpaid until executed.
  for (const st of settlements) {
    if (!['paid', 'confirmed'].includes(st.status)) continue;
    const fromId = String(st.fromParticipantId?._id || st.fromParticipantId);
    const toId = String(st.toParticipantId?._id || st.toParticipantId);
    const fromEntry = statsByParticipant.get(fromId);
    const toEntry = statsByParticipant.get(toId);
    if (fromEntry) fromEntry.settlementsPaidPaise += st.amountPaise;
    if (toEntry) toEntry.settlementsReceivedPaise += st.amountPaise;
  }

  const participantBalances = [];
  let balanceChecksum = 0;

  for (const entry of statsByParticipant.values()) {
    entry.expenseNetPaise = entry.totalPaidPaise - entry.totalSharePaise;
    entry.netBalancePaise =
      entry.expenseNetPaise + entry.settlementsPaidPaise - entry.settlementsReceivedPaise;
    entry.owesPaise = entry.netBalancePaise < 0 ? Math.abs(entry.netBalancePaise) : 0;
    entry.receivesPaise = entry.netBalancePaise > 0 ? entry.netBalancePaise : 0;

    balanceChecksum += entry.netBalancePaise;
    participantBalances.push(entry);
  }

  const categoryBreakdown = Array.from(categoryTotals.entries())
    .map(([category, amountPaise]) => ({
      category,
      amountPaise,
      percentage:
        totalExpensePaise > 0
          ? Number(((amountPaise / totalExpensePaise) * 100).toFixed(1))
          : 0,
    }))
    .sort((a, b) => b.amountPaise - a.amountPaise);

  const dailyTimeline = Array.from(dailyTotals.entries())
    .map(([date, amountPaise]) => ({ date, amountPaise }))
    .sort((a, b) => a.date.localeCompare(b.date));

  const topSpenders = [...participantBalances]
    .sort((a, b) => b.totalPaidPaise - a.totalPaidPaise)
    .slice(0, 5);

  return {
    totalExpensePaise,
    expenseCount: expenses.length,
    balanceChecksum,
    participantBalances,
    analytics: {
      categoryBreakdown,
      dailyTimeline,
      topSpenders,
    },
  };
}

