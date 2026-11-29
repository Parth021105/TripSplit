import crypto from 'node:crypto';
import mongoose from 'mongoose';

const tripSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Trip name is required'],
      trim: true,
      minlength: [2, 'Trip name must be at least 2 characters'],
      maxlength: [100, 'Trip name cannot exceed 100 characters'],
    },
    destination: {
      type: String,
      required: [true, 'Destination is required'],
      trim: true,
      maxlength: [100, 'Destination cannot exceed 100 characters'],
    },
    startDate: {
      type: Date,
      required: [true, 'Start date is required'],
    },
    endDate: {
      type: Date,
      required: [true, 'End date is required'],
      validate: {
        validator: function validateEndDate(value) {
          if (!this.startDate || !value) return true;
          return value >= this.startDate;
        },
        message: 'End date must be on or after the start date',
      },
    },
    description: {
      type: String,
      trim: true,
      maxlength: [500, 'Description cannot exceed 500 characters'],
      default: '',
    },
    coverImage: {
      type: String,
      trim: true,
      default: 'preset:ocean',
    },
    currency: {
      type: String,
      enum: ['INR', 'USD', 'EUR', 'GBP', 'AED', 'THB'],
      default: 'INR',
    },
    status: {
      type: String,
      enum: ['upcoming', 'ongoing', 'completed'],
      default: 'upcoming',
    },
    isArchived: {
      type: Boolean,
      default: false,
    },
    inviteCode: {
      type: String,
      unique: true,
      uppercase: true,
      trim: true,
      default: () => crypto.randomBytes(4).toString('hex').toUpperCase(),
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
  },
  {
    timestamps: true,
  }
);

const Trip = mongoose.model('Trip', tripSchema);

export default Trip;
