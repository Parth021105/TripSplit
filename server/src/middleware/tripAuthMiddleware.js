import Trip from '../models/Trip.js';
import TripParticipant from '../models/TripParticipant.js';
import ApiError from '../utils/ApiError.js';
import asyncHandler from '../utils/asyncHandler.js';

/**
 * Ensures the trip exists and the authenticated user is an active participant.
 * Attaches req.trip and req.participant for downstream controllers.
 */
export const requireTripMember = asyncHandler(async (req, res, next) => {
  const { tripId } = req.params;

  const trip = await Trip.findById(tripId);
  if (!trip) {
    throw new ApiError(404, 'Trip not found.');
  }

  const participant = await TripParticipant.findOne({
    tripId: trip._id,
    userId: req.user._id,
    isActive: true,
  });

  if (!participant) {
    throw new ApiError(403, 'You do not have access to this trip.');
  }

  req.trip = trip;
  req.participant = participant;
  next();
});

/**
 * Restricts an action to specific trip participant roles (e.g. 'owner', 'admin').
 * Must run after requireTripMember.
 * @param {...string} allowedRoles
 */
export function requireTripRole(...allowedRoles) {
  return (req, res, next) => {
    if (!req.participant || !allowedRoles.includes(req.participant.role)) {
      return next(
        new ApiError(403, `Only ${allowedRoles.join(' or ')} can perform this action.`)
      );
    }
    return next();
  };
}

