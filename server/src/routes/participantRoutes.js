import { Router } from 'express';
import { requireTripMember, requireTripRole } from '../middleware/tripAuthMiddleware.js';
import {
  getParticipants,
  addParticipant,
  updateParticipant,
  removeParticipant,
  restoreParticipant,
  getParticipantSummary,
} from '../controllers/participantController.js';

const router = Router({ mergeParams: true });

router.use(requireTripMember);

router
  .route('/')
  .get(getParticipants)
  .post(requireTripRole('owner', 'admin'), addParticipant);

router.get('/:participantId/summary', getParticipantSummary);

router
  .route('/:participantId')
  .put(requireTripRole('owner', 'admin'), updateParticipant)
  .delete(requireTripRole('owner', 'admin'), removeParticipant);

router.post(
  '/:participantId/restore',
  requireTripRole('owner', 'admin'),
  restoreParticipant
);

export default router;

