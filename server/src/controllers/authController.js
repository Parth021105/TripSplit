import crypto from 'node:crypto';
import jwt from 'jsonwebtoken';
import env from '../config/env.js';
import User from '../models/User.js';
import ApiError from '../utils/ApiError.js';
import asyncHandler from '../utils/asyncHandler.js';

function signToken(userId) {
  return jwt.sign({ userId }, env.jwtSecret, { expiresIn: env.jwtExpiresIn });
}

/**
 * POST /api/auth/signup
 */
export const signup = asyncHandler(async (req, res) => {
  const { name, email, password, phone = '', upiId = '' } = req.body;

  if (!name || !email || !password) {
    throw new ApiError(400, 'Name, email, and password are required.');
  }
  if (password.length < 6) {
    throw new ApiError(400, 'Password must be at least 6 characters long.');
  }

  const normalizedEmail = email.toLowerCase().trim();
  const existingUser = await User.findOne({ email: normalizedEmail });
  if (existingUser) {
    throw new ApiError(409, 'An account with this email already exists.');
  }

  const passwordHash = await User.hashPassword(password);
  const user = await User.create({
    name: name.trim(),
    email: normalizedEmail,
    passwordHash,
    phone: phone.trim(),
    upiId: upiId.trim(),
  });

  const token = signToken(user._id);

  res.status(201).json({
    success: true,
    message: 'Account created successfully.',
    token,
    user: user.toPublicJSON(),
  });
});

/**
 * POST /api/auth/login
 */
export const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;

  if (!email || !password) {
    throw new ApiError(400, 'Email and password are required.');
  }

  const normalizedEmail = email.toLowerCase().trim();
  const user = await User.findOne({ email: normalizedEmail }).select('+passwordHash');

  if (!user || !(await user.comparePassword(password))) {
    throw new ApiError(401, 'Invalid email or password.');
  }

  const token = signToken(user._id);

  res.status(200).json({
    success: true,
    message: 'Logged in successfully.',
    token,
    user: user.toPublicJSON(),
  });
});

/**
 * GET /api/auth/me
 */
export const getMe = asyncHandler(async (req, res) => {
  res.status(200).json({
    success: true,
    user: req.user.toPublicJSON(),
  });
});

/**
 * PUT /api/auth/profile
 */
export const updateProfile = asyncHandler(async (req, res) => {
  const { name, phone, upiId, avatarUrl } = req.body;

  if (name !== undefined && name.trim().length < 2) {
    throw new ApiError(400, 'Name must be at least 2 characters long.');
  }

  if (name !== undefined) req.user.name = name.trim();
  if (phone !== undefined) req.user.phone = phone.trim();
  if (upiId !== undefined) req.user.upiId = upiId.trim();
  if (avatarUrl !== undefined) req.user.avatarUrl = avatarUrl.trim();

  await req.user.save();

  res.status(200).json({
    success: true,
    message: 'Profile updated successfully.',
    user: req.user.toPublicJSON(),
  });
});

/**
 * POST /api/auth/forgot-password
 * Generates a cryptographically random reset token, hashes it into MongoDB,
 * and returns a dev reset link in development mode.
 */
export const forgotPassword = asyncHandler(async (req, res) => {
  const { email } = req.body;
  if (!email) {
    throw new ApiError(400, 'Please enter your account email address.');
  }

  const user = await User.findOne({ email: email.toLowerCase().trim() });
  if (!user) {
    // Generic message prevents email enumeration attacks
    return res.status(200).json({
      success: true,
      message: 'If an account with that email exists, a password reset link has been generated.',
    });
  }

  const rawToken = crypto.randomBytes(24).toString('hex');
  const hashedToken = crypto.createHash('sha256').update(rawToken).digest('hex');

  user.resetPasswordToken = hashedToken;
  user.resetPasswordExpires = new Date(Date.now() + 15 * 60 * 1000); // 15 minutes
  await user.save({ validateBeforeSave: false });

  const resetUrl = `${env.clientUrl}/reset-password?token=${rawToken}`;

  res.status(200).json({
    success: true,
    message: 'Password reset link generated (valid for 15 minutes).',
    ...(env.nodeEnv !== 'production' && { devResetToken: rawToken, devResetUrl: resetUrl }),
  });
});

/**
 * POST /api/auth/reset-password
 */
export const resetPassword = asyncHandler(async (req, res) => {
  const { token, password } = req.body;

  if (!token || !password) {
    throw new ApiError(400, 'Reset token and new password are required.');
  }
  if (password.length < 6) {
    throw new ApiError(400, 'New password must be at least 6 characters long.');
  }

  const hashedToken = crypto.createHash('sha256').update(token).digest('hex');

  const user = await User.findOne({
    resetPasswordToken: hashedToken,
    resetPasswordExpires: { $gt: new Date() },
  }).select('+passwordHash +resetPasswordToken +resetPasswordExpires');

  if (!user) {
    throw new ApiError(400, 'Reset token is invalid or has expired.');
  }

  user.passwordHash = await User.hashPassword(password);
  user.resetPasswordToken = undefined;
  user.resetPasswordExpires = undefined;
  await user.save();

  const authToken = signToken(user._id);

  res.status(200).json({
    success: true,
    message: 'Password reset successful.',
    token: authToken,
    user: user.toPublicJSON(),
  });
});

