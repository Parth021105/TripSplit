import { Router } from 'express';
import { requireTripMember } from '../middleware/tripAuthMiddleware.js';
import { uploadReceipt } from '../middleware/uploadMiddleware.js';
import {
  getExpenses,
  createExpense,
  updateExpense,
  deleteExpense,
  uploadReceiptImage,
} from '../controllers/expenseController.js';

const router = Router({ mergeParams: true });

router.use(requireTripMember);

router.post('/receipt', uploadReceipt.single('receipt'), uploadReceiptImage);

router.route('/').get(getExpenses).post(createExpense);
router.route('/:expenseId').put(updateExpense).delete(deleteExpense);

export default router;

