import TripParticipant from '../models/TripParticipant.js';
import Expense from '../models/Expense.js';
import ExpenseSplit from '../models/ExpenseSplit.js';
import Settlement from '../models/Settlement.js';
import { computeTripFinancials } from './balanceService.js';

/**
 * Loads all trip participants (including soft-removed for historical integrity),
 * expenses, splits, and settlements, and computes full financials.
 */
export async function loadTripFinancialSnapshot(tripId) {
  const [participants, expenses, splits, settlements] = await Promise.all([
    TripParticipant.find({ tripId }).sort({ createdAt: 1 }).lean(),
    Expense.find({ tripId }).sort({ expenseDate: -1, createdAt: -1 }).lean(),
    ExpenseSplit.find({ tripId }).lean(),
    Settlement.find({ tripId }).sort({ createdAt: -1 }).lean(),
  ]);

  const financials = computeTripFinancials({
    participants,
    expenses,
    splits,
    settlements,
  });

  return {
    participants,
    expenses,
    splits,
    settlements,
    financials,
  };
}

