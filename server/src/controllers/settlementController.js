import Settlement from '../models/Settlement.js';
import TripParticipant from '../models/TripParticipant.js';
import ApiError from '../utils/ApiError.js';
import asyncHandler from '../utils/asyncHandler.js';
import { loadTripFinancialSnapshot } from '../services/tripDataHelper.js';
import {
  computeDirectDebtsPlan,
  computeMinCashFlowPlan,
} from '../services/settlementService.js';
import { notifyUser } from '../services/notificationService.js';
import { formatCurrencyFromPaise } from '../utils/currencyUtils.js';

/**
 * GET /api/trips/:tripId/settlements
 * Returns optimized Min-Cash-Flow suggested transfers, recorded settlements, and balances.
 */
export const getSettlementOverview = asyncHandler(async (req, res) => {
  const { participants, expenses, splits, settlements, financials } =
    await loadTripFinancialSnapshot(req.trip._id);
  const participantMap = new Map(participants.map((p) => [String(p._id), p]));

  const suggestedPlan = computeMinCashFlowPlan(financials.participantBalances);
  const directDebts = computeDirectDebtsPlan({
    participants,
    expenses,
    splits,
    settlements,
  });

  const enrichedSettlements = settlements.map((st) => {
    const fromP = participantMap.get(String(st.fromParticipantId));
    const toP = participantMap.get(String(st.toParticipantId));
    return {
      ...st,
      id: st._id,
      fromName: fromP?.name || 'Removed Member',
      fromUserId: fromP?.userId ? String(fromP.userId) : null,
      toName: toP?.name || 'Removed Member',
      toUpiId: toP?.upiId || '',
      toUserId: toP?.userId ? String(toP.userId) : null,
    };
  });

  res.status(200).json({
    success: true,
    directDebts,
    suggestedPlan,
    settlements: enrichedSettlements,
    balances: financials.participantBalances,
    balanceChecksum: financials.balanceChecksum,
  });
});

/**
 * POST /api/trips/:tripId/settlements
 * Records a settlement payment (does not alter original expenses).
 */
export const createSettlement = asyncHandler(async (req, res) => {
  const {
    fromParticipantId,
    toParticipantId,
    amountPaise,
    paymentMethod = 'upi',
    status = 'paid',
    notes = '',
    settledAt,
  } = req.body;

  if (!fromParticipantId || !toParticipantId) {
    throw new ApiError(400, 'Both payer and receiver participants are required.');
  }
  if (String(fromParticipantId) === String(toParticipantId)) {
    throw new ApiError(400, 'Payer and receiver cannot be the same participant.');
  }

  const parsedAmount = Number(amountPaise);
  if (!Number.isInteger(parsedAmount) || parsedAmount <= 0) {
    throw new ApiError(400, 'Settlement amount must be a positive integer in paise.');
  }
  if (!['pending', 'paid', 'confirmed'].includes(status)) {
    throw new ApiError(400, 'Invalid settlement status.');
  }

  const [fromP, toP] = await Promise.all([
    TripParticipant.findOne({ _id: fromParticipantId, tripId: req.trip._id }),
    TripParticipant.findOne({ _id: toParticipantId, tripId: req.trip._id }),
  ]);

  if (!fromP || !toP) {
    throw new ApiError(404, 'Both participants must belong to this trip.');
  }

  const now = new Date();
  const settlement = await Settlement.create({
    tripId: req.trip._id,
    fromParticipantId,
    toParticipantId,
    amountPaise: parsedAmount,
    paymentMethod,
    status,
    settledAt: status === 'paid' || status === 'confirmed' ? settledAt || now : null,
    confirmedAt: status === 'confirmed' ? now : null,
    notes: String(notes || '').trim(),
    createdBy: req.user._id,
  });

  if (toP.userId && String(toP.userId) !== String(req.user._id)) {
    await notifyUser({
      userId: toP.userId,
      tripId: req.trip._id,
      type: 'settlement_paid',
      title: `Payment recorded in ${req.trip.name}`,
      message: `${fromP.name} recorded ${formatCurrencyFromPaise(
        parsedAmount,
        req.trip.currency || 'INR'
      )} to ${toP.name} (${paymentMethod.toUpperCase()}).`,
      metadata: { settlementId: settlement._id, tripId: req.trip._id },
    });
  }

  res.status(201).json({
    success: true,
    message: 'Settlement recorded successfully.',
    settlement: { ...settlement.toObject(), id: settlement._id },
  });
});

/**
 * PATCH /api/trips/:tripId/settlements/:settlementId/status
 */
export const updateSettlementStatus = asyncHandler(async (req, res) => {
  const { settlementId } = req.params;
  const { status, paymentMethod, notes } = req.body;

  if (!['pending', 'paid', 'confirmed'].includes(status)) {
    throw new ApiError(400, 'Status must be pending, paid, or confirmed.');
  }

  const settlement = await Settlement.findOne({
    _id: settlementId,
    tripId: req.trip._id,
  });

  if (!settlement) {
    throw new ApiError(404, 'Settlement record not found.');
  }

  const now = new Date();
  settlement.status = status;
  if (paymentMethod) settlement.paymentMethod = paymentMethod;
  if (notes !== undefined) settlement.notes = String(notes).trim();

  if (status === 'paid' && !settlement.settledAt) {
    settlement.settledAt = now;
  }
  if (status === 'confirmed') {
    if (!settlement.settledAt) settlement.settledAt = now;
    settlement.confirmedAt = now;
  }

  await settlement.save();

  const [fromP, toP] = await Promise.all([
    TripParticipant.findById(settlement.fromParticipantId).lean(),
    TripParticipant.findById(settlement.toParticipantId).lean(),
  ]);

  if (status === 'confirmed' && fromP?.userId && String(fromP.userId) !== String(req.user._id)) {
    await notifyUser({
      userId: fromP.userId,
      tripId: req.trip._id,
      type: 'settlement_confirmed',
      title: `Payment confirmed in ${req.trip.name}`,
      message: `${toP?.name || 'Receiver'} confirmed your payment of ${formatCurrencyFromPaise(
        settlement.amountPaise,
        req.trip.currency || 'INR'
      )}.`,
      metadata: { settlementId: settlement._id, tripId: req.trip._id },
    });
  }

  res.status(200).json({
    success: true,
    message: `Settlement marked as ${status}.`,
    settlement: { ...settlement.toObject(), id: settlement._id },
  });
});

/**
 * POST /api/trips/:tripId/settlements/remind
 * Sends an in-app settlement reminder to a debtor participant linked to a User account.
 */
export const sendSettlementReminder = asyncHandler(async (req, res) => {
  const { fromParticipantId, toParticipantId, amountPaise } = req.body;

  const [fromP, toP] = await Promise.all([
    TripParticipant.findOne({ _id: fromParticipantId, tripId: req.trip._id }),
    TripParticipant.findOne({ _id: toParticipantId, tripId: req.trip._id }),
  ]);

  if (!fromP || !toP) {
    throw new ApiError(404, 'Participant not found.');
  }

  if (!fromP.userId) {
    return res.status(200).json({
      success: true,
      delivered: false,
      message: `${fromP.name} has not joined with a TripSplit account yet. Use WhatsApp share to remind them!`,
    });
  }

  await notifyUser({
    userId: fromP.userId,
    tripId: req.trip._id,
    type: 'settlement_reminder',
    title: `Settlement reminder · ${req.trip.name}`,
    message: `Friendly reminder to pay ${toP.name} ${formatCurrencyFromPaise(
      Number(amountPaise) || 0,
      req.trip.currency || 'INR'
    )}.`,
    metadata: { tripId: req.trip._id },
  });

  res.status(200).json({
    success: true,
    delivered: true,
    message: `Reminder sent to ${fromP.name}.`,
  });
});

/**
 * DELETE /api/trips/:tripId/settlements/:settlementId
 */
export const deleteSettlement = asyncHandler(async (req, res) => {
  const { settlementId } = req.params;
  const settlement = await Settlement.findOne({
    _id: settlementId,
    tripId: req.trip._id,
  });

  if (!settlement) {
    throw new ApiError(404, 'Settlement record not found.');
  }

  const canDelete =
    req.participant.role === 'owner' ||
    req.participant.role === 'admin' ||
    String(settlement.createdBy) === String(req.user._id);

  if (!canDelete) {
    throw new ApiError(403, 'Not authorized to remove this settlement record.');
  }

  await Settlement.findByIdAndDelete(settlement._id);

  res.status(200).json({
    success: true,
    message: 'Settlement record deleted.',
  });
});

