import { Router } from 'express';
import { protect } from '../middleware/authMiddleware.js';
import { requireTripMember, requireTripRole } from '../middleware/tripAuthMiddleware.js';
import {
  getTrips,
  createTrip,
  getTripById,
  updateTrip,
  toggleArchiveTrip,
  deleteTrip,
} from '../controllers/tripController.js';
import participantRoutes from './participantRoutes.js';
import expenseRoutes from './expenseRoutes.js';
import settlementRoutes from './settlementRoutes.js';
import tripInviteRoutes from './tripInviteRoutes.js';

const router = Router();

// All trip routes require authentication
router.use(protect);

router.route('/').get(getTrips).post(createTrip);

router
  .route('/:tripId')
  .get(requireTripMember, getTripById)
  .put(requireTripMember, requireTripRole('owner', 'admin'), updateTrip)
  .delete(requireTripMember, requireTripRole('owner'), deleteTrip);

router.patch(
  '/:tripId/archive',
  requireTripMember,
  requireTripRole('owner', 'admin'),
  toggleArchiveTrip
);

// Nested trip sub-resources
router.use('/:tripId/participants', participantRoutes);
router.use('/:tripId/expenses', expenseRoutes);
router.use('/:tripId/settlements', settlementRoutes);
router.use('/:tripId/invitations', tripInviteRoutes);

export default router;
