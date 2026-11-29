import { Router } from 'express';
import { requireTripMember } from '../middleware/tripAuthMiddleware.js';
import {
  getSettlementOverview,
  createSettlement,
  updateSettlementStatus,
  sendSettlementReminder,
  deleteSettlement,
} from '../controllers/settlementController.js';

const router = Router({ mergeParams: true });

router.use(requireTripMember);

router.route('/').get(getSettlementOverview).post(createSettlement);
router.post('/remind', sendSettlementReminder);
router.patch('/:settlementId/status', updateSettlementStatus);
router.delete('/:settlementId', deleteSettlement);

export default router;

