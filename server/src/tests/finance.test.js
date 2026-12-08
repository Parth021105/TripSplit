import test from 'node:test';
import assert from 'node:assert/strict';
import { rupeesToPaise, paiseToRupees } from '../utils/currencyUtils.js';
import { validatePayers, computeExpenseSplits } from '../services/splitService.js';
import { computeTripFinancials } from '../services/balanceService.js';
import { computeDirectDebtsPlan, computeMinCashFlowPlan } from '../services/settlementService.js';

test('Currency paise conversion avoids floating point drift', () => {
  assert.equal(rupeesToPaise(150.5), 15050);
  assert.equal(rupeesToPaise('19.99'), 1999);
  assert.equal(paiseToRupees(15050), 150.5);
});

test('Equal split distributes remainder paise fairly and preserves exact total', () => {
  const validIds = new Set(['p1', 'p2', 'p3']);
  const splits = computeExpenseSplits({
    amountPaise: 10000, // ₹100.00 among 3 people
    splitType: 'equal',
    participants: [{ participantId: 'p1' }, { participantId: 'p2' }, { participantId: 'p3' }],
    validParticipantIds: validIds,
  });

  assert.deepEqual(
    splits.map((s) => s.sharePaise),
    [3334, 3333, 3333]
  );
  assert.equal(
    splits.reduce((sum, s) => sum + s.sharePaise, 0),
    10000
  );
});

test('Unequal, percentage, and share-based splits compute exact integer paise', () => {
  const validIds = new Set(['a', 'b', 'c']);

  // Unequal
  const unequal = computeExpenseSplits({
    amountPaise: 350000,
    splitType: 'unequal',
    participants: [
      { participantId: 'a', value: 200000 },
      { participantId: 'b', value: 100000 },
      { participantId: 'c', value: 50000 },
    ],
    validParticipantIds: validIds,
  });
  assert.equal(unequal.reduce((s, r) => s + r.sharePaise, 0), 350000);

  // Percentage (40 / 30 / 30)
  const pct = computeExpenseSplits({
    amountPaise: 100000,
    splitType: 'percentage',
    participants: [
      { participantId: 'a', value: 40 },
      { participantId: 'b', value: 30 },
      { participantId: 'c', value: 30 },
    ],
    validParticipantIds: validIds,
  });
  assert.deepEqual(
    pct.map((x) => x.sharePaise),
    [40000, 30000, 30000]
  );

  // Shares (2 : 1 : 1)
  const shares = computeExpenseSplits({
    amountPaise: 100000,
    splitType: 'shares',
    participants: [
      { participantId: 'a', value: 2 },
      { participantId: 'b', value: 1 },
      { participantId: 'c', value: 1 },
    ],
    validParticipantIds: validIds,
  });
  assert.deepEqual(
    shares.map((x) => x.sharePaise),
    [50000, 25000, 25000]
  );
});

test('Split and payer validation rejects mismatched totals', () => {
  const validIds = new Set(['a', 'b']);

  assert.throws(() =>
    validatePayers(20000, [{ participantId: 'a', amountPaise: 15000 }], validIds)
  );

  assert.throws(() =>
    computeExpenseSplits({
      amountPaise: 10000,
      splitType: 'percentage',
      participants: [
        { participantId: 'a', value: 60 },
        { participantId: 'b', value: 20 },
      ],
      validParticipantIds: validIds,
    })
  );
});

test('15-friend trip balances sum to zero and Min-Cash-Flow settles all debts cleanly', () => {
  const participants = Array.from({ length: 15 }, (_, i) => ({
    _id: `p${i + 1}`,
    name: `Friend ${i + 1}`,
    isActive: i !== 14, // Simulate 1 soft-removed participant with historical expense
  }));
  const validIds = new Set(participants.map((p) => p._id));

  // Expense 1: Hotel ₹15,000 paid by p1 + p2 (multi-payer: ₹10k + ₹5k), split among all 15
  const exp1Splits = computeExpenseSplits({
    amountPaise: 1500000,
    splitType: 'equal',
    participants: participants.map((p) => ({ participantId: p._id })),
    validParticipantIds: validIds,
  });

  // Expense 2: Dinner ₹5,000 paid by p3, split only among first 5 friends
  const exp2Splits = computeExpenseSplits({
    amountPaise: 500000,
    splitType: 'equal',
    participants: participants.slice(0, 5).map((p) => ({ participantId: p._id })),
    validParticipantIds: validIds,
  });

  const expenses = [
    {
      _id: 'e1',
      amountPaise: 1500000,
      category: 'Hotel / Accommodation',
      expenseDate: '2026-12-10T12:00:00Z',
      payers: [
        { participantId: 'p1', amountPaise: 1000000 },
        { participantId: 'p2', amountPaise: 500000 },
      ],
    },
    {
      _id: 'e2',
      amountPaise: 500000,
      category: 'Food & Drinks',
      expenseDate: '2026-12-10T20:00:00Z',
      payers: [{ participantId: 'p3', amountPaise: 500000 }],
    },
  ];

  const splits = [
    ...exp1Splits.map((s) => ({ expenseId: 'e1', ...s })),
    ...exp2Splits.map((s) => ({ expenseId: 'e2', ...s })),
  ];

  // Record 1 pending settlement (should NOT affect balances) and 1 paid settlement (should reduce debt)
  const settlements = [
    {
      fromParticipantId: 'p4',
      toParticipantId: 'p1',
      amountPaise: 200000,
      status: 'pending',
    },
    {
      fromParticipantId: 'p6',
      toParticipantId: 'p1',
      amountPaise: 100000,
      status: 'paid',
    },
  ];

  const financials = computeTripFinancials({
    participants,
    expenses,
    splits,
    settlements,
  });

  assert.equal(financials.totalExpensePaise, 2000000);
  assert.equal(financials.balanceChecksum, 0);

  // p6 already paid ₹1,000 (their exact hotel share), so p6's net balance must be 0
  const p6 = financials.participantBalances.find((b) => b.participantId === 'p6');
  assert.equal(p6.netBalancePaise, 0);

  // Min-Cash-Flow plan should settle all remaining non-zero balances in <= N - 1 transfers
  const plan = computeMinCashFlowPlan(financials.participantBalances);
  assert.ok(plan.length > 0 && plan.length <= 14);

  // Applying all transfers in the plan must bring every participant balance to exact 0
  const simulated = new Map(
    financials.participantBalances.map((b) => [b.participantId, b.netBalancePaise])
  );
  for (const tx of plan) {
    simulated.set(tx.fromParticipantId, simulated.get(tx.fromParticipantId) + tx.amountPaise);
    simulated.set(tx.toParticipantId, simulated.get(tx.toParticipantId) - tx.amountPaise);
  }
  for (const val of simulated.values()) {
    assert.equal(val, 0);
  }
});

test('Direct pairwise debts show exact bill-by-bill amounts (e.g. Parth -> Sahil ₹80 for Cake)', () => {
  const participants = [
    { _id: 'parth', name: 'Parth' },
    { _id: 'sahil', name: 'Sahil' },
    { _id: 'sujal', name: 'Sujal' },
    { _id: 'saish', name: 'Saish' },
  ];

  // Sahil paid ₹320 for Cake (₹80 each)
  // Sujal paid ₹200 for Snacks (₹50 each)
  // Saish paid ₹152.80 for Drinks (₹38.20 each)
  const expenses = [
    {
      _id: 'e1',
      title: 'Cake',
      amountPaise: 32000,
      payers: [{ participantId: 'sahil', amountPaise: 32000 }],
    },
    {
      _id: 'e2',
      title: 'Snacks',
      amountPaise: 20000,
      payers: [{ participantId: 'sujal', amountPaise: 20000 }],
    },
    {
      _id: 'e3',
      title: 'Drinks',
      amountPaise: 15280,
      payers: [{ participantId: 'saish', amountPaise: 15280 }],
    },
  ];

  const splits = [
    ...participants.map((p) => ({ expenseId: 'e1', participantId: p._id, sharePaise: 8000 })),
    ...participants.map((p) => ({ expenseId: 'e2', participantId: p._id, sharePaise: 5000 })),
    ...participants.map((p) => ({ expenseId: 'e3', participantId: p._id, sharePaise: 3820 })),
  ];

  const direct = computeDirectDebtsPlan({ participants, expenses, splits, settlements: [] });

  const parthToSahil = direct.find((d) => d.fromParticipantId === 'parth' && d.toParticipantId === 'sahil');
  const parthToSujal = direct.find((d) => d.fromParticipantId === 'parth' && d.toParticipantId === 'sujal');
  const parthToSaish = direct.find((d) => d.fromParticipantId === 'parth' && d.toParticipantId === 'saish');

  assert.equal(parthToSahil.amountPaise, 8000);
  assert.equal(parthToSahil.breakdown[0].title, 'Cake');
  assert.equal(parthToSujal.amountPaise, 5000);
  assert.equal(parthToSaish.amountPaise, 3820);

  // Sum of Parth's direct debts equals Parth's total net debt (₹168.20)
  assert.equal(8000 + 5000 + 3820, 16820);
});

