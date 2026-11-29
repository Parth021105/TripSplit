import { Router } from 'express';
import { requireTripMember, requireTripRole } from '../middleware/tripAuthMiddleware.js';
import {
  getTripInvitations,
  createInvitation,
  revokeInvitation,
} from '../controllers/inviteController.js';

const router = Router({ mergeParams: true });

router.use(requireTripMember);

router
  .route('/')
  .get(getTripInvitations)
  .post(requireTripRole('owner', 'admin'), createInvitation);

router.delete('/:inviteId', requireTripRole('owner', 'admin'), revokeInvitation);

export default router;

