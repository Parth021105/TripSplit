import Trip from '../models/Trip.js';
import TripParticipant from '../models/TripParticipant.js';
import Expense from '../models/Expense.js';
import ExpenseSplit from '../models/ExpenseSplit.js';
import Settlement from '../models/Settlement.js';
import Invitation from '../models/Invitation.js';
import Notification from '../models/Notification.js';
import ApiError from '../utils/ApiError.js';
import asyncHandler from '../utils/asyncHandler.js';
import { loadTripFinancialSnapshot } from '../services/tripDataHelper.js';

/**
 * GET /api/trips
 * Lists all trips the authenticated user participates in with live expense aggregates.
 */
export const getTrips = asyncHandler(async (req, res) => {
  const { archived = 'false', status, search } = req.query;

  const memberships = await TripParticipant.find({
    userId: req.user._id,
    isActive: true,
  }).lean();

  if (memberships.length === 0) {
    return res.status(200).json({ success: true, trips: [] });
  }

  const roleByTripId = new Map(
    memberships.map((m) => [m.tripId.toString(), m.role])
  );
  const tripIds = memberships.map((m) => m.tripId);

  const filter = {
    _id: { $in: tripIds },
    isArchived: archived === 'true',
  };

  if (status && ['upcoming', 'ongoing', 'completed'].includes(status)) {
    filter.status = status;
  }

  if (search && search.trim()) {
    const regex = new RegExp(search.trim(), 'i');
    filter.$or = [{ name: regex }, { destination: regex }];
  }

  const trips = await Trip.find(filter).sort({ startDate: -1, createdAt: -1 }).lean();
  const matchedTripIds = trips.map((t) => t._id);

  const [participantCounts, expenseStats] = await Promise.all([
    TripParticipant.aggregate([
      { $match: { tripId: { $in: matchedTripIds }, isActive: true } },
      { $group: { _id: '$tripId', count: { $sum: 1 } } },
    ]),
    Expense.aggregate([
      { $match: { tripId: { $in: matchedTripIds } } },
      {
        $group: {
          _id: '$tripId',
          expenseCount: { $sum: 1 },
          totalExpensePaise: { $sum: '$amountPaise' },
        },
      },
    ]),
  ]);

  const countMap = new Map(participantCounts.map((c) => [c._id.toString(), c.count]));
  const expenseMap = new Map(expenseStats.map((e) => [e._id.toString(), e]));

  const enrichedTrips = trips.map((trip) => {
    const tid = trip._id.toString();
    const exp = expenseMap.get(tid);
    return {
      ...trip,
      id: trip._id,
      myRole: roleByTripId.get(tid) || 'member',
      participantCount: countMap.get(tid) || 1,
      expenseCount: exp?.expenseCount || 0,
      totalExpensePaise: exp?.totalExpensePaise || 0,
    };
  });

  res.status(200).json({
    success: true,
    trips: enrichedTrips,
  });
});

/**
 * POST /api/trips
 * Creates a new trip and adds the creator as the Trip Owner participant.
 */
export const createTrip = asyncHandler(async (req, res) => {
  const {
    name,
    destination,
    startDate,
    endDate,
    description = '',
    coverImage = 'preset:ocean',
    currency = 'INR',
    status = 'upcoming',
  } = req.body;

  if (!name || !destination || !startDate || !endDate) {
    throw new ApiError(400, 'Trip name, destination, start date, and end date are required.');
  }

  const parsedStart = new Date(startDate);
  const parsedEnd = new Date(endDate);
  if (Number.isNaN(parsedStart.getTime()) || Number.isNaN(parsedEnd.getTime())) {
    throw new ApiError(400, 'Please provide valid start and end dates.');
  }
  if (parsedEnd < parsedStart) {
    throw new ApiError(400, 'End date must be on or after the start date.');
  }

  const trip = await Trip.create({
    name: name.trim(),
    destination: destination.trim(),
    startDate: parsedStart,
    endDate: parsedEnd,
    description: description.trim(),
    coverImage: coverImage.trim() || 'preset:ocean',
    currency,
    status,
    createdBy: req.user._id,
  });

  try {
    await TripParticipant.create({
      tripId: trip._id,
      userId: req.user._id,
      name: req.user.name,
      email: req.user.email,
      phone: req.user.phone || '',
      upiId: req.user.upiId || '',
      role: 'owner',
      isActive: true,
    });
  } catch (err) {
    await Trip.findByIdAndDelete(trip._id);
    throw err;
  }

  res.status(201).json({
    success: true,
    message: 'Trip created successfully.',
    trip: {
      ...trip.toObject(),
      id: trip._id,
      myRole: 'owner',
      participantCount: 1,
      expenseCount: 0,
      totalExpensePaise: 0,
    },
  });
});

/**
 * GET /api/trips/:tripId
 * Returns trip details, participants, balances, and analytics.
 */
export const getTripById = asyncHandler(async (req, res) => {
  const { participants, financials } = await loadTripFinancialSnapshot(req.trip._id);

  const activeParticipants = participants.filter((p) => p.isActive !== false);
  const myBalance = financials.participantBalances.find(
    (b) => b.participantId === String(req.participant._id)
  );

  res.status(200).json({
    success: true,
    trip: {
      ...req.trip.toObject(),
      id: req.trip._id,
      myRole: req.participant.role,
      myParticipantId: req.participant._id,
      participantCount: activeParticipants.length,
      expenseCount: financials.expenseCount,
      totalExpensePaise: financials.totalExpensePaise,
    },
    participants: participants.map((p) => ({ ...p, id: p._id })),
    balances: financials.participantBalances,
    myBalance: myBalance || null,
    analytics: financials.analytics,
    balanceChecksum: financials.balanceChecksum,
  });
});

/**
 * PUT /api/trips/:tripId
 * Updates trip details (Owner or Admin only).
 */
export const updateTrip = asyncHandler(async (req, res) => {
  const {
    name,
    destination,
    startDate,
    endDate,
    description,
    coverImage,
    currency,
    status,
  } = req.body;

  const nextStart = startDate ? new Date(startDate) : req.trip.startDate;
  const nextEnd = endDate ? new Date(endDate) : req.trip.endDate;

  if (Number.isNaN(nextStart.getTime()) || Number.isNaN(nextEnd.getTime())) {
    throw new ApiError(400, 'Please provide valid start and end dates.');
  }
  if (nextEnd < nextStart) {
    throw new ApiError(400, 'End date must be on or after the start date.');
  }

  if (name !== undefined) req.trip.name = name.trim();
  if (destination !== undefined) req.trip.destination = destination.trim();
  if (startDate !== undefined) req.trip.startDate = nextStart;
  if (endDate !== undefined) req.trip.endDate = nextEnd;
  if (description !== undefined) req.trip.description = description.trim();
  if (coverImage !== undefined) req.trip.coverImage = coverImage.trim() || 'preset:ocean';
  if (currency !== undefined) req.trip.currency = currency;
  if (status !== undefined) req.trip.status = status;

  await req.trip.save();

  res.status(200).json({
    success: true,
    message: 'Trip updated successfully.',
    trip: {
      ...req.trip.toObject(),
      id: req.trip._id,
      myRole: req.participant.role,
    },
  });
});

/**
 * PATCH /api/trips/:tripId/archive
 * Archives or unarchives a trip (Owner or Admin only).
 */
export const toggleArchiveTrip = asyncHandler(async (req, res) => {
  const { isArchived } = req.body;
  req.trip.isArchived =
    typeof isArchived === 'boolean' ? isArchived : !req.trip.isArchived;

  await req.trip.save();

  res.status(200).json({
    success: true,
    message: req.trip.isArchived ? 'Trip archived.' : 'Trip restored from archive.',
    trip: {
      ...req.trip.toObject(),
      id: req.trip._id,
      myRole: req.participant.role,
    },
  });
});

/**
 * DELETE /api/trips/:tripId
 * Permanently deletes a trip and all associated records (Owner only).
 */
export const deleteTrip = asyncHandler(async (req, res) => {
  const tripId = req.trip._id;
  await Promise.all([
    ExpenseSplit.deleteMany({ tripId }),
    Expense.deleteMany({ tripId }),
    Settlement.deleteMany({ tripId }),
    Invitation.deleteMany({ tripId }),
    Notification.deleteMany({ tripId }),
    TripParticipant.deleteMany({ tripId }),
  ]);
  await Trip.findByIdAndDelete(tripId);

  res.status(200).json({
    success: true,
    message: 'Trip deleted permanently.',
  });
});
