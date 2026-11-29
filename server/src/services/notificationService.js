import Notification from '../models/Notification.js';
import TripParticipant from '../models/TripParticipant.js';

/**
 * Sends an in-app notification to a single user (fail-safe).
 */
export async function notifyUser({ userId, tripId = null, type, title, message, metadata = {} }) {
  if (!userId) return;
  try {
    await Notification.create({
      userId,
      tripId,
      type,
      title,
      message,
      metadata,
    });
  } catch (err) {
    console.error('Notification error:', err.message);
  }
}

/**
 * Notifies all active linked trip members except the acting user.
 */
export async function notifyTripMembers({
  tripId,
  actorUserId = null,
  type,
  title,
  message,
  metadata = {},
}) {
  try {
    const members = await TripParticipant.find({
      tripId,
      isActive: true,
      userId: { $ne: null },
    })
      .select('userId')
      .lean();

    const uniqueRecipientIds = new Set();
    for (const m of members) {
      const uid = String(m.userId);
      if (actorUserId && uid === String(actorUserId)) continue;
      uniqueRecipientIds.add(uid);
    }

    if (uniqueRecipientIds.size === 0) return;

    const docs = Array.from(uniqueRecipientIds).map((userId) => ({
      userId,
      tripId,
      type,
      title,
      message,
      metadata,
    }));

    await Notification.insertMany(docs);
  } catch (err) {
    console.error('Trip notification broadcast error:', err.message);
  }
}

