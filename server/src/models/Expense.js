import mongoose from 'mongoose';

export const EXPENSE_CATEGORIES = [
  'Food & Drinks',
  'Hotel / Accommodation',
  'Travel / Transport',
  'Fuel',
  'Shopping',
  'Activities',
  'Tickets',
  'Groceries',
  'Miscellaneous',
];

const payerSchema = new mongoose.Schema(
  {
    participantId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'TripParticipant',
      required: true,
    },
    amountPaise: {
      type: Number,
      required: true,
      min: [1, 'Payer amount must be greater than zero'],
      validate: {
        validator: Number.isInteger,
        message: 'Payer amountPaise must be an integer',
      },
    },
  },
  { _id: false }
);

const expenseSchema = new mongoose.Schema(
  {
    tripId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Trip',
      required: true,
      index: true,
    },
    title: {
      type: String,
      required: [true, 'Expense title is required'],
      trim: true,
      maxlength: [120, 'Expense title cannot exceed 120 characters'],
    },
    amountPaise: {
      type: Number,
      required: [true, 'Expense amount is required'],
      min: [1, 'Amount must be greater than zero'],
      validate: {
        validator: Number.isInteger,
        message: 'amountPaise must be an integer',
      },
    },
    category: {
      type: String,
      enum: EXPENSE_CATEGORIES,
      default: 'Miscellaneous',
    },
    expenseDate: {
      type: Date,
      default: Date.now,
    },
    notes: {
      type: String,
      trim: true,
      maxlength: [500, 'Notes cannot exceed 500 characters'],
      default: '',
    },
    receiptUrl: {
      type: String,
      trim: true,
      default: '',
    },
    splitType: {
      type: String,
      enum: ['equal', 'unequal', 'percentage', 'shares'],
      required: true,
      default: 'equal',
    },
    payers: {
      type: [payerSchema],
      validate: {
        validator: (arr) => Array.isArray(arr) && arr.length > 0,
        message: 'At least one payer is required',
      },
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    updatedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    clientTempId: {
      type: String,
      trim: true,
      default: undefined,
    },
  },
  {
    timestamps: true,
  }
);

expenseSchema.index({ tripId: 1, expenseDate: -1 });
expenseSchema.index(
  { tripId: 1, clientTempId: 1 },
  {
    unique: true,
    partialFilterExpression: { clientTempId: { $type: 'string' } },
  }
);

const Expense = mongoose.model('Expense', expenseSchema);

export default Expense;

