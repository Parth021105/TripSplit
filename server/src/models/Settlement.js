import mongoose from 'mongoose';

const settlementSchema = new mongoose.Schema(
  {
    tripId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Trip',
      required: true,
      index: true,
    },
    fromParticipantId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'TripParticipant',
      required: true,
    },
    toParticipantId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'TripParticipant',
      required: true,
    },
    amountPaise: {
      type: Number,
      required: true,
      min: [1, 'Settlement amount must be greater than zero'],
      validate: {
        validator: Number.isInteger,
        message: 'Settlement amountPaise must be an integer',
      },
    },
    status: {
      type: String,
      enum: ['pending', 'paid', 'confirmed'],
      default: 'pending',
    },
    paymentMethod: {
      type: String,
      enum: ['upi', 'cash', 'bank_transfer', 'other'],
      default: 'upi',
    },
    settledAt: {
      type: Date,
      default: null,
    },
    confirmedAt: {
      type: Date,
      default: null,
    },
    notes: {
      type: String,
      trim: true,
      maxlength: [300, 'Notes cannot exceed 300 characters'],
      default: '',
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
  },
  {
    timestamps: true,
  }
);

settlementSchema.index({ tripId: 1, createdAt: -1 });

const Settlement = mongoose.model('Settlement', settlementSchema);

export default Settlement;

