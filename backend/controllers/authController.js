import jwt from 'jsonwebtoken';
import User from '../models/User.js';

const createToken = (user) =>
  jwt.sign({ id: user._id }, process.env.JWT_SECRET || 'interviewai-dev-secret', {
    expiresIn: '7d',
  });

const sendResponse = (res, statusCode, success, message, data = {}) =>
  res.status(statusCode).json({ success, message, data });

export const registerUser = async (req, res) => {
  try {
    const { name, email, password } = req.body;

    if (!name || !email || !password) {
      return sendResponse(res, 400, false, 'Please provide name, email, and password');
    }

    if (typeof name !== 'string' || name.trim().length < 2) {
      return sendResponse(res, 400, false, 'Name must be at least 2 characters long');
    }

    if (typeof email !== 'string' || !/^\S+@\S+\.\S+$/.test(email.trim())) {
      return sendResponse(res, 400, false, 'Please enter a valid email address');
    }

    if (typeof password !== 'string' || password.length < 6) {
      return sendResponse(res, 400, false, 'Password must be at least 6 characters long');
    }

    const normalizedEmail = email.trim().toLowerCase();
    const existingUser = await User.findOne({ email: normalizedEmail });

    if (existingUser) {
      return sendResponse(res, 409, false, 'An account with this email already exists');
    }

    const user = await User.create({
      name: name.trim(),
      email: normalizedEmail,
      password,
    });

    const token = createToken(user);

    return sendResponse(res, 201, true, 'User registered successfully', {
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        createdAt: user.createdAt,
      },
      token,
    });
  } catch (error) {
    return sendResponse(res, 500, false, 'Unable to register user', { error: error.message });
  }
};

export const loginUser = async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return sendResponse(res, 400, false, 'Please provide email and password');
    }

    const normalizedEmail = email.trim().toLowerCase();
    const user = await User.findOne({ email: normalizedEmail });

    if (!user) {
      return sendResponse(res, 401, false, 'Invalid email or password');
    }

    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      return sendResponse(res, 401, false, 'Invalid email or password');
    }

    const token = createToken(user);

    return sendResponse(res, 200, true, 'Login successful', {
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        createdAt: user.createdAt,
      },
      token,
    });
  } catch (error) {
    return sendResponse(res, 500, false, 'Unable to log in', { error: error.message });
  }
};

export const getProfile = async (req, res) => {
  return sendResponse(res, 200, true, 'Profile loaded successfully', {
    user: {
      id: req.user._id,
      name: req.user.name,
      email: req.user.email,
      createdAt: req.user.createdAt,
    },
  });
};
