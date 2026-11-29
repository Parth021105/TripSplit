import { Router } from 'express';
import { protect } from '../middleware/authMiddleware.js';
import {
  getMyPendingInvitations,
  previewInvitation,
  acceptInvitation,
  joinTripByCode,
} from '../controllers/inviteController.js';

const router = Router();

router.get('/preview/:token', previewInvitation);

router.use(protect);
router.get('/mine', getMyPendingInvitations);
router.post('/accept/:token', acceptInvitation);
router.post('/join-code', joinTripByCode);

export default router;

