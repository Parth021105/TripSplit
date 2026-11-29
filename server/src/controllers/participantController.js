import TripParticipant from '../models/TripParticipant.js';
import User from '../models/User.js';
import ApiError from '../utils/ApiError.js';
import asyncHandler from '../utils/asyncHandler.js';
import { loadTripFinancialSnapshot } from '../services/tripDataHelper.js';
import { formatCurrencyFromPaise } from '../utils/currencyUtils.js';

/**
 * GET /api/trips/:tripId/participants
 */
export const getParticipants = asyncHandler(async (req, res) => {
  const { participants, financials } = await loadTripFinancialSnapshot(req.trip._id);
  const balanceMap = new Map(
    financials.participantBalances.map((b) => [b.participantId, b])
  );

  const enriched = participants.map((p) => {
    const bal = balanceMap.get(String(p._id));
    return {
      ...p,
      id: p._id,
      totalPaidPaise: bal?.totalPaidPaise || 0,
      totalSharePaise: bal?.totalSharePaise || 0,
      netBalancePaise: bal?.netBalancePaise || 0,
      owesPaise: bal?.owesPaise || 0,
      receivesPaise: bal?.receivesPaise || 0,
    };
  });

  res.status(200).json({
    success: true,
    participants: enriched,
  });
});

/**
 * POST /api/trips/:tripId/participants
 * Supports adding a single participant or batch-adding an array of names/objects.
 */
export const addParticipant = asyncHandler(async (req, res) => {
  const items = Array.isArray(req.body.participants)
    ? req.body.participants
    : [req.body];

  if (items.length === 0) {
    throw new ApiError(400, 'Provide at least one participant to add.');
  }

  const created = [];

  for (const item of items) {
    const name = String(item.name || '').trim();
    if (!name) {
      throw new ApiError(400, 'Participant full name is required.');
    }

    const email = String(item.email || '').toLowerCase().trim();
    const phone = String(item.phone || '').trim();
    const upiId = String(item.upiId || '').trim();
    const role = item.role === 'admin' && req.participant.role === 'owner' ? 'admin' : 'member';

    let linkedUserId = null;
    if (email) {
      const existingUser = await User.findOne({ email }).select('_id upiId phone').lean();
      if (existingUser) {
        // Avoid linking the same user twice to the same trip
        const duplicateMember = await TripParticipant.findOne({
          tripId: req.trip._id,
          userId: existingUser._id,
          isActive: true,
        });
        if (duplicateMember) {
          throw new ApiError(409, `${name} (${email}) is already an active participant in this trip.`);
        }
        linkedUserId = existingUser._id;
      }
    }

    const participant = await TripParticipant.create({
      tripId: req.trip._id,
      userId: linkedUserId,
      name,
      email,
      phone,
      upiId,
      role,
      isActive: true,
    });

    created.push({ ...participant.toObject(), id: participant._id });
  }

  res.status(201).json({
    success: true,
    message:
      created.length === 1
        ? `${created[0].name} added to trip.`
        : `${created.length} participants added to trip.`,
    participants: created,
  });
});

/**
 * PUT /api/trips/:tripId/participants/:participantId
 */
export const updateParticipant = asyncHandler(async (req, res) => {
  const { participantId } = req.params;
  const target = await TripParticipant.findOne({
    _id: participantId,
    tripId: req.trip._id,
  });

  if (!target) {
    throw new ApiError(404, 'Participant not found in this trip.');
  }

  const { name, email, phone, upiId, role } = req.body;

  if (name !== undefined) {
    if (!name.trim()) throw new ApiError(400, 'Participant name cannot be empty.');
    target.name = name.trim();
  }
  if (email !== undefined) target.email = email.toLowerCase().trim();
  if (phone !== undefined) target.phone = phone.trim();
  if (upiId !== undefined) target.upiId = upiId.trim();

  if (role !== undefined && role !== target.role) {
    if (req.participant.role !== 'owner') {
      throw new ApiError(403, 'Only the trip owner can change participant roles.');
    }
    if (target.role === 'owner') {
      throw new ApiError(400, 'Cannot downgrade the trip owner role.');
    }
    if (!['admin', 'member'].includes(role)) {
      throw new ApiError(400, 'Role must be admin or member.');
    }
    target.role = role;
  }

  await target.save();

  res.status(200).json({
    success: true,
    message: 'Participant updated.',
    participant: { ...target.toObject(), id: target._id },
  });
});

/**
 * DELETE /api/trips/:tripId/participants/:participantId
 * Soft-removes participant so historical expenses & settlements stay intact.
 */
export const removeParticipant = asyncHandler(async (req, res) => {
  const { participantId } = req.params;
  const target = await TripParticipant.findOne({
    _id: participantId,
    tripId: req.trip._id,
  });

  if (!target) {
    throw new ApiError(404, 'Participant not found.');
  }
  if (target.role === 'owner') {
    throw new ApiError(400, 'The trip owner cannot be removed.');
  }

  target.isActive = false;
  await target.save();

  res.status(200).json({
    success: true,
    message: `${target.name} removed from active list (historical records preserved).`,
  });
});

/**
 * POST /api/trips/:tripId/participants/:participantId/restore
 */
export const restoreParticipant = asyncHandler(async (req, res) => {
  const { participantId } = req.params;
  const target = await TripParticipant.findOne({
    _id: participantId,
    tripId: req.trip._id,
  });

  if (!target) {
    throw new ApiError(404, 'Participant not found.');
  }

  target.isActive = true;
  await target.save();

  res.status(200).json({
    success: true,
    message: `${target.name} restored to trip.`,
    participant: { ...target.toObject(), id: target._id },
  });
});

/**
 * GET /api/trips/:tripId/participants/:participantId/summary
 * Complete financial summary, balance explanation, expenses, and settlements for one person.
 */
export const getParticipantSummary = asyncHandler(async (req, res) => {
  const { participantId } = req.params;
  const { participants, expenses, splits, settlements, financials } =
    await loadTripFinancialSnapshot(req.trip._id);

  const participant = participants.find((p) => String(p._id) === String(participantId));
  if (!participant) {
    throw new ApiError(404, 'Participant not found in this trip.');
  }

  const participantMap = new Map(participants.map((p) => [String(p._id), p]));
  const summary = financials.participantBalances.find(
    (b) => b.participantId === String(participantId)
  );

  // Build splits lookup by expense
  const splitsByExpense = new Map();
  for (const s of splits) {
    const eid = String(s.expenseId);
    if (!splitsByExpense.has(eid)) splitsByExpense.set(eid, []);
    splitsByExpense.get(eid).push(s);
  }

  // Expenses where participant paid OR had a split share
  const participantExpenses = [];
  for (const exp of expenses) {
    const eid = String(exp._id);
    const paidEntry = (exp.payers || []).find(
      (py) => String(py.participantId) === String(participantId)
    );
    const expSplits = splitsByExpense.get(eid) || [];
    const shareEntry = expSplits.find(
      (sp) => String(sp.participantId) === String(participantId)
    );

    if (paidEntry || shareEntry) {
      participantExpenses.push({
        id: eid,
        title: exp.title,
        category: exp.category,
        amountPaise: exp.amountPaise,
        expenseDate: exp.expenseDate,
        splitType: exp.splitType,
        paidByMePaise: paidEntry ? paidEntry.amountPaise : 0,
        mySharePaise: shareEntry ? shareEntry.sharePaise : 0,
        payers: (exp.payers || []).map((py) => ({
          participantId: String(py.participantId),
          name: participantMap.get(String(py.participantId))?.name || 'Unknown',
          amountPaise: py.amountPaise,
        })),
      });
    }
  }

  // Settlements involving this participant
  const participantSettlements = settlements
    .filter(
      (st) =>
        String(st.fromParticipantId) === String(participantId) ||
        String(st.toParticipantId) === String(participantId)
    )
    .map((st) => ({
      ...st,
      id: st._id,
      fromName: participantMap.get(String(st.fromParticipantId))?.name || 'Unknown',
      toName: participantMap.get(String(st.toParticipantId))?.name || 'Unknown',
    }));

  const cur = req.trip.currency || 'INR';
  const explanation = [
    `Paid across trip expenses: ${formatCurrencyFromPaise(summary.totalPaidPaise, cur)}`,
    `Total share of expenses: ${formatCurrencyFromPaise(summary.totalSharePaise, cur)}`,
    `Expense balance (Paid − Share): ${formatCurrencyFromPaise(summary.expenseNetPaise, cur)}`,
    `Settlements paid out: +${formatCurrencyFromPaise(summary.settlementsPaidPaise, cur)}`,
    `Settlements received: -${formatCurrencyFromPaise(summary.settlementsReceivedPaise, cur)}`,
    `Final Net Balance: ${formatCurrencyFromPaise(summary.netBalancePaise, cur)}`,
  ];

  res.status(200).json({
    success: true,
    trip: {
      id: req.trip._id,
      name: req.trip.name,
      currency: cur,
    },
    participant: { ...participant, id: participant._id },
    summary,
    explanation,
    expenses: participantExpenses,
    settlements: participantSettlements,
  });
});

