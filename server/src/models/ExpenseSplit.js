import mongoose from 'mongoose';

const expenseSplitSchema = new mongoose.Schema(
  {
    tripId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Trip',
      required: true,
      index: true,
    },
    expenseId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Expense',
      required: true,
      index: true,
    },
    participantId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'TripParticipant',
      required: true,
      index: true,
    },
    sharePaise: {
      type: Number,
      required: true,
      min: [0, 'Share cannot be negative'],
      validate: {
        validator: Number.isInteger,
        message: 'sharePaise must be an integer',
      },
    },
    splitValue: {
      type: Number,
      default: 0,
    },
  },
  {
    timestamps: true,
  }
);

expenseSplitSchema.index({ expenseId: 1, participantId: 1 }, { unique: true });

const ExpenseSplit = mongoose.model('ExpenseSplit', expenseSplitSchema);

export default ExpenseSplit;

