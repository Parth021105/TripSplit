import Invitation from '../models/Invitation.js';
import Trip from '../models/Trip.js';
import TripParticipant from '../models/TripParticipant.js';
import User from '../models/User.js';
import ApiError from '../utils/ApiError.js';
import asyncHandler from '../utils/asyncHandler.js';
import { notifyTripMembers, notifyUser } from '../services/notificationService.js';

/**
 * Helper that attaches an authenticated user to a trip as a participant.
 */
async function attachUserToTrip(trip, user, role = 'member') {
  const existingByUser = await TripParticipant.findOne({
    tripId: trip._id,
    userId: user._id,
  });

  if (existingByUser) {
    if (!existingByUser.isActive) {
      existingByUser.isActive = true;
      await existingByUser.save();
    }
    return { participant: existingByUser, alreadyJoined: true };
  }

  // If a participant with this email was already added manually, link it!
  const existingByEmail = await TripParticipant.findOne({
    tripId: trip._id,
    email: user.email.toLowerCase(),
    userId: null,
  });

  if (existingByEmail) {
    existingByEmail.userId = user._id;
    existingByEmail.isActive = true;
    if (!existingByEmail.upiId && user.upiId) existingByEmail.upiId = user.upiId;
    if (!existingByEmail.phone && user.phone) existingByEmail.phone = user.phone;
    await existingByEmail.save();
    return { participant: existingByEmail, alreadyJoined: false };
  }

  const participant = await TripParticipant.create({
    tripId: trip._id,
    userId: user._id,
    name: user.name,
    email: user.email,
    phone: user.phone || '',
    upiId: user.upiId || '',
    role: role === 'admin' ? 'admin' : 'member',
    isActive: true,
  });

  return { participant, alreadyJoined: false };
}

/**
 * GET /api/trips/:tripId/invitations
 */
export const getTripInvitations = asyncHandler(async (req, res) => {
  const invitations = await Invitation.find({ tripId: req.trip._id })
    .sort({ createdAt: -1 })
    .lean();

  res.status(200).json({
    success: true,
    invitations: invitations.map((inv) => ({ ...inv, id: inv._id })),
  });
});

/**
 * POST /api/trips/:tripId/invitations
 * Creates either an email invite or a shareable link invite.
 */
export const createInvitation = asyncHandler(async (req, res) => {
  const { email = '', role = 'member' } = req.body;
  const safeRole = role === 'admin' && req.participant.role === 'owner' ? 'admin' : 'member';
  const normalizedEmail = String(email || '').toLowerCase().trim();

  if (normalizedEmail) {
    const existingMember = await TripParticipant.findOne({
      tripId: req.trip._id,
      email: normalizedEmail,
      isActive: true,
    });
    if (existingMember && existingMember.userId) {
      throw new ApiError(409, `${normalizedEmail} is already a member of this trip.`);
    }
  }

  const invitation = await Invitation.create({
    tripId: req.trip._id,
    invitedBy: req.user._id,
    email: normalizedEmail,
    role: safeRole,
  });

  if (normalizedEmail) {
    const invitedUser = await User.findOne({ email: normalizedEmail }).select('_id').lean();
    if (invitedUser) {
      await notifyUser({
        userId: invitedUser._id,
        tripId: req.trip._id,
        type: 'trip_invite',
        title: `Trip invitation: ${req.trip.name}`,
        message: `${req.user.name} invited you to join "${req.trip.name}" (${req.trip.destination}).`,
        metadata: { token: invitation.token, tripId: req.trip._id },
      });
    }
  }

  res.status(201).json({
    success: true,
    message: normalizedEmail
      ? `Invitation created for ${normalizedEmail}.`
      : 'Shareable trip invite link generated.',
    invitation: { ...invitation.toObject(), id: invitation._id },
  });
});

/**
 * DELETE /api/trips/:tripId/invitations/:inviteId
 */
export const revokeInvitation = asyncHandler(async (req, res) => {
  const { inviteId } = req.params;
  const invitation = await Invitation.findOne({
    _id: inviteId,
    tripId: req.trip._id,
  });

  if (!invitation) {
    throw new ApiError(404, 'Invitation not found.');
  }

  invitation.status = 'revoked';
  await invitation.save();

  res.status(200).json({
    success: true,
    message: 'Invitation revoked.',
  });
});

/**
 * GET /api/invitations/mine
 * Returns pending email invitations for the logged-in user.
 */
export const getMyPendingInvitations = asyncHandler(async (req, res) => {
  const invitations = await Invitation.find({
    email: req.user.email.toLowerCase(),
    status: 'pending',
    expiresAt: { $gt: new Date() },
  })
    .populate('tripId', 'name destination startDate endDate currency')
    .populate('invitedBy', 'name email')
    .sort({ createdAt: -1 })
    .lean();

  res.status(200).json({
    success: true,
    invitations: invitations
      .filter((inv) => inv.tripId)
      .map((inv) => ({
        id: inv._id,
        token: inv.token,
        role: inv.role,
        trip: inv.tripId,
        invitedBy: inv.invitedBy,
        createdAt: inv.createdAt,
      })),
  });
});

/**
 * GET /api/invitations/preview/:token
 */
export const previewInvitation = asyncHandler(async (req, res) => {
  const { token } = req.params;
  const invitation = await Invitation.findOne({ token })
    .populate('tripId', 'name destination startDate endDate currency status')
    .populate('invitedBy', 'name')
    .lean();

  if (!invitation || !invitation.tripId) {
    throw new ApiError(404, 'Invitation link not found.');
  }

  if (invitation.status !== 'pending' || new Date(invitation.expiresAt) < new Date()) {
    throw new ApiError(400, `This invitation is ${invitation.status === 'pending' ? 'expired' : invitation.status}.`);
  }

  res.status(200).json({
    success: true,
    invitation: {
      token: invitation.token,
      role: invitation.role,
      email: invitation.email,
      trip: invitation.tripId,
      invitedBy: invitation.invitedBy,
    },
  });
});

/**
 * POST /api/invitations/accept/:token
 */
export const acceptInvitation = asyncHandler(async (req, res) => {
  const { token } = req.params;
  const invitation = await Invitation.findOne({ token });

  if (!invitation) {
    throw new ApiError(404, 'Invitation not found.');
  }
  if (invitation.status !== 'pending' || invitation.expiresAt < new Date()) {
    throw new ApiError(400, 'This invitation is no longer valid.');
  }
  if (invitation.email && invitation.email !== req.user.email.toLowerCase()) {
    throw new ApiError(403, `This invitation was sent to ${invitation.email}.`);
  }

  const trip = await Trip.findById(invitation.tripId);
  if (!trip) {
    throw new ApiError(404, 'Trip no longer exists.');
  }

  const { alreadyJoined } = await attachUserToTrip(trip, req.user, invitation.role);

  if (invitation.email) {
    invitation.status = 'accepted';
    await invitation.save();
  }

  if (!alreadyJoined) {
    await notifyTripMembers({
      tripId: trip._id,
      actorUserId: req.user._id,
      type: 'member_joined',
      title: `New member joined ${trip.name}`,
      message: `${req.user.name} joined "${trip.name}".`,
      metadata: { tripId: trip._id },
    });
  }

  res.status(200).json({
    success: true,
    message: alreadyJoined ? `You are already in "${trip.name}".` : `Joined "${trip.name}"!`,
    tripId: trip._id,
  });
});

/**
 * POST /api/invitations/join-code
 */
export const joinTripByCode = asyncHandler(async (req, res) => {
  const code = String(req.body.inviteCode || '').trim().toUpperCase();
  if (!code) {
    throw new ApiError(400, 'Please enter a trip invite code.');
  }

  const trip = await Trip.findOne({ inviteCode: code });
  if (!trip) {
    throw new ApiError(404, `No trip found with invite code "${code}".`);
  }

  const { alreadyJoined } = await attachUserToTrip(trip, req.user, 'member');

  if (!alreadyJoined) {
    await notifyTripMembers({
      tripId: trip._id,
      actorUserId: req.user._id,
      type: 'member_joined',
      title: `New member joined ${trip.name}`,
      message: `${req.user.name} joined "${trip.name}" using the trip code.`,
      metadata: { tripId: trip._id },
    });
  }

  res.status(200).json({
    success: true,
    message: alreadyJoined ? `You are already in "${trip.name}".` : `Joined "${trip.name}"!`,
    tripId: trip._id,
  });
});

