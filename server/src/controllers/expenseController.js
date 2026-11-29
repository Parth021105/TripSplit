import Expense from '../models/Expense.js';
import ExpenseSplit from '../models/ExpenseSplit.js';
import TripParticipant from '../models/TripParticipant.js';
import ApiError from '../utils/ApiError.js';
import asyncHandler from '../utils/asyncHandler.js';
import { computeExpenseSplits, validatePayers } from '../services/splitService.js';
import { notifyTripMembers } from '../services/notificationService.js';
import { formatCurrencyFromPaise } from '../utils/currencyUtils.js';

async function enrichExpenses(tripId, rawExpenses) {
  const [participants, splits] = await Promise.all([
    TripParticipant.find({ tripId }).lean(),
    ExpenseSplit.find({ expenseId: { $in: rawExpenses.map((e) => e._id) } }).lean(),
  ]);

  const participantMap = new Map(participants.map((p) => [String(p._id), p]));
  const splitsByExpense = new Map();

  for (const s of splits) {
    const eid = String(s.expenseId);
    if (!splitsByExpense.has(eid)) splitsByExpense.set(eid, []);
    const p = participantMap.get(String(s.participantId));
    splitsByExpense.get(eid).push({
      participantId: String(s.participantId),
      name: p?.name || 'Removed Member',
      avatarColor: p?.avatarColor || '#64748B',
      sharePaise: s.sharePaise,
      splitValue: s.splitValue,
    });
  }

  return rawExpenses.map((exp) => ({
    ...exp,
    id: exp._id,
    payers: (exp.payers || []).map((py) => {
      const p = participantMap.get(String(py.participantId));
      return {
        participantId: String(py.participantId),
        name: p?.name || 'Removed Member',
        avatarColor: p?.avatarColor || '#64748B',
        amountPaise: py.amountPaise,
      };
    }),
    splits: splitsByExpense.get(String(exp._id)) || [],
  }));
}

/**
 * POST /api/trips/:tripId/expenses/receipt
 * Uploads an optional receipt image and returns its public path.
 */
export const uploadReceiptImage = asyncHandler(async (req, res) => {
  if (!req.file) {
    throw new ApiError(400, 'Please select an image file to upload.');
  }

  res.status(201).json({
    success: true,
    receiptUrl: `/uploads/${req.file.filename}`,
  });
});

/**
 * GET /api/trips/:tripId/expenses
 * Supports search, category, participantId, startDate, endDate, and sort.
 */
export const getExpenses = asyncHandler(async (req, res) => {
  const {
    search,
    category,
    participantId,
    startDate,
    endDate,
    sort = 'date_desc',
  } = req.query;

  const filter = { tripId: req.trip._id };

  if (search && search.trim()) {
    const regex = new RegExp(search.trim(), 'i');
    filter.$or = [{ title: regex }, { notes: regex }];
  }

  if (category && category !== 'all') {
    filter.category = category;
  }

  if (startDate || endDate) {
    filter.expenseDate = {};
    if (startDate) filter.expenseDate.$gte = new Date(startDate);
    if (endDate) {
      const end = new Date(endDate);
      end.setHours(23, 59, 59, 999);
      filter.expenseDate.$lte = end;
    }
  }

  if (participantId && participantId !== 'all') {
    const splitExpenseIds = await ExpenseSplit.distinct('expenseId', {
      tripId: req.trip._id,
      participantId,
    });
    const participantClause = [
      { 'payers.participantId': participantId },
      { _id: { $in: splitExpenseIds } },
    ];
    if (filter.$or) {
      filter.$and = [{ $or: filter.$or }, { $or: participantClause }];
      delete filter.$or;
    } else {
      filter.$or = participantClause;
    }
  }

  const sortMap = {
    date_desc: { expenseDate: -1, createdAt: -1 },
    date_asc: { expenseDate: 1, createdAt: 1 },
    amount_desc: { amountPaise: -1, expenseDate: -1 },
    amount_asc: { amountPaise: 1, expenseDate: -1 },
  };

  const rawExpenses = await Expense.find(filter)
    .sort(sortMap[sort] || sortMap.date_desc)
    .lean();

  const expenses = await enrichExpenses(req.trip._id, rawExpenses);

  res.status(200).json({
    success: true,
    expenses,
  });
});

/**
 * POST /api/trips/:tripId/expenses
 */
export const createExpense = asyncHandler(async (req, res) => {
  const {
    title,
    amountPaise,
    category = 'Miscellaneous',
    expenseDate,
    notes = '',
    receiptUrl = '',
    splitType = 'equal',
    payers,
    splits,
    clientTempId,
  } = req.body;

  if (!title || !String(title).trim()) {
    throw new ApiError(400, 'Expense title is required.');
  }

  // Idempotency guard for offline sync retries
  if (clientTempId) {
    const existing = await Expense.findOne({
      tripId: req.trip._id,
      clientTempId,
    }).lean();
    if (existing) {
      const [enriched] = await enrichExpenses(req.trip._id, [existing]);
      return res.status(200).json({
        success: true,
        message: 'Expense already synced.',
        expense: enriched,
      });
    }
  }

  const parsedAmount = Number(amountPaise);
  const allParticipants = await TripParticipant.find({
    tripId: req.trip._id,
    isActive: true,
  })
    .select('_id')
    .lean();
  const validParticipantIds = new Set(allParticipants.map((p) => String(p._id)));

  const validatedPayers = validatePayers(parsedAmount, payers, validParticipantIds);
  const computedSplits = computeExpenseSplits({
    amountPaise: parsedAmount,
    splitType,
    participants: splits,
    validParticipantIds,
  });

  const expense = await Expense.create({
    tripId: req.trip._id,
    title: String(title).trim(),
    amountPaise: parsedAmount,
    category,
    expenseDate: expenseDate ? new Date(expenseDate) : new Date(),
    notes: String(notes || '').trim(),
    receiptUrl: String(receiptUrl || '').trim(),
    splitType,
    payers: validatedPayers,
    createdBy: req.user._id,
    clientTempId: clientTempId || undefined,
  });

  try {
    await ExpenseSplit.insertMany(
      computedSplits.map((s) => ({
        tripId: req.trip._id,
        expenseId: expense._id,
        participantId: s.participantId,
        sharePaise: s.sharePaise,
        splitValue: s.splitValue,
      }))
    );
  } catch (err) {
    await Expense.findByIdAndDelete(expense._id);
    throw err;
  }

  await notifyTripMembers({
    tripId: req.trip._id,
    actorUserId: req.user._id,
    type: 'expense_added',
    title: `New expense in ${req.trip.name}`,
    message: `${req.user.name} added "${expense.title}" for ${formatCurrencyFromPaise(
      expense.amountPaise,
      req.trip.currency || 'INR'
    )}.`,
    metadata: { expenseId: expense._id, tripId: req.trip._id },
  });

  const [enriched] = await enrichExpenses(req.trip._id, [expense.toObject()]);

  res.status(201).json({
    success: true,
    message: 'Expense added successfully.',
    expense: enriched,
  });
});

/**
 * PUT /api/trips/:tripId/expenses/:expenseId
 */
export const updateExpense = asyncHandler(async (req, res) => {
  const { expenseId } = req.params;
  const expense = await Expense.findOne({
    _id: expenseId,
    tripId: req.trip._id,
  });

  if (!expense) {
    throw new ApiError(404, 'Expense not found in this trip.');
  }

  const {
    title,
    amountPaise,
    category,
    expenseDate,
    notes,
    receiptUrl,
    splitType,
    payers,
    splits,
  } = req.body;

  if (!title || !String(title).trim()) {
    throw new ApiError(400, 'Expense title is required.');
  }

  const parsedAmount = Number(amountPaise);
  // Allow existing participants (even if later soft-removed) when editing a historical expense
  const allParticipants = await TripParticipant.find({ tripId: req.trip._id })
    .select('_id')
    .lean();
  const validParticipantIds = new Set(allParticipants.map((p) => String(p._id)));

  const validatedPayers = validatePayers(parsedAmount, payers, validParticipantIds);
  const computedSplits = computeExpenseSplits({
    amountPaise: parsedAmount,
    splitType,
    participants: splits,
    validParticipantIds,
  });

  expense.title = String(title).trim();
  expense.amountPaise = parsedAmount;
  if (category) expense.category = category;
  if (expenseDate) expense.expenseDate = new Date(expenseDate);
  if (notes !== undefined) expense.notes = String(notes).trim();
  if (receiptUrl !== undefined) expense.receiptUrl = String(receiptUrl).trim();
  expense.splitType = splitType;
  expense.payers = validatedPayers;
  expense.updatedBy = req.user._id;

  await expense.save();

  await ExpenseSplit.deleteMany({ expenseId: expense._id });
  await ExpenseSplit.insertMany(
    computedSplits.map((s) => ({
      tripId: req.trip._id,
      expenseId: expense._id,
      participantId: s.participantId,
      sharePaise: s.sharePaise,
      splitValue: s.splitValue,
    }))
  );

  await notifyTripMembers({
    tripId: req.trip._id,
    actorUserId: req.user._id,
    type: 'expense_updated',
    title: `Expense updated in ${req.trip.name}`,
    message: `${req.user.name} updated "${expense.title}" (${formatCurrencyFromPaise(
      expense.amountPaise,
      req.trip.currency || 'INR'
    )}).`,
    metadata: { expenseId: expense._id, tripId: req.trip._id },
  });

  const [enriched] = await enrichExpenses(req.trip._id, [expense.toObject()]);

  res.status(200).json({
    success: true,
    message: 'Expense updated and balances recalculated.',
    expense: enriched,
  });
});

/**
 * DELETE /api/trips/:tripId/expenses/:expenseId
 */
export const deleteExpense = asyncHandler(async (req, res) => {
  const { expenseId } = req.params;
  const expense = await Expense.findOne({
    _id: expenseId,
    tripId: req.trip._id,
  });

  if (!expense) {
    throw new ApiError(404, 'Expense not found.');
  }

  const canDelete =
    req.participant.role === 'owner' ||
    req.participant.role === 'admin' ||
    String(expense.createdBy) === String(req.user._id);

  if (!canDelete) {
    throw new ApiError(403, 'You can only delete expenses you created unless you are an admin.');
  }

  await ExpenseSplit.deleteMany({ expenseId: expense._id });
  await Expense.findByIdAndDelete(expense._id);

  res.status(200).json({
    success: true,
    message: 'Expense deleted and balances recalculated.',
  });
});

