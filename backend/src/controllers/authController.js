const { User } = require('../models');
const { signToken } = require('../middleware/auth');
const AppError = require('../utils/AppError');

async function register(req, res) {
  const { name, email, password, role, avatarUrl } = req.body;

  if (!password || typeof password !== 'string' || password.length < 6) {
    throw new AppError('Password must be at least 6 characters long', 400);
  }

  const allowedSignupRole = role === 'host' ? 'host' : 'guest';

  const existing = await User.findOne({
    where: { email: String(email || '').trim().toLowerCase() },
  });
  if (existing) {
    throw new AppError('An account with this email already exists', 409);
  }

  const user = await User.create({
    name,
    email,
    passwordHash: password,
    role: allowedSignupRole,
    avatarUrl: avatarUrl || null,
  });

  const token = signToken(user);
  res.status(201).json({
    status: 'success',
    data: { user, token },
  });
}

async function login(req, res) {
  const { email, password } = req.body;

  if (!email || !password) {
    throw new AppError('Email and password are required', 400);
  }

  const user = await User.findOne({
    where: { email: String(email).trim().toLowerCase() },
  });

  if (!user || !(await user.comparePassword(password))) {
    throw new AppError('Invalid email or password', 401);
  }

  const token = signToken(user);
  res.status(200).json({
    status: 'success',
    data: { user, token },
  });
}

async function getMe(req, res) {
  res.status(200).json({
    status: 'success',
    data: { user: req.user },
  });
}

async function updateRole(req, res) {
  const { role } = req.body;
  if (!['guest', 'host'].includes(role)) {
    throw new AppError('Role must be either guest or host', 400);
  }

  if (req.user.role === 'admin') {
    throw new AppError('Admin role cannot be changed via this endpoint', 400);
  }

  req.user.role = role;
  await req.user.save();

  const token = signToken(req.user);
  res.status(200).json({
    status: 'success',
    data: { user: req.user, token },
  });
}

module.exports = {
  register,
  login,
  getMe,
  updateRole,
};
